package vn.edu.library.modules.assistant.service;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Component;
import vn.edu.library.modules.assistant.domain.AssistantReply;
import vn.edu.library.modules.assistant.domain.RecommendedBook;
import vn.edu.library.modules.assistant.domain.TitleSuggestion;
import vn.edu.library.modules.auth.domain.Principal;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.catalog.domain.ShelfLocation;
import vn.edu.library.modules.catalog.service.ICatalogService;
import vn.edu.library.modules.circulation.service.ICirculationService;
import vn.edu.library.modules.policy.domain.BorrowingPolicy;
import vn.edu.library.modules.reader.domain.ReaderGroup;
import vn.edu.library.modules.reservation.service.IReservationService;

/**
 * Bo suy luan du phong cuc bo (khong can mang, khong can API key):
 * phan tich cau hoi tieng Viet khong dau va doi chieu truc tiep du lieu that trong PostgreSQL.
 */
@Component
public class LocalLibraryAdvisor {
    private static final String PROVIDER = "Trợ lý cục bộ";
    private static final String MODEL = "local-rag-v1";

    private static final List<String[]> TOPIC_SYNONYMS = List.of(
        new String[]{"kien truc", "architecture", "uml", "design pattern", "mau thiet ke", "thiet ke phan mem"},
        new String[]{"co so du lieu", "csdl", "database", "sql", "postgresql", "postgres", "du lieu"},
        new String[]{"mang", "network", "tcp", "ip", "http", "truyen thong"},
        new String[]{"lap trinh", "code", "java", "python", "javascript", "react", "spring", "web", "backend", "frontend"},
        new String[]{"thuat toan", "cau truc du lieu", "algorithm", "dsa"},
        new String[]{"he dieu hanh", "operating system", "linux", "tien trinh", "os"},
        new String[]{"kiem thu", "test", "testing", "qa", "chat luong"},
        new String[]{"bao mat", "an toan", "security", "mat khau", "phan quyen"},
        new String[]{"tri tue nhan tao", "hoc may", "machine learning", "ai", "ml"},
        new String[]{"cong nghe phan mem", "cnpm", "software engineering", "yeu cau", "scrum", "agile"},
        new String[]{"toan", "giai tich", "dai so", "xac suat", "thong ke"},
        new String[]{"tu dien", "thuat ngu", "tra cuu nhanh", "tham khao"}
    );

    private static final Set<String> STOP_WORDS = Set.of(
        "toi", "minh", "ban", "cho", "co", "khong", "la", "va", "cua", "cac", "mot", "nhung",
        "hay", "giup", "tim", "sach", "dau", "cuon", "tai", "lieu", "ve", "hoc", "can", "muon",
        "nao", "duoc", "nhu", "the", "voi", "trong", "khi", "den", "tu", "o", "nay", "kia",
        "goi", "y", "nen", "doc", "xem", "con", "het", "bao", "nhieu", "gi", "sao", "vi",
        "em", "anh", "chi", "thay", "hoi", "biet", "thu", "vien", "dang"
    );

    public AssistantReply answer(
        String question,
        List<ICatalogService.TitleSummary> titles,
        List<BorrowingPolicy> policies,
        boolean blockOverdue,
        Principal user,
        List<ICirculationService.LoanRow> myLoans,
        List<IReservationService.Row> myReservations,
        String notice,
        long startNs
    ) {
        String qNorm = norm(question);
        boolean isPolicyIntent = containsAny(qNorm,
            "quy dinh", "noi quy", "han muc", "bao nhieu cuon", "toi da", "so ngay", "thoi han",
            "gia han", "giu sach", "giu cho", "qua han", "khoa the", "doc tai cho", "muon ve", "phat", "ky cuoc"
        );
        boolean isAccountIntent = containsAny(qNorm,
            "dang muon", "phieu dat", "sach cua toi", "han tra", "cua toi", "lich su cua toi", "tai khoan cua toi", "minh dang"
        );
        boolean isAvailableIntent = containsAny(qNorm, "con ban", "san sang", "muon duoc", "co san", "con khong");

        List<String> paragraphs = new ArrayList<>();
        List<RecommendedBook> recs = new ArrayList<>();

        if (isAccountIntent) {
            if (user == null || user.readerId() == null) {
                paragraphs.add("Bạn cần đăng nhập bằng tài khoản độc giả để xem sách đang mượn và phiếu đặt giữ chỗ cá nhân.");
            } else {
                List<ICirculationService.LoanRow> activeLoans = myLoans == null ? List.of()
                    : myLoans.stream().filter(l -> !"RETURNED".equals(l.status())).toList();
                long overdueCount = activeLoans.stream().filter(ICirculationService.LoanRow::overdue).count();
                int resCount = myReservations == null ? 0 : myReservations.size();
                if (activeLoans.isEmpty() && resCount == 0) {
                    paragraphs.add("Tài khoản " + user.displayName() + " hiện chưa có phiếu mượn đang mở và chưa có phiếu đặt giữ chỗ nào.");
                } else {
                    StringBuilder sb = new StringBuilder();
                    sb.append("Tình trạng tài khoản của ").append(user.displayName()).append(": ");
                    sb.append("đang mượn ").append(activeLoans.size()).append(" bản sách");
                    if (overdueCount > 0) sb.append(" (trong đó có ").append(overdueCount).append(" bản quá hạn)");
                    sb.append(", đang giữ chỗ ").append(resCount).append(" phiếu đặt.");
                    for (var l : activeLoans) {
                        sb.append("\n- Đang mượn ").append(l.title()).append(" (mã ").append(l.barcode())
                          .append(", hạn trả ").append(l.dueAt()).append(l.overdue() ? ", quá hạn" : "").append(").");
                    }
                    if (myReservations != null) {
                        for (var r : myReservations) {
                            sb.append("\n- Phiếu đặt ").append(r.code()).append(": ").append(r.title())
                              .append(" (giữ đến ").append(r.expiresAt()).append(").");
                        }
                    }
                    paragraphs.add(sb.toString());
                }
            }
        }

        if (isPolicyIntent) {
            paragraphs.add(formatPolicies(policies, blockOverdue));
        }

        // Luon tim sach lien quan neu khong phai chi hoi tai khoan, hoac khi nguoi dung nhac chu de/ten sach
        if (!isAccountIntent || titles.stream().anyMatch(t -> scoreTitle(qNorm, t, false) > 0)) {
            recs = rankTitles(qNorm, titles, isAvailableIntent, isPolicyIntent);
            if (!recs.isEmpty()) {
                if (paragraphs.isEmpty()) {
                    StringBuilder sb = new StringBuilder();
                    sb.append("Từ danh mục thật trong cơ sở dữ liệu, tôi tìm thấy ").append(recs.size())
                      .append(" đầu sách phù hợp nhất với câu hỏi của bạn:");
                    for (RecommendedBook b : recs) {
                        String availText = b.readOnlyOnly()
                            ? "chỉ đọc tại chỗ"
                            : (b.availableCount() > 0 ? "còn " + b.availableCount() + " bản sẵn sàng" : "tạm hết bản");
                        sb.append("\n- ").append(b.title()).append(" (").append(b.titleId()).append(", ").append(availText).append(").");
                    }
                    paragraphs.add(sb.toString());
                } else {
                    paragraphs.add("Tôi đính kèm các đầu sách liên quan đang có trong danh mục thư viện bên dưới.");
                }
            } else if (paragraphs.isEmpty()) {
                paragraphs.add("Chưa tìm thấy đầu sách khớp trực tiếp với từ khóa của bạn. "
                    + "Bạn có thể thử tìm theo chủ đề như \"kiến trúc phần mềm\", \"cơ sở dữ liệu\", \"mạng máy tính\", "
                    + "hoặc hỏi về quy định mượn trả.");
                // Hien thi toi da 3 dau sach dang con ban de doc gia tham khao
                recs = titles.stream()
                    .filter(t -> t.availableCount() > 0 && !t.readOnlyOnly())
                    .limit(3)
                    .map(t -> toRecommended(t, "Đầu sách đang sẵn sàng cho mượn về."))
                    .toList();
            }
        }

        long latencyMs = Math.max(1L, (System.nanoTime() - startNs) / 1_000_000L);
        return new AssistantReply(
            String.join("\n\n", paragraphs),
            recs,
            PROVIDER,
            MODEL,
            true,
            notice,
            latencyMs
        );
    }

    public TitleSuggestion suggestCatalogMetadata(
        String title,
        String authors,
        String publisher,
        Integer publishYear,
        List<ShelfLocation> locations,
        String notice
    ) {
        String combined = norm((title == null ? "" : title) + " " + (publisher == null ? "" : publisher));
        boolean isTextbook = containsAny(combined,
            "giao trinh", "bai giang", "nhap mon", "co so", "kien truc", "nguyen ly",
            "phan tich", "thiet ke", "cau truc du lieu", "he dieu hanh", "mang may tinh", "co so du lieu"
        );
        boolean isRef = containsAny(combined,
            "tu dien", "so tay", "cam nang", "tra cuu", "chuyen khao", "tham khao",
            "handbook", "reference", "dictionary", "cookbook", "patterns", "thuc hanh"
        );
        String docType = (isRef && !containsAny(combined, "giao trinh")) ? "REFERENCE" : (isTextbook ? "TEXTBOOK" : "REFERENCE");
        String docTypeLabel = "TEXTBOOK".equals(docType) ? "giáo trình" : "sách tham khảo";

        String cleanTitle = title == null ? "" : title.trim();
        String cleanAuthors = (authors == null || authors.isBlank()) ? "nhiều tác giả" : authors.trim();
        String yearPart = publishYear != null ? (" xuất bản năm " + publishYear) : "";
        String summary = "Tài liệu " + docTypeLabel + " \"" + cleanTitle + "\" của " + cleanAuthors + yearPart
            + ", phục vụ tra cứu và học tập trong chương trình đào tạo.";

        Set<String> keywords = new LinkedHashSet<>();
        for (String[] group : TOPIC_SYNONYMS) {
            if (containsAny(combined, group)) {
                keywords.add(group[0]);
            }
            if (keywords.size() >= 3) break;
        }
        for (String tok : tokenize(norm(cleanTitle))) {
            if (tok.length() >= 3 && !STOP_WORDS.contains(tok)) {
                keywords.add(tok);
            }
            if (keywords.size() >= 5) break;
        }
        if (keywords.isEmpty()) {
            keywords.add(docTypeLabel);
        }

        String shelfHint = pickShelfHint(docType, combined, locations);
        return new TitleSuggestion(
            docType,
            summary,
            new ArrayList<>(keywords),
            shelfHint,
            PROVIDER,
            MODEL,
            true,
            notice
        );
    }

    private String pickShelfHint(String docType, String normText, List<ShelfLocation> locations) {
        if (locations == null || locations.isEmpty()) {
            return "TEXTBOOK".equals(docType) ? "Kho giáo trình (ưu tiên giá GT)" : "Kho tham khảo (ưu tiên giá TK)";
        }
        ShelfLocation best = locations.get(0);
        int bestScore = -1;
        for (ShelfLocation loc : locations) {
            String desc = norm(loc.locationId() + " " + loc.branch() + " " + loc.room() + " " + loc.shelfCode());
            int score = 0;
            if ("TEXTBOOK".equals(docType) && (desc.contains("giao trinh") || desc.contains("gt"))) score += 3;
            if ("REFERENCE".equals(docType) && (desc.contains("tham khao") || desc.contains("tk") || desc.contains("doc"))) score += 3;
            for (String tok : tokenize(normText)) {
                if (tok.length() >= 3 && desc.contains(tok)) score += 1;
            }
            if (score > bestScore) {
                bestScore = score;
                best = loc;
            }
        }
        return best.locationId() + " - " + best.room() + ", giá " + best.shelfCode();
    }

    private List<RecommendedBook> rankTitles(
        String qNorm,
        List<ICatalogService.TitleSummary> titles,
        boolean onlyAvail,
        boolean isPolicyIntent
    ) {
        if (isPolicyIntent && tokenize(qNorm).stream().allMatch(t ->
            STOP_WORDS.contains(t) || List.of("quy", "dinh", "han", "muc", "gia", "ngay", "cuon", "giu", "qua", "the").contains(t)
        )) {
            return List.of();
        }
        record Scored(ICatalogService.TitleSummary s, int score) {}
        List<Scored> scored = new ArrayList<>();
        for (var t : titles) {
            if (onlyAvail && (t.readOnlyOnly() || t.availableCount() <= 0)) continue;
            int sc = scoreTitle(qNorm, t, onlyAvail);
            if (sc > 0) scored.add(new Scored(t, sc));
        }
        if (scored.isEmpty() && onlyAvail) {
            return titles.stream()
                .filter(t -> !t.readOnlyOnly() && t.availableCount() > 0)
                .sorted(Comparator.comparingInt(ICatalogService.TitleSummary::availableCount).reversed())
                .limit(5)
                .map(t -> toRecommended(t, "Hiện còn " + t.availableCount() + " bản sẵn sàng cho mượn về."))
                .toList();
        }
        scored.sort(Comparator.<Scored>comparingInt(Scored::score).reversed()
            .thenComparingInt(x -> -x.s().availableCount()));
        return scored.stream()
            .limit(4)
            .map(x -> toRecommended(x.s(), buildReason(x.s())))
            .toList();
    }

    private int scoreTitle(String qNorm, ICatalogService.TitleSummary s, boolean boostAvail) {
        String titleNorm = norm(s.title().title());
        String authorNorm = norm(s.title().authors());
        String idNorm = norm(s.title().titleId());
        String docNorm = s.title().docType() == DocType.TEXTBOOK ? "giao trinh" : "tham khao";
        String haystack = titleNorm + " " + authorNorm + " " + idNorm + " " + docNorm;

        int score = 0;
        if (!idNorm.isEmpty() && qNorm.contains(idNorm)) score += 20;
        if (qNorm.contains("giao trinh") && s.title().docType() == DocType.TEXTBOOK) score += 2;
        if (qNorm.contains("tham khao") && s.title().docType() == DocType.REFERENCE) score += 2;

        for (String[] group : TOPIC_SYNONYMS) {
            if (containsAny(qNorm, group) && containsAny(haystack, group)) {
                score += 6;
            }
        }
        for (String tok : tokenize(qNorm)) {
            if (tok.length() < 2 || STOP_WORDS.contains(tok)) continue;
            if (titleNorm.contains(tok)) score += 4;
            else if (authorNorm.contains(tok)) score += 3;
            else if (haystack.contains(tok)) score += 1;
        }
        if (score > 0 && boostAvail && s.availableCount() > 0 && !s.readOnlyOnly()) {
            score += 2;
        }
        return score;
    }

    private String buildReason(ICatalogService.TitleSummary s) {
        String type = s.title().docType() == DocType.TEXTBOOK ? "Giáo trình" : "Sách tham khảo";
        if (s.readOnlyOnly()) {
            return type + " phù hợp chủ đề câu hỏi (chỉ phục vụ đọc tại chỗ).";
        }
        if (s.availableCount() > 0) {
            return type + " phù hợp chủ đề câu hỏi, hiện còn " + s.availableCount() + " bản sẵn sàng.";
        }
        return type + " phù hợp chủ đề câu hỏi, hiện tạm hết bản cho mượn về.";
    }

    private RecommendedBook toRecommended(ICatalogService.TitleSummary s, String reason) {
        String docLabel = s.title().docType() == DocType.TEXTBOOK ? "Giáo trình" : "Tham khảo";
        return new RecommendedBook(
            s.title().titleId(),
            s.title().title(),
            s.title().authors(),
            docLabel,
            s.availableCount(),
            s.borrowableCount(),
            s.readOnlyOnly(),
            s.locations(),
            reason
        );
    }

    private String formatPolicies(List<BorrowingPolicy> policies, boolean blockOverdue) {
        Map<String, BorrowingPolicy> latest = new LinkedHashMap<>();
        for (BorrowingPolicy p : policies) {
            String key = p.readerGroup().name() + ":" + p.docType().name();
            BorrowingPolicy cur = latest.get(key);
            if (cur == null || p.version() > cur.version()) {
                latest.put(key, p);
            }
        }
        StringBuilder sb = new StringBuilder("Quy định mượn trả đang có hiệu lực trong hệ thống:");
        for (BorrowingPolicy p : latest.values()) {
            String grp = p.readerGroup() == ReaderGroup.LECTURER ? "Giảng viên" : "Sinh viên";
            String dt = p.docType() == DocType.TEXTBOOK ? "Giáo trình" : "Sách tham khảo";
            sb.append("\n- ").append(grp).append(" - ").append(dt).append(": tối đa ")
              .append(p.maxItems()).append(" cuốn, hạn mượn ").append(p.loanDays()).append(" ngày, gia hạn tối đa ")
              .append(p.maxRenewals()).append(" lần (").append(p.renewDays()).append(" ngày/lần), giữ đặt mượn ")
              .append(p.holdHours()).append(" giờ (phiên bản v").append(p.version()).append(").");
        }
        sb.append("\nChặn mượn/đặt mới khi đang có sách quá hạn: ").append(blockOverdue ? "Đang bật." : "Đang tắt.");
        return sb.toString();
    }

    public static String norm(String s) {
        if (s == null) return "";
        String nfd = Normalizer.normalize(s, Normalizer.Form.NFD);
        return nfd.replaceAll("\\p{M}+", "")
            .replace('đ', 'd')
            .replace('Đ', 'D')
            .toLowerCase(Locale.ROOT)
            .replaceAll("[^a-z0-9\\s]", " ")
            .replaceAll("\\s+", " ")
            .trim();
    }

    private static List<String> tokenize(String normText) {
        if (normText.isBlank()) return List.of();
        return List.of(normText.split(" "));
    }

    private static boolean containsAny(String haystack, String... needles) {
        for (String n : needles) {
            if (haystack.contains(n)) return true;
        }
        return false;
    }
}
