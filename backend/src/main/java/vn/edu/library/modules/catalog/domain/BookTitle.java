package vn.edu.library.modules.catalog.domain;

public record BookTitle(String titleId, String isbn, String title, String authors, String publisher,
                        Integer publishYear, DocType docType, boolean active) {}
