package vn.edu.library.modules.assistant.domain;

import java.util.List;

/** Ket qua goi y phan loai, tom tat, tu khoa va vi tri luu tru khi them/sua dau sach (UC-02). */
public record TitleSuggestion(
    String docType,
    String summary,
    List<String> keywords,
    String shelfHint,
    String provider,
    String model,
    boolean fallback,
    String notice
) {}
