package vn.edu.library.modules.catalog.domain;

import java.util.Collection;
import java.util.Map;

/**
 * Cổng truy vấn thông tin thời hạn mượn/giữ chỗ của từng bản sách cho trang chi tiết UC-01.
 * Đặt tại catalog/domain để tránh tạo phụ thuộc vòng từ Danh mục sang Lưu hành hoặc Đặt mượn.
 */
public interface CopyHoldingsQuery {
    record HoldingTiming(String expectedDue, boolean overdue, String holdExpiresAt) {}

    Map<Long, HoldingTiming> activeTimingByCopyIds(Collection<Long> copyIds);
}
