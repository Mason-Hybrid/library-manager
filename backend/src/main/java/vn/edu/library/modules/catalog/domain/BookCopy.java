package vn.edu.library.modules.catalog.domain;

public record BookCopy(long copyId, String titleId, String locationId, String barcode,
                       CopyStatus status, UsageMode usageMode) {}
