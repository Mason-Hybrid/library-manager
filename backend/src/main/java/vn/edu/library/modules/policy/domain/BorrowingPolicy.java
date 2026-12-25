package vn.edu.library.modules.policy.domain;

import java.time.OffsetDateTime;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.reader.domain.ReaderGroup;

/** Quy định mượn trả có phiên bản: đổi quy định tạo phiên bản mới, không sửa phiên bản cũ. */
public record BorrowingPolicy(long policyId, ReaderGroup readerGroup, DocType docType, int maxItems, int loanDays,
                              int maxRenewals, int renewDays, int holdHours, int version, OffsetDateTime effectiveFrom) {}
