package vn.edu.library.modules.history.controller;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.web.bind.annotation.*;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.auth.security.CurrentUser;
import vn.edu.library.modules.auth.security.RequireRole;
import vn.edu.library.modules.history.domain.HistoryEvent;
import vn.edu.library.modules.history.service.IHistoryAuditService;

/** UC-08: tra cứu lịch sử (cá nhân; đối soát). */
@RestController
@RequestMapping("/api/history")
class HistoryController {
    private final IHistoryAuditService history;

    HistoryController(IHistoryAuditService history) { this.history = history; }

    @GetMapping
    @RequireRole({Role.LIBRARIAN, Role.MANAGER})
    List<HistoryEvent> all(@RequestParam(required = false) String q) {
        return history.queryHistory(q, null);
    }

    @GetMapping("/audit")
    @RequireRole(Role.ADMIN)
    List<vn.edu.library.modules.history.domain.HistoryRepository.AuditEntry> audit() {
        return history.queryAudit();
    }

    @GetMapping("/me")
    @RequireRole(Role.READER)
    List<HistoryEvent> mine(HttpServletRequest req) {
        return history.queryHistory(null, CurrentUser.of(req).readerId());
    }
}
