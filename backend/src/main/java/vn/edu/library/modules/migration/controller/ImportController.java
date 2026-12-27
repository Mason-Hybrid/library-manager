package vn.edu.library.modules.migration.controller;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.web.bind.annotation.*;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.auth.security.CurrentUser;
import vn.edu.library.modules.auth.security.RequireRole;
import vn.edu.library.modules.migration.domain.ImportDataset;
import vn.edu.library.modules.migration.domain.ImportLog;
import vn.edu.library.modules.migration.service.IMigrationService;
import vn.edu.library.shared.common.Actor;
import vn.edu.library.shared.exception.BusinessException;

/** UC-11: Kiểm tra và nhập dữ liệu từ tệp CSV cũ (chỉ vai trò Quản trị hệ thống). */
@RestController
@RequestMapping("/api/admin/import")
@RequireRole(Role.ADMIN)
class ImportController {
    record ValidateRequest(String dataset, String fileName, String csvText) {}
    record CommitRequest(String dataset, String fileName, String csvText, Boolean skipInvalid) {}

    private final IMigrationService migration;

    ImportController(IMigrationService migration) {
        this.migration = migration;
    }

    private static ImportDataset parseDataset(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BusinessException("INVALID_DATASET", "Loại dữ liệu nhập không hợp lệ.");
        }
        try {
            return ImportDataset.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException("INVALID_DATASET", "Loại dữ liệu nhập không hợp lệ.");
        }
    }

    @GetMapping("/logs")
    List<ImportLog> logs() {
        return migration.logs();
    }

    @PostMapping("/validate")
    IMigrationService.ValidationReport validate(@RequestBody ValidateRequest req) {
        return migration.validate(parseDataset(req.dataset()), req.fileName(), req.csvText());
    }

    @PostMapping("/commit")
    IMigrationService.CommitResult commit(@RequestBody CommitRequest req, HttpServletRequest httpReq) {
        var u = CurrentUser.of(httpReq);
        var actor = new Actor(u.accountId(), u.username(), httpReq.getRemoteAddr());
        return migration.commit(parseDataset(req.dataset()), req.fileName(), req.csvText(),
                Boolean.TRUE.equals(req.skipInvalid()), actor, u.displayName());
    }
}
