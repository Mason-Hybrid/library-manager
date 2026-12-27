package vn.edu.library.modules.assistant.service;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import vn.edu.library.modules.assistant.client.GeminiClient;
import vn.edu.library.modules.assistant.domain.AssistantReply;
import vn.edu.library.modules.assistant.domain.AssistantStatus;
import vn.edu.library.modules.assistant.domain.ChatTurn;
import vn.edu.library.modules.assistant.domain.RecommendedBook;
import vn.edu.library.modules.assistant.domain.TitleSuggestion;
import vn.edu.library.modules.auth.domain.Principal;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.catalog.domain.ShelfLocation;
import vn.edu.library.modules.catalog.service.ICatalogService;
import vn.edu.library.modules.circulation.service.ICirculationService;
import vn.edu.library.modules.policy.domain.BorrowingPolicy;
import vn.edu.library.modules.policy.service.IBorrowingPolicyService;
import vn.edu.library.modules.reader.domain.ReaderGroup;
import vn.edu.library.modules.reservation.service.IReservationService;
import vn.edu.library.shared.exception.BusinessException;

/**
 * Dich vu Tro ly AI ket hop truy xuat du lieu that tu PostgreSQL (RAG) voi Google Gemini API.
 * Chi doc du lieu qua cac giao dien I...Service hien co, khong tao phu thuoc vong.
 */
@Service
public class LibraryAssistantService implements ILibraryAssistantService {
    private static final Logger log = LoggerFactory.getLogger(LibraryAssistantService.class);
    private static final int MAX_QUESTION_LEN = 600;

    private static final String CHAT_SYSTEM_INSTRUCTION = """
        Bạn là Trợ lý AI của Hệ thống Quản lý Thư viện Đại học.
        Quy tắc bắt buộc:
        1. Chỉ trả lời bằng tiếng Việt tự nhiên (2 đến 3 câu ngắn gọn), không dùng Markdown đậm (**), không dùng emoji, không bịa đặt.
        2. Không sao chép nguyên dòng dạng bảng có ký tự gạch đứng (|) từ dữ liệu đầu vào và không lặp lại toàn bộ thông tin chi tiết đã hiện trên thẻ sách bên dưới; chỉ tóm tắt ngắn gọn gợi ý chính và tình trạng mượn.
        3. Chỉ được dựa vào dữ liệu danh mục sách, quy định mượn trả và thông tin cá nhân được cung cấp trong phần [DỮ LIỆU THƯ VIỆN].
        4. Tuyệt đối KHÔNG bịa mã đầu sách (titleId), số bản còn lại, vị trí giá sách hay quy định không có trong dữ liệu.
        5. Nếu độc giả hỏi tình trạng tài khoản/phiếu đặt/sách đang mượn mà chưa đăng nhập, nhắc họ đăng nhập trước.
        6. Luôn trả về đúng một đối tượng JSON theo mẫu:
           {"answer": "câu trả lời ngắn gọn, xuống dòng bằng \\n nếu cần", "recommendedTitleIds": ["T01"], "reasons": {"T01": "lý do ngắn gọn"}}
        7. Chỉ đưa vào recommendedTitleIds tối đa 4 mã titleId thực sự có trong [DỮ LIỆU THƯ VIỆN] và liên quan trực tiếp câu hỏi. Nếu chỉ hỏi quy định hoặc không có sách khớp thì để mảng rỗng [].
        """;

    private static final String CATALOG_SYSTEM_INSTRUCTION = """
        Bạn là trợ lý biên mục thư viện đại học.
        Dựa trên thông tin đầu sách và danh sách vị trí kệ thật được cung cấp, hãy đề xuất phân loại loại tài liệu, tóm tắt ngắn tiếng Việt, 3-5 từ khóa tiếng Việt có dấu chuẩn xác, đồng nhất dấu tiếng Việt (ví dụ: "hệ thống phân tán", "kiến trúc phần mềm") và vị trí lưu trữ phù hợp.
        Không dùng emoji, không dùng Markdown đậm (**).
        Trả về đúng một đối tượng JSON theo mẫu:
        {"docType": "TEXTBOOK hoặc REFERENCE", "summary": "1-2 câu tóm tắt ngắn gọn", "keywords": ["từ khóa 1", "từ khóa 2"], "shelfHint": "mã vị trí - phòng, giá (chỉ chọn từ danh sách vị trí thật)"}
        """;

    private final ICatalogService catalog;
    private final IBorrowingPolicyService policy;
    private final ICirculationService circulation;
    private final IReservationService reservation;
    private final GeminiClient geminiClient;
    private final LocalLibraryAdvisor localAdvisor;

    public LibraryAssistantService(
        ICatalogService catalog,
        IBorrowingPolicyService policy,
        ICirculationService circulation,
        IReservationService reservation,
        GeminiClient geminiClient,
        LocalLibraryAdvisor localAdvisor
    ) {
        this.catalog = catalog;
        this.policy = policy;
        this.circulation = circulation;
        this.reservation = reservation;
        this.geminiClient = geminiClient;
        this.localAdvisor = localAdvisor;
    }

    @Override
    public AssistantStatus status() {
        boolean configured = geminiClient.isConfigured();
        return new AssistantStatus(
            configured,
            configured ? "Google Gemini" : "Trợ lý cục bộ",
            configured ? geminiClient.getModel() : "local-rag-v1",
            List.of(
                "Gợi ý sách về kiến trúc phần mềm còn bản mượn được",
                "Sinh viên được mượn tối đa bao nhiêu giáo trình và gia hạn mấy lần?",
                "Tìm sách cơ sở dữ liệu hoặc SQL tại thư viện",
                "Tài khoản của tôi đang mượn sách nào và có phiếu đặt nào không?"
            )
        );
    }

    @Override
    public AssistantReply ask(String question, List<ChatTurn> history, Principal user) {
        long startNs = System.nanoTime();
        String q = question == null ? "" : question.trim();
        if (q.isEmpty()) {
            throw new BusinessException("BAD_REQUEST", "Vui lòng nhập câu hỏi cho Trợ lý AI.");
        }
        if (q.length() > MAX_QUESTION_LEN) {
            throw new BusinessException("BAD_REQUEST", "Câu hỏi tối đa " + MAX_QUESTION_LEN + " ký tự.");
        }

        List<ICatalogService.TitleSummary> titles = catalog.searchTitles("", null);
        List<BorrowingPolicy> policies = latestPolicies(policy.listPolicies());
        boolean blockOverdue = policy.blockOverdue();

        List<ICirculationService.LoanRow> myLoans = null;
        List<IReservationService.Row> myReservations = null;
        if (user != null && user.readerId() != null) {
            myLoans = circulation.loansOfReader(user.readerId());
            myReservations = reservation.activeByReader(user.readerId());
        }

        if (!geminiClient.isConfigured()) {
            return localAdvisor.answer(
                q, titles, policies, blockOverdue, user, myLoans, myReservations,
                "Chưa cấu hình GEMINI_API_KEY, đang dùng chế độ suy luận cục bộ trên dữ liệu thật.",
                startNs
            );
        }

        try {
            String context = buildChatContext(titles, policies, blockOverdue, user, myLoans, myReservations);
            String userPrompt = "[DỮ LIỆU THƯ VIỆN]\n" + context + "\n\n[CÂU HỎI]\n" + q;
            JsonNode json = geminiClient.generateJson(CHAT_SYSTEM_INSTRUCTION, history, userPrompt);

            String answer = json.path("answer").asText("").trim();
            if (answer.isEmpty()) {
                throw new GeminiClient.GeminiCallException("Thiếu trường answer trong JSON.");
            }
            List<RecommendedBook> recs = filterAndEnrichRecommendations(json, titles);
            long latencyMs = Math.max(1L, (System.nanoTime() - startNs) / 1_000_000L);
            return new AssistantReply(
                answer,
                recs,
                "Google Gemini",
                geminiClient.getModel(),
                false,
                null,
                latencyMs
            );
        } catch (RuntimeException ex) {
            log.warn("Khong goi duoc Gemini, chuyen sang du phong cuc bo: {}", ex.getMessage());
            return localAdvisor.answer(
                q, titles, policies, blockOverdue, user, myLoans, myReservations,
                "Kết nối Gemini tạm gián đoạn, đã chuyển sang chế độ dự phòng cục bộ trên dữ liệu thật.",
                startNs
            );
        }
    }

    @Override
    public TitleSuggestion suggestCatalogMetadata(String title, String authors, String publisher, Integer publishYear) {
        String cleanTitle = title == null ? "" : title.trim();
        if (cleanTitle.isEmpty()) {
            throw new BusinessException("BAD_REQUEST", "Vui lòng nhập tên đầu sách trước khi gợi ý bằng AI.");
        }
        List<ShelfLocation> locations = catalog.locations();
        if (!geminiClient.isConfigured()) {
            return localAdvisor.suggestCatalogMetadata(
                cleanTitle, authors, publisher, publishYear, locations,
                "Chưa cấu hình GEMINI_API_KEY, đang dùng phân loại cục bộ."
            );
        }
        try {
            StringBuilder sb = new StringBuilder();
            sb.append("Thông tin đầu sách:\n");
            sb.append("- Tên sách: ").append(cleanTitle).append('\n');
            if (authors != null && !authors.isBlank()) sb.append("- Tác giả: ").append(authors.trim()).append('\n');
            if (publisher != null && !publisher.isBlank()) sb.append("- Nhà xuất bản: ").append(publisher.trim()).append('\n');
            if (publishYear != null) sb.append("- Năm xuất bản: ").append(publishYear).append('\n');
            sb.append("\nDanh sách vị trí kệ thật trong thư viện:\n");
            for (ShelfLocation loc : locations) {
                sb.append("- ").append(loc.locationId()).append(": ").append(loc.branch())
                  .append(" / ").append(loc.room()).append(" / giá ").append(loc.shelfCode()).append('\n');
            }
            JsonNode json = geminiClient.generateJson(CATALOG_SYSTEM_INSTRUCTION, List.of(), sb.toString());
            String docTypeRaw = json.path("docType").asText("REFERENCE").trim().toUpperCase();
            String docType = "TEXTBOOK".equals(docTypeRaw) ? "TEXTBOOK" : "REFERENCE";
            String summary = json.path("summary").asText("").trim();
            if (summary.isEmpty()) {
                throw new GeminiClient.GeminiCallException("Thiếu trường summary trong JSON.");
            }
            List<String> keywords = new ArrayList<>();
            JsonNode kwNode = json.path("keywords");
            if (kwNode.isArray()) {
                for (JsonNode k : kwNode) {
                    String s = k.asText("").trim();
                    if (!s.isEmpty() && keywords.size() < 6) keywords.add(s);
                }
            }
            String shelfHint = json.path("shelfHint").asText("").trim();
            return new TitleSuggestion(
                docType,
                summary,
                keywords,
                shelfHint,
                "Google Gemini",
                geminiClient.getModel(),
                false,
                null
            );
        } catch (RuntimeException ex) {
            log.warn("Khong goi duoc Gemini cho suggest-title, dung du phong cuc bo: {}", ex.getMessage());
            return localAdvisor.suggestCatalogMetadata(
                cleanTitle, authors, publisher, publishYear, locations,
                "Kết nối Gemini tạm gián đoạn, đã chuyển sang phân loại cục bộ."
            );
        }
    }

    /** Loc chong ao giac: chi giu lai cac titleId thuc su ton tai trong ket qua PostgreSQL. */
    public static List<RecommendedBook> filterAndEnrichRecommendations(
        JsonNode json,
        List<ICatalogService.TitleSummary> realTitles
    ) {
        Map<String, ICatalogService.TitleSummary> byId = new LinkedHashMap<>();
        for (var ts : realTitles) {
            byId.put(ts.title().titleId().toUpperCase(), ts);
        }
        JsonNode idsNode = json.path("recommendedTitleIds");
        JsonNode reasonsNode = json.path("reasons");
        List<RecommendedBook> out = new ArrayList<>();
        if (!idsNode.isArray()) return out;

        for (JsonNode idNode : idsNode) {
            if (out.size() >= 4) break;
            String rawId = idNode.asText("").trim().toUpperCase();
            ICatalogService.TitleSummary ts = byId.get(rawId);
            if (ts == null) continue;
            if (out.stream().anyMatch(b -> b.titleId().equalsIgnoreCase(ts.title().titleId()))) continue;

            String reason = "";
            if (reasonsNode.isObject()) {
                reason = reasonsNode.path(ts.title().titleId()).asText("");
                if (reason.isBlank()) reason = reasonsNode.path(rawId).asText("");
            }
            if (reason.isBlank()) {
                reason = ts.readOnlyOnly()
                    ? "Tài liệu phù hợp (chỉ đọc tại chỗ)."
                    : (ts.availableCount() > 0 ? "Phù hợp câu hỏi, còn " + ts.availableCount() + " bản." : "Phù hợp câu hỏi (hiện tạm hết bản).");
            }
            String docLabel = ts.title().docType() == DocType.TEXTBOOK ? "Giáo trình" : "Tham khảo";
            out.add(new RecommendedBook(
                ts.title().titleId(),
                ts.title().title(),
                ts.title().authors(),
                docLabel,
                ts.availableCount(),
                ts.borrowableCount(),
                ts.readOnlyOnly(),
                ts.locations(),
                reason.trim()
            ));
        }
        return out;
    }

    private List<BorrowingPolicy> latestPolicies(List<BorrowingPolicy> all) {
        Map<String, BorrowingPolicy> map = new LinkedHashMap<>();
        for (BorrowingPolicy p : all) {
            String key = p.readerGroup().name() + ":" + p.docType().name();
            BorrowingPolicy prev = map.get(key);
            if (prev == null || p.version() > prev.version()) {
                map.put(key, p);
            }
        }
        return new ArrayList<>(map.values());
    }

    private String buildChatContext(
        List<ICatalogService.TitleSummary> titles,
        List<BorrowingPolicy> policies,
        boolean blockOverdue,
        Principal user,
        List<ICirculationService.LoanRow> myLoans,
        List<IReservationService.Row> myReservations
    ) {
        StringBuilder sb = new StringBuilder();
        sb.append("1. Danh mục đầu sách (").append(titles.size()).append(" đầu sách):\n");
        for (var ts : titles) {
            String dt = ts.title().docType() == DocType.TEXTBOOK ? "Giáo trình" : "Tham khảo";
            String state = ts.readOnlyOnly()
                ? "chỉ đọc tại chỗ"
                : ("còn " + ts.availableCount() + "/" + ts.borrowableCount() + " bản cho mượn về");
            String locs = ts.locations().isEmpty() ? "chưa xếp giá" : String.join("; ", ts.locations());
            sb.append("- ").append(ts.title().titleId()).append(" | ").append(ts.title().title())
              .append(" | Tác giả: ").append(ts.title().authors())
              .append(" | Loại: ").append(dt)
              .append(" | Tình trạng: ").append(state)
              .append(" | Vị trí: ").append(locs).append('\n');
        }

        sb.append("\n2. Quy định mượn trả hiện hành:\n");
        for (BorrowingPolicy p : policies) {
            String grp = p.readerGroup() == ReaderGroup.LECTURER ? "Giảng viên" : "Sinh viên";
            String dt = p.docType() == DocType.TEXTBOOK ? "Giáo trình" : "Tham khảo";
            sb.append("- ").append(grp).append(" / ").append(dt)
              .append(": tối đa ").append(p.maxItems()).append(" cuốn, hạn mượn ").append(p.loanDays())
              .append(" ngày, gia hạn tối đa ").append(p.maxRenewals()).append(" lần (")
              .append(p.renewDays()).append(" ngày/lần), giữ đặt mượn ").append(p.holdHours())
              .append(" giờ (v").append(p.version()).append(")\n");
        }
        sb.append("- Chặn mượn/đặt khi đang có sách quá hạn: ").append(blockOverdue ? "Bật" : "Tắt").append('\n');

        sb.append("\n3. Trạng thái người hỏi:\n");
        if (user == null) {
            sb.append("- Khách chưa đăng nhập.\n");
        } else if (user.readerId() == null) {
            sb.append("- Đã đăng nhập vai trò ").append(user.role()).append(" (").append(user.displayName()).append(").\n");
        } else {
            sb.append("- Độc giả đang đăng nhập: ").append(user.displayName()).append('\n');
            if (myLoans != null) {
                var open = myLoans.stream().filter(l -> !"RETURNED".equals(l.status())).toList();
                sb.append("- Phiếu mượn đang mở: ").append(open.size()).append('\n');
                for (var l : open) {
                    sb.append("  + ").append(l.title()).append(" (").append(l.barcode())
                      .append(", hạn trả: ").append(l.dueAt())
                      .append(l.overdue() ? ", QUÁ HẠN" : "").append(")\n");
                }
            }
            if (myReservations != null) {
                sb.append("- Phiếu đặt đang giữ chỗ: ").append(myReservations.size()).append('\n');
                for (var r : myReservations) {
                    sb.append("  + ").append(r.code()).append(": ").append(r.title())
                      .append(" (giữ đến: ").append(r.expiresAt()).append(")\n");
                }
            }
        }
        return sb.toString();
    }
}
