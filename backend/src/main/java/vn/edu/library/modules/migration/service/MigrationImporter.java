package vn.edu.library.modules.migration.service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.library.modules.catalog.domain.BookTitle;
import vn.edu.library.modules.catalog.domain.CopyStatus;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.catalog.domain.ShelfLocation;
import vn.edu.library.modules.catalog.domain.UsageMode;
import vn.edu.library.modules.catalog.service.ICatalogService;
import vn.edu.library.modules.history.service.IHistoryAuditService;
import vn.edu.library.modules.migration.domain.ImportDataset;
import vn.edu.library.modules.migration.domain.ImportLog;
import vn.edu.library.modules.migration.domain.ImportLogRepository;
import vn.edu.library.modules.reader.domain.CardStatus;
import vn.edu.library.modules.reader.domain.Reader;
import vn.edu.library.modules.reader.domain.ReaderGroup;
import vn.edu.library.modules.reader.service.IReaderService;
import vn.edu.library.shared.common.Actor;
import vn.edu.library.shared.exception.BusinessException;

/**
 * UC-11: Kiểm tra 6 tiêu chí chất lượng dữ liệu và nạp tệp CSV cũ (đầu sách, bản sách, độc giả).
 * Phụ thuộc một chiều vào ICatalogService, IReaderService và IHistoryAuditService (theo Hình 3.5).
 */
@Service
class MigrationImporter implements IMigrationService {
    private static final Pattern TITLE_ID_PATTERN = Pattern.compile("^[A-Z0-9_-]{2,20}$");
    private static final Pattern BARCODE_PATTERN = Pattern.compile("^[A-Z0-9_-]{3,30}$");
    private static final Pattern READER_CODE_PATTERN = Pattern.compile("^[A-Z0-9_-]{3,20}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Pattern ISO_DATE_PATTERN = Pattern.compile("^\\d{4}-\\d{2}-\\d{2}$");
    private static final DateTimeFormatter STRICT_ISO_DATE = DateTimeFormatter.ofPattern("uuuu-MM-dd")
            .withResolverStyle(ResolverStyle.STRICT);

    private record DatasetMeta(List<String> requiredHeaders, List<String> nonEmptyFields) {}

    private static final Map<ImportDataset, DatasetMeta> META = Map.of(
            ImportDataset.TITLES, new DatasetMeta(
                    List.of("titleId", "isbn", "title", "authors", "publisher", "publishYear", "docType"),
                    List.of("titleId", "title", "authors", "docType")
            ),
            ImportDataset.COPIES, new DatasetMeta(
                    List.of("barcode", "titleId", "locationId", "usageMode", "status"),
                    List.of("barcode", "titleId", "locationId")
            ),
            ImportDataset.READERS, new DatasetMeta(
                    List.of("readerCode", "fullName", "email", "readerGroup", "cardStatus", "cardExpiry"),
                    List.of("readerCode", "fullName", "readerGroup", "cardExpiry")
            )
    );

    private static final class MutableCheck {
        final int id;
        final String name;
        boolean passed = true;
        int failCount = 0;
        String detail;

        MutableCheck(int id, String name, String detail) {
            this.id = id;
            this.name = name;
            this.detail = detail;
        }

        void fail() {
            this.passed = false;
            this.failCount += 1;
        }

        CheckResult freeze() {
            String text = passed ? detail : "Phát hiện " + failCount + " vấn đề cần rà soát.";
            return new CheckResult(id, name, passed, failCount, text);
        }
    }

    private final ImportLogRepository importLogs;
    private final ICatalogService catalog;
    private final IReaderService readers;
    private final IHistoryAuditService audit;

    MigrationImporter(ImportLogRepository importLogs, ICatalogService catalog,
                      IReaderService readers, IHistoryAuditService audit) {
        this.importLogs = importLogs;
        this.catalog = catalog;
        this.readers = readers;
        this.audit = audit;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ImportLog> logs() {
        return importLogs.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public ValidationReport validate(ImportDataset dataset, String fileName, String csvText) {
        if (dataset == null) {
            throw new BusinessException("INVALID_DATASET", "Loại dữ liệu nhập không hợp lệ.");
        }
        String safeFile = normalizeFileName(fileName);
        DatasetMeta meta = META.get(dataset);
        List<MutableCheck> checks = List.of(
                new MutableCheck(1, "Cấu trúc tệp và cột bắt buộc", "Đủ cột tiêu đề và số lượng cột khớp nhau."),
                new MutableCheck(2, "Trường bắt buộc không trống", "Không có ô bắt buộc nào bị bỏ trống."),
                new MutableCheck(3, "Kiểu dữ liệu và miền giá trị", "Năm xuất bản, email, ngày hạn và mã phân loại hợp lệ."),
                new MutableCheck(4, "Không trùng mã trong tệp nhập", "Các mã khóa chính trong tệp đều duy nhất."),
                new MutableCheck(5, "Toàn vẹn tham chiếu và nghiệp vụ", "Định dạng mã và khóa ngoại (đầu sách, vị trí) đều hợp lệ."),
                new MutableCheck(6, "Đối chiếu trùng với dữ liệu hiện có", "Chưa tồn tại mã nào bị trùng trong cơ sở dữ liệu.")
        );

        List<List<String>> parsed = parseCsvText(csvText);
        if (parsed.size() < 2) {
            MutableCheck c1 = checks.get(0);
            c1.fail();
            String msg = parsed.isEmpty() ? "Tệp CSV đang rỗng." : "Tệp chỉ có dòng tiêu đề, chưa có dòng dữ liệu nào.";
            List<CheckResult> frozen = new ArrayList<>();
            frozen.add(new CheckResult(1, c1.name, false, 1, msg));
            for (int i = 1; i < checks.size(); i++) frozen.add(checks.get(i).freeze());
            return new ValidationReport(dataset, safeFile, 0, 0, 0, frozen, List.of());
        }

        List<String> headers = parsed.get(0);
        List<String> missingHeaders = meta.requiredHeaders().stream().filter(h -> !headers.contains(h)).toList();
        if (!missingHeaders.isEmpty()) {
            MutableCheck c1 = checks.get(0);
            String msg = "Thiếu cột bắt buộc: " + String.join(", ", missingHeaders) + ".";
            List<CheckResult> frozen = new ArrayList<>();
            frozen.add(new CheckResult(1, c1.name, false, missingHeaders.size(), msg));
            for (int i = 1; i < checks.size(); i++) frozen.add(checks.get(i).freeze());
            return new ValidationReport(dataset, safeFile, 0, 0, 0, frozen, List.of());
        }

        Set<String> existingTitleIds = catalog.allTitles().stream()
                .map(BookTitle::titleId)
                .collect(Collectors.toSet());
        Set<String> existingLocationIds = catalog.locations().stream()
                .map(ShelfLocation::locationId)
                .collect(Collectors.toSet());

        Map<String, Integer> seenInFile = new HashMap<>();
        List<RowResult> rows = new ArrayList<>();

        for (int idx = 1; idx < parsed.size(); idx++) {
            int lineNumber = idx + 1;
            List<String> cols = parsed.get(idx);
            Map<String, String> raw = new LinkedHashMap<>();
            for (int i = 0; i < headers.size(); i++) {
                raw.put(headers.get(i), i < cols.size() ? cols.get(i) : "");
            }
            Map<String, Object> normalized = new LinkedHashMap<>();
            List<RowError> errors = new ArrayList<>();

            if (cols.size() != headers.size()) {
                markFail(checks, errors, 1, "Số cột (" + cols.size() + ") không khớp dòng tiêu đề (" + headers.size() + ").");
            }
            for (String f : meta.nonEmptyFields()) {
                if (raw.getOrDefault(f, "").isBlank()) {
                    markFail(checks, errors, 2, "Thiếu giá trị ở cột bắt buộc \"" + f + "\".");
                }
            }

            switch (dataset) {
                case TITLES -> validateTitleRow(raw, normalized, errors, checks, seenInFile, existingTitleIds, lineNumber);
                case COPIES -> validateCopyRow(raw, normalized, errors, checks, seenInFile, existingTitleIds, existingLocationIds, lineNumber);
                case READERS -> validateReaderRow(raw, normalized, errors, checks, seenInFile, lineNumber);
            }

            rows.add(new RowResult(lineNumber, raw, normalized, errors.isEmpty(), errors));
        }

        int validCount = (int) rows.stream().filter(RowResult::ok).count();
        int errorCount = rows.size() - validCount;
        List<CheckResult> frozen = checks.stream().map(MutableCheck::freeze).toList();
        return new ValidationReport(dataset, safeFile, rows.size(), validCount, errorCount, frozen, rows);
    }

    @Override
    @Transactional
    public CommitResult commit(ImportDataset dataset, String fileName, String csvText,
                               boolean skipInvalid, Actor actor, String actorDisplayName) {
        ValidationReport report = validate(dataset, fileName, csvText);
        if (!report.checks().get(0).passed() || report.totalRows() == 0) {
            throw new BusinessException("INVALID", report.checks().get(0).detail());
        }
        if (!skipInvalid && report.errorCount() > 0) {
            throw new BusinessException("VALIDATION_FAILED",
                    "Tệp có " + report.errorCount() + " dòng chưa đạt kiểm tra. Vui lòng sửa tệp hoặc chọn chế độ bỏ qua dòng lỗi.");
        }
        List<RowResult> validRows = report.rows().stream().filter(RowResult::ok).toList();
        if (validRows.isEmpty()) {
            throw new BusinessException("NO_VALID_ROWS", "Không có dòng dữ liệu hợp lệ nào để nạp.");
        }

        for (RowResult r : validRows) {
            Map<String, Object> n = r.normalized();
            switch (dataset) {
                case TITLES -> catalog.saveTitle(new BookTitle(
                        (String) n.get("titleId"),
                        emptyToNull((String) n.get("isbn")),
                        (String) n.get("title"),
                        (String) n.get("authors"),
                        (String) n.get("publisher"),
                        (Integer) n.get("publishYear"),
                        DocType.valueOf((String) n.get("docType")),
                        Boolean.TRUE.equals(n.get("active"))
                ), true, actor);
                case COPIES -> catalog.addCopy(
                        (String) n.get("titleId"),
                        (String) n.get("barcode"),
                        (String) n.get("locationId"),
                        UsageMode.valueOf((String) n.get("usageMode")),
                        CopyStatus.valueOf((String) n.get("status")),
                        actor
                );
                case READERS -> readers.create(new Reader(
                        0L,
                        (String) n.get("readerCode"),
                        (String) n.get("fullName"),
                        emptyToNull((String) n.get("email")),
                        ReaderGroup.valueOf((String) n.get("readerGroup")),
                        CardStatus.valueOf((String) n.get("cardStatus")),
                        LocalDate.parse((String) n.get("cardExpiry"), STRICT_ISO_DATE)
                ), actor);
            }
        }

        ImportLog log = importLogs.insert(
                dataset,
                report.fileName(),
                report.totalRows(),
                validRows.size(),
                report.errorCount(),
                actor.username(),
                actorDisplayName == null || actorDisplayName.isBlank() ? actor.username() : actorDisplayName
        );
        String rawTarget = report.fileName() + " (" + validRows.size() + " dòng)";
        String safeTarget = rawTarget.length() > 50 ? rawTarget.substring(0, 50) : rawTarget;
        audit.recordAudit(actor.accountId(), "IMPORT_DATA:" + dataset.name(), "import", safeTarget, actor.ip());

        String suffix = report.errorCount() > 0 ? " (bỏ qua " + report.errorCount() + " dòng lỗi)" : "";
        String message = "Đã nạp thành công " + validRows.size() + " dòng vào danh mục " + dataset.label + suffix + ".";
        return new CommitResult(validRows.size(), report.errorCount(), log, message);
    }

    private void validateTitleRow(Map<String, String> raw, Map<String, Object> normalized, List<RowError> errors,
                                  List<MutableCheck> checks, Map<String, Integer> seenInFile,
                                  Set<String> existingTitleIds, int lineNumber) {
        String titleId = raw.getOrDefault("titleId", "").trim().toUpperCase(Locale.ROOT);
        String docType = raw.getOrDefault("docType", "").trim().toUpperCase(Locale.ROOT);
        String yearRaw = raw.getOrDefault("publishYear", "").trim();
        Integer publishYear = null;
        if (!yearRaw.isEmpty()) {
            try {
                int y = Integer.parseInt(yearRaw);
                if (y < 1900 || y > 2100) {
                    markFail(checks, errors, 3, "Năm xuất bản \"" + yearRaw + "\" phải là số nguyên từ 1900 đến 2100.");
                } else {
                    publishYear = y;
                }
            } catch (NumberFormatException e) {
                markFail(checks, errors, 3, "Năm xuất bản \"" + yearRaw + "\" phải là số nguyên từ 1900 đến 2100.");
            }
        }
        String activeRaw = raw.getOrDefault("active", "").trim().toLowerCase(Locale.ROOT);
        boolean active = activeRaw.isEmpty() || "true".equals(activeRaw);
        if (!activeRaw.isEmpty() && !"true".equals(activeRaw) && !"false".equals(activeRaw)) {
            markFail(checks, errors, 3, "Cột active \"" + raw.get("active") + "\" chỉ nhận true hoặc false.");
        }
        if (!docType.isEmpty() && !"TEXTBOOK".equals(docType) && !"REFERENCE".equals(docType)) {
            markFail(checks, errors, 3, "Loại tài liệu \"" + raw.get("docType") + "\" không hợp lệ (chỉ nhận TEXTBOOK hoặc REFERENCE).");
        }
        if (!titleId.isEmpty()) {
            if (seenInFile.containsKey(titleId)) {
                markFail(checks, errors, 4, "Trùng mã đầu sách " + titleId + " với dòng " + seenInFile.get(titleId) + ".");
            } else {
                seenInFile.put(titleId, lineNumber);
            }
            if (!TITLE_ID_PATTERN.matcher(titleId).matches()) {
                markFail(checks, errors, 5, "Mã đầu sách \"" + titleId + "\" chỉ gồm chữ in hoa, số, \"-\" hoặc \"_\" (2-20 ký tự).");
            }
            if (existingTitleIds.contains(titleId)) {
                markFail(checks, errors, 6, "Mã đầu sách " + titleId + " đã tồn tại trong danh mục.");
            }
        }
        String publisher = raw.getOrDefault("publisher", "").trim();
        normalized.put("titleId", titleId);
        normalized.put("isbn", raw.getOrDefault("isbn", "").trim());
        normalized.put("title", raw.getOrDefault("title", "").trim());
        normalized.put("authors", raw.getOrDefault("authors", "").trim());
        normalized.put("publisher", publisher.isEmpty() ? "NXB Đại học" : publisher);
        normalized.put("publishYear", publishYear);
        normalized.put("docType", docType);
        normalized.put("active", active);
    }

    private void validateCopyRow(Map<String, String> raw, Map<String, Object> normalized, List<RowError> errors,
                                 List<MutableCheck> checks, Map<String, Integer> seenInFile,
                                 Set<String> existingTitleIds, Set<String> existingLocationIds, int lineNumber) {
        String barcode = raw.getOrDefault("barcode", "").trim().toUpperCase(Locale.ROOT);
        String titleId = raw.getOrDefault("titleId", "").trim().toUpperCase(Locale.ROOT);
        String locationId = raw.getOrDefault("locationId", "").trim().toUpperCase(Locale.ROOT);
        String usageRaw = raw.getOrDefault("usageMode", "").trim();
        String usageMode = usageRaw.isEmpty() ? "BORROWABLE" : usageRaw.toUpperCase(Locale.ROOT);
        String statusRaw = raw.getOrDefault("status", "").trim();
        String status = statusRaw.isEmpty() ? "AVAILABLE" : statusRaw.toUpperCase(Locale.ROOT);

        if (!"BORROWABLE".equals(usageMode) && !"READ_ONLY".equals(usageMode)) {
            markFail(checks, errors, 3, "Chế độ \"" + usageRaw + "\" không hợp lệ (chỉ nhận BORROWABLE hoặc READ_ONLY).");
        }
        if (!"AVAILABLE".equals(status) && !"DAMAGED".equals(status) && !"LOST".equals(status)) {
            markFail(checks, errors, 3, "Trạng thái \"" + statusRaw + "\" không hợp lệ khi nhập kho (chỉ nhận AVAILABLE, DAMAGED hoặc LOST).");
        }
        if (!barcode.isEmpty()) {
            if (seenInFile.containsKey(barcode)) {
                markFail(checks, errors, 4, "Trùng mã bản sách " + barcode + " với dòng " + seenInFile.get(barcode) + ".");
            } else {
                seenInFile.put(barcode, lineNumber);
            }
            if (!BARCODE_PATTERN.matcher(barcode).matches()) {
                markFail(checks, errors, 5, "Mã bản sách \"" + barcode + "\" chỉ gồm chữ in hoa, số, \"-\" hoặc \"_\" (3-30 ký tự).");
            }
            if (catalog.findCopyByBarcode(barcode).isPresent()) {
                markFail(checks, errors, 6, "Mã bản sách " + barcode + " đã tồn tại trong kho.");
            }
        }
        if (!titleId.isEmpty() && !existingTitleIds.contains(titleId)) {
            markFail(checks, errors, 5, "Không tìm thấy đầu sách tham chiếu \"" + titleId + "\".");
        }
        if (!locationId.isEmpty() && !existingLocationIds.contains(locationId)) {
            markFail(checks, errors, 5, "Không tìm thấy vị trí lưu trữ \"" + locationId + "\".");
        }
        normalized.put("barcode", barcode);
        normalized.put("titleId", titleId);
        normalized.put("locationId", locationId);
        normalized.put("usageMode", usageMode);
        normalized.put("status", status);
    }

    private void validateReaderRow(Map<String, String> raw, Map<String, Object> normalized, List<RowError> errors,
                                   List<MutableCheck> checks, Map<String, Integer> seenInFile, int lineNumber) {
        String readerCode = raw.getOrDefault("readerCode", "").trim().toUpperCase(Locale.ROOT);
        String email = raw.getOrDefault("email", "").trim();
        String readerGroup = raw.getOrDefault("readerGroup", "").trim().toUpperCase(Locale.ROOT);
        String cardStatusRaw = raw.getOrDefault("cardStatus", "").trim();
        String cardStatus = cardStatusRaw.isEmpty() ? "ACTIVE" : cardStatusRaw.toUpperCase(Locale.ROOT);
        String cardExpiry = raw.getOrDefault("cardExpiry", "").trim();

        if (!readerGroup.isEmpty() && !"STUDENT".equals(readerGroup) && !"LECTURER".equals(readerGroup)) {
            markFail(checks, errors, 3, "Nhóm độc giả \"" + raw.get("readerGroup") + "\" không hợp lệ (chỉ nhận STUDENT hoặc LECTURER).");
        }
        if (!"ACTIVE".equals(cardStatus) && !"LOCKED".equals(cardStatus)) {
            markFail(checks, errors, 3, "Trạng thái thẻ \"" + cardStatusRaw + "\" không hợp lệ (chỉ nhận ACTIVE hoặc LOCKED).");
        }
        if (!email.isEmpty() && !EMAIL_PATTERN.matcher(email).matches()) {
            markFail(checks, errors, 3, "Email \"" + email + "\" không đúng định dạng.");
        }
        if (!cardExpiry.isEmpty()) {
            if (!ISO_DATE_PATTERN.matcher(cardExpiry).matches()) {
                markFail(checks, errors, 3, "Ngày hết hạn \"" + cardExpiry + "\" phải theo định dạng YYYY-MM-DD.");
            } else {
                try {
                    LocalDate.parse(cardExpiry, STRICT_ISO_DATE);
                } catch (DateTimeParseException e) {
                    markFail(checks, errors, 5, "Ngày hết hạn \"" + cardExpiry + "\" không phải ngày hợp lệ trên lịch.");
                }
            }
        }
        if (!readerCode.isEmpty()) {
            if (seenInFile.containsKey(readerCode)) {
                markFail(checks, errors, 4, "Trùng mã độc giả " + readerCode + " với dòng " + seenInFile.get(readerCode) + ".");
            } else {
                seenInFile.put(readerCode, lineNumber);
            }
            if (!READER_CODE_PATTERN.matcher(readerCode).matches()) {
                markFail(checks, errors, 5, "Mã độc giả \"" + readerCode + "\" chỉ gồm chữ in hoa, số, \"-\" hoặc \"_\" (3-20 ký tự).");
            }
            if (readers.findByCode(readerCode).isPresent()) {
                markFail(checks, errors, 6, "Mã độc giả " + readerCode + " đã tồn tại trong hệ thống.");
            }
        }
        normalized.put("readerCode", readerCode);
        normalized.put("fullName", raw.getOrDefault("fullName", "").trim());
        normalized.put("email", email);
        normalized.put("readerGroup", readerGroup);
        normalized.put("cardStatus", cardStatus);
        normalized.put("cardExpiry", cardExpiry);
    }

    private static void markFail(List<MutableCheck> checks, List<RowError> errors, int checkId, String message) {
        errors.add(new RowError(checkId, message));
        checks.get(checkId - 1).fail();
    }

    private static String normalizeFileName(String fileName) {
        String s = fileName == null || fileName.isBlank() ? "du-lieu.csv" : fileName.trim();
        return s.length() > 255 ? s.substring(0, 255) : s;
    }

    private static String emptyToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    static List<List<String>> parseCsvText(String rawText) {
        String clean = (rawText == null ? "" : rawText);
        if (clean.startsWith("\uFEFF")) clean = clean.substring(1);
        clean = clean.replace("\r\n", "\n").replace("\r", "\n");

        List<List<String>> rows = new ArrayList<>();
        List<String> row = new ArrayList<>();
        StringBuilder field = new StringBuilder();
        boolean inQuotes = false;

        for (int i = 0; i < clean.length(); i++) {
            char ch = clean.charAt(i);
            if (inQuotes) {
                if (ch == '"') {
                    if (i + 1 < clean.length() && clean.charAt(i + 1) == '"') {
                        field.append('"');
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    field.append(ch);
                }
            } else if (ch == '"') {
                inQuotes = true;
            } else if (ch == ',') {
                row.add(field.toString().trim());
                field.setLength(0);
            } else if (ch == '\n') {
                row.add(field.toString().trim());
                field.setLength(0);
                if (row.stream().anyMatch(c -> !c.isEmpty())) rows.add(row);
                row = new ArrayList<>();
            } else {
                field.append(ch);
            }
        }
        row.add(field.toString().trim());
        if (row.stream().anyMatch(c -> !c.isEmpty())) rows.add(row);
        return rows;
    }
}
