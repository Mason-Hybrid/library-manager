package vn.edu.library;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import vn.edu.library.modules.circulation.service.ICirculationService;
import vn.edu.library.modules.circulation.service.ICirculationService.ItemRef;
import vn.edu.library.modules.reservation.service.IReservationService;
import vn.edu.library.shared.exception.BusinessException;

/** NFR-CONS-01 / QAS-04: 20 yêu cầu đồng thời vào đầu sách còn 1 bản, lặp 100 lượt (Bảng 5.3, cách chạy ở mục 5.2.2). */
class ConcurrencyIT extends AbstractIT {
    static final int REQUESTS = 20, ROUNDS = 100;

    @Autowired IReservationService reservations;
    @Autowired ICirculationService circulation;

    private List<Long> createReaders(int n) {
        var ids = new ArrayList<Long>();
        for (int i = 1; i <= n; i++) {
            ids.add(jdbc.queryForObject("""
                    INSERT INTO reader(reader_code, full_name, reader_group, card_status, card_expiry)
                    VALUES (?, ?, 'STUDENT', 'ACTIVE', CURRENT_DATE + 30) RETURNING reader_id""", Long.class,
                    String.format("TEST%02d", i), "Độc giả thử " + i));
        }
        return ids;
    }

    @Test @DisplayName("20 yêu cầu đồng thời × 100 lượt: đúng 1 MSG 09, 19 MSG 07, 0 cấp trùng")
    void lastCopyRace() throws Exception {
        var readers = createReaders(REQUESTS);
        var pool = Executors.newFixedThreadPool(REQUESTS);
        var latencies = new ArrayList<Long>();
        int passed = 0, duplicates = 0;
        try {
            for (int round = 0; round < ROUNDS; round++) {
                var start = new CountDownLatch(1);
                var futures = new ArrayList<Future<String>>();
                for (long rid : readers) {
                    futures.add(pool.submit(() -> {
                        start.await();                                     // cùng chờ một tín hiệu xuất phát
                        long t0 = System.nanoTime();
                        try {
                            reservations.place(rid, "T01", "test");
                            return "MSG 09:" + (System.nanoTime() - t0);
                        } catch (BusinessException e) {
                            return e.getCode() + ":" + (System.nanoTime() - t0);
                        }
                    }));
                }
                start.countDown();
                int ok = 0, soldOut = 0;
                for (var f : futures) {
                    String[] r = f.get(30, TimeUnit.SECONDS).split(":");
                    synchronized (latencies) { latencies.add(Long.parseLong(r[1]) / 1_000_000); }
                    if (r[0].equals("MSG 09")) ok++;
                    else if (r[0].equals("MSG 07")) soldOut++;
                }
                // Đối soát bằng dữ liệu lưu, không chỉ bằng phản hồi
                int holds = count("SELECT count(*) FROM reservation x JOIN book_copy c USING (copy_id) WHERE c.title_id='T01' AND x.status='RESERVED'");
                String st = copyStatus("BS0101");
                if (holds > 1) duplicates++;
                if (ok == 1 && soldOut == REQUESTS - 1 && holds == 1 && st.equals("RESERVED")) passed++;
                // bước 6: xóa phiếu, trả bản về Sẵn sàng, lặp lại
                jdbc.update("UPDATE reservation SET status = 'CANCELLED' WHERE status = 'RESERVED' AND copy_id = ?", copyId("BS0101"));
                jdbc.update("UPDATE book_copy SET status = 'AVAILABLE' WHERE barcode = 'BS0101'");
            }
        } finally {
            pool.shutdownNow();
        }
        Collections.sort(latencies);
        long p95 = latencies.get((int) Math.ceil(latencies.size() * 0.95) - 1);
        System.out.printf("%n[QAS-04] %d/%d lượt đạt; %d lượt cấp trùng; %d yêu cầu; p95 = %d ms; tối đa = %d ms%n%n",
                passed, ROUNDS, duplicates, latencies.size(), p95, latencies.get(latencies.size() - 1));
        assertThat(duplicates).isZero();
        assertThat(passed).isEqualTo(ROUNDS);
    }

    @Test @DisplayName("Đặt trực tuyến và lập phiếu tại quầy cùng lúc cho cùng một bản: chỉ một bên thành công")
    void onlineVersusCounter() throws Exception {
        int onlineWins = 0, counterWins = 0;
        var pool = Executors.newFixedThreadPool(2);
        try {
            for (int round = 0; round < 50; round++) {
                var d = circulation.validateItem(readerId("SV005"), List.of(), "BS0101");
                var start = new CountDownLatch(1);
                Future<Boolean> online = pool.submit(() -> {
                    start.await();
                    try { reservations.place(readerId("GV001"), "T01", "gv001"); return true; }
                    catch (BusinessException e) { return false; }
                });
                Future<Boolean> counter = pool.submit(() -> {
                    start.await();
                    try { circulation.borrow(readerId("SV005"), List.of(new ItemRef(d.copyId(), null)), "thuthu01"); return true; }
                    catch (BusinessException e) { return false; }
                });
                start.countDown();
                boolean a = online.get(30, TimeUnit.SECONDS), b = counter.get(30, TimeUnit.SECONDS);
                assertThat(a ^ b).as("đúng một bên thành công").isTrue();
                if (a) onlineWins++; else counterWins++;
                assertThat(circulation.reconcile()).allMatch(ICirculationService.ReconcileRow::ok);
                jdbc.update("UPDATE reservation SET status = 'CANCELLED' WHERE status = 'RESERVED' AND copy_id = ?", copyId("BS0101"));
                jdbc.update("UPDATE loan_transaction SET status = 'RETURNED', returned_at = now() WHERE status = 'ON_LOAN' AND copy_id = ?", copyId("BS0101"));
                jdbc.update("UPDATE book_copy SET status = 'AVAILABLE' WHERE barcode = 'BS0101'");
            }
        } finally {
            pool.shutdownNow();
        }
        System.out.printf("%n[Quầy – trực tuyến] 50 lượt: trực tuyến thắng %d, quầy thắng %d, 0 lượt cả hai cùng thành công%n%n", onlineWins, counterWins);
    }

    @Test @DisplayName("Hai luồng gia hạn lặp cùng một phiếu: đúng một luồng thành công")
    void concurrentDoubleRenew() throws Exception {
        long loanId = jdbc.queryForObject("SELECT loan_id FROM loan_transaction WHERE status='ON_LOAN' AND copy_id=?", Long.class, copyId("BS0402"));
        var pool = Executors.newFixedThreadPool(2);
        var start = new CountDownLatch(1);
        try {
            Future<Boolean> f1 = pool.submit(() -> {
                start.await();
                try { circulation.renew(loanId, readerId("SV004"), "sv004"); return true; }
                catch (BusinessException e) { return false; }
            });
            Future<Boolean> f2 = pool.submit(() -> {
                start.await();
                try { circulation.renew(loanId, readerId("SV004"), "sv004"); return true; }
                catch (BusinessException e) { return false; }
            });
            start.countDown();
            boolean a = f1.get(30, TimeUnit.SECONDS), b = f2.get(30, TimeUnit.SECONDS);
            assertThat(a ^ b).as("chỉ đúng một yêu cầu gia hạn thành công").isTrue();
            assertThat(count("SELECT renew_count FROM loan_transaction WHERE loan_id=?", loanId)).isEqualTo(1);
        } finally {
            pool.shutdownNow();
        }
    }
}
