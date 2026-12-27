package vn.edu.library.modules.assistant.domain;

import java.util.List;

/** Dau sach that tu PostgreSQL duoc Tro ly AI goi y kem ly do va tinh trang con ban. */
public record RecommendedBook(
    String titleId,
    String title,
    String authors,
    String docTypeLabel,
    int availableCount,
    int borrowableCount,
    boolean readOnlyOnly,
    List<String> locations,
    String reason
) {}
