package vn.edu.library.modules.history.controller;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.web.bind.annotation.*;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.auth.security.CurrentUser;
import vn.edu.library.modules.auth.security.RequireRole;
import vn.edu.library.modules.history.domain.EventType;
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
    List<HistoryEvent> all(@RequestParam(required = false) String q,
                           @RequestParam(required = false) EventType eventType,
                           @RequestParam(defaultValue = "100") int limit,
                           @RequestParam(defaultValue = "0") int offset) {
        return history.queryHistory(q, eventType, null, limit, offset);
    }

    @GetMapping("/stats")
    @RequireRole({Role.LIBRARIAN, Role.MANAGER})
    IHistoryAuditService.HistoryStats stats() {
        return history.stats();
    }

    @GetMapping("/audit")
    @RequireRole(Role.ADMIN)
    List<vn.edu.library.modules.history.domain.HistoryRepository.AuditEntry> audit(
            @RequestParam(defaultValue = "300") int limit,
            @RequestParam(defaultValue = "0") int offset) {
        return history.queryAudit(limit, offset);
    }

    @GetMapping("/me")
    @RequireRole(Role.READER)
    List<HistoryEvent> mine(HttpServletRequest req,
                            @RequestParam(defaultValue = "100") int limit,
                            @RequestParam(defaultValue = "0") int offset) {
        return history.queryHistory(null, null, CurrentUser.of(req).readerId(), limit, offset);
    }
}
