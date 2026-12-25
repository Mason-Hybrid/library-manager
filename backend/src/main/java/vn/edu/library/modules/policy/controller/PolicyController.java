package vn.edu.library.modules.policy.controller;

import jakarta.servlet.http.HttpServletRequest;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.auth.security.CurrentUser;
import vn.edu.library.modules.auth.security.RequireRole;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.policy.domain.BorrowingPolicy;
import vn.edu.library.modules.policy.service.IBorrowingPolicyService;
import vn.edu.library.modules.reader.domain.ReaderGroup;
import vn.edu.library.shared.common.Codes;

/** UC-09: Cấu hình quy định mượn trả (vai trò Quản lý). */
@RestController
@RequestMapping("/api/policies")
@RequireRole(Role.MANAGER)
class PolicyController {
    record PolicyRequest(ReaderGroup readerGroup, DocType docType, int maxItems, int loanDays, int maxRenewals,
                         int renewDays, int holdHours, LocalDate effectiveFrom) {}
    record CurrentPolicy(ReaderGroup readerGroup, DocType docType, BorrowingPolicy latest, BorrowingPolicy applied) {}

    private final IBorrowingPolicyService policy;

    PolicyController(IBorrowingPolicyService policy) { this.policy = policy; }

    @GetMapping
    Map<String, Object> list() {
        var all = policy.listPolicies();
        var current = new java.util.ArrayList<CurrentPolicy>();
        for (var g : ReaderGroup.values())
            for (var dt : DocType.values()) {
                var latest = all.stream().filter(p -> p.readerGroup() == g && p.docType() == dt).findFirst().orElse(null);
                current.add(new CurrentPolicy(g, dt, latest, policy.getApplicablePolicy(g, dt)));
            }
        return Map.of("current", current, "versions", all, "blockOverdue", policy.blockOverdue());
    }

    @PostMapping
    BorrowingPolicy save(@RequestBody PolicyRequest r, HttpServletRequest req) {
        var u = CurrentUser.of(req);
        var from = r.effectiveFrom() == null ? null : r.effectiveFrom().atStartOfDay(Codes.ZONE).toOffsetDateTime();
        return policy.updatePolicy(new IBorrowingPolicyService.PolicyChange(r.readerGroup(), r.docType(), r.maxItems(),
                r.loanDays(), r.maxRenewals(), r.renewDays(), r.holdHours(), from), u.accountId(), u.username(), req.getRemoteAddr());
    }

    @PutMapping("/block-overdue")
    Map<String, Boolean> blockOverdue(@RequestBody Map<String, Boolean> body, HttpServletRequest req) {
        var u = CurrentUser.of(req);
        policy.setBlockOverdue(Boolean.TRUE.equals(body.get("enabled")), u.accountId(), u.username(), req.getRemoteAddr());
        return Map.of("enabled", policy.blockOverdue());
    }
}
