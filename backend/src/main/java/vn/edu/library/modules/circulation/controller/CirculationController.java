package vn.edu.library.modules.circulation.controller;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.web.bind.annotation.*;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.auth.security.CurrentUser;
import vn.edu.library.modules.auth.security.RequireRole;
import vn.edu.library.modules.catalog.domain.CopyStatus;
import vn.edu.library.modules.circulation.service.ICirculationService;
import vn.edu.library.modules.circulation.service.ICirculationService.*;
import vn.edu.library.shared.exception.ApiResult;

/** UC-04 lập phiếu mượn tại quầy, UC-05 ghi nhận trả, UC-08 đối soát. */
@RestController
@RequestMapping("/api/circulation")
class CirculationController {
    record ItemRequest(long readerId, List<ItemRef> items, String barcode) {}
    record BorrowRequest(long readerId, List<ItemRef> items) {}
    record ReturnRequest(String barcode, CopyStatus condition) {}

    private final ICirculationService circulation;

    CirculationController(ICirculationService circulation) { this.circulation = circulation; }

    @GetMapping("/readers/{code}")
    @RequireRole(Role.LIBRARIAN)
    ReaderDesk reader(@PathVariable String code) { return circulation.checkReader(code); }

    @PostMapping("/items")
    @RequireRole(Role.LIBRARIAN)
    DeskItem item(@RequestBody ItemRequest r, HttpServletRequest req) {
        return circulation.validateItem(r.readerId(), r.items() == null ? List.of() : r.items(), r.barcode(), CurrentUser.of(req).username());
    }

    @PostMapping("/loans")
    @RequireRole(Role.LIBRARIAN)
    ApiResult borrow(@RequestBody BorrowRequest r, HttpServletRequest req) {
        var lines = circulation.borrow(r.readerId(), r.items(), CurrentUser.of(req).username());
        String codes = lines.stream().map(LoanLine::code).collect(Collectors.joining(", "));
        String dues = lines.size() == 1 ? lines.get(0).dueAt()
                : lines.stream().map(l -> l.dueAt() + " (" + l.barcode() + ")").collect(Collectors.joining("; "));
        return ApiResult.ok(23, Map.of("MA_PHIEU", codes, "HAN_TRA", dues), lines);
    }

    @PostMapping("/returns")
    @RequireRole(Role.LIBRARIAN)
    ApiResult giveBack(@RequestBody ReturnRequest r, HttpServletRequest req) {
        var l = circulation.returnCopy(r.barcode(), r.condition(), CurrentUser.of(req).username());
        return new ApiResult(null, "Đã ghi nhận trả phiếu " + l.code() + ", bản sách " + l.barcode() + ".", l);
    }

    @PostMapping("/loans/{id}/renew")
    @RequireRole(Role.LIBRARIAN)
    ApiResult renewAtCounter(@PathVariable long id, HttpServletRequest req) {
        var l = circulation.renew(id, null, CurrentUser.of(req).username());
        return new ApiResult(null, "Gia hạn thành công phiếu " + l.code() + ". Hạn trả mới: " + l.dueAt() + ".", l);
    }

    @PostMapping("/me/loans/{id}/renew")
    @RequireRole(Role.READER)
    ApiResult renewOnline(@PathVariable long id, HttpServletRequest req) {
        var u = CurrentUser.of(req);
        var l = circulation.renew(id, u.readerId(), u.username());
        return new ApiResult(null, "Gia hạn thành công phiếu " + l.code() + ". Hạn trả mới: " + l.dueAt() + ".", l);
    }

    @GetMapping("/loans/active")
    @RequireRole({Role.LIBRARIAN, Role.MANAGER})
    List<LoanRow> active() { return circulation.activeLoans(); }

    @GetMapping("/reconcile")
    @RequireRole({Role.LIBRARIAN, Role.MANAGER})
    List<ReconcileRow> reconcile() { return circulation.reconcile(); }

    @GetMapping("/me/loans")
    @RequireRole(Role.READER)
    List<LoanRow> mine(HttpServletRequest req) { return circulation.loansOfReader(CurrentUser.of(req).readerId()); }
}
