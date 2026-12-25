package vn.edu.library.modules.reader.controller;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.web.bind.annotation.*;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.auth.security.CurrentUser;
import vn.edu.library.modules.auth.security.RequireRole;
import vn.edu.library.modules.reader.domain.Reader;
import vn.edu.library.modules.reader.service.IReaderService;
import vn.edu.library.shared.common.Actor;

/** UC-03: Quản lý hồ sơ độc giả (vai trò Nhân viên). */
@RestController
@RequestMapping("/api/readers")
@RequireRole(Role.LIBRARIAN)
class ReaderController {
    private final IReaderService readers;

    ReaderController(IReaderService readers) { this.readers = readers; }

    private static Actor actor(HttpServletRequest req) {
        var u = CurrentUser.of(req);
        return new Actor(u.accountId(), u.username(), req.getRemoteAddr());
    }

    @GetMapping
    @RequireRole({Role.LIBRARIAN, Role.ADMIN})
    List<Reader> search(@RequestParam(required = false) String q) { return readers.search(q); }

    @PostMapping
    Reader create(@RequestBody Reader r, HttpServletRequest req) { return readers.create(r, actor(req)); }

    @PutMapping("/{id}")
    Reader update(@PathVariable long id, @RequestBody Reader r, HttpServletRequest req) {
        return readers.update(new Reader(id, r.readerCode(), r.fullName(), r.email(), r.readerGroup(), r.cardStatus(), r.cardExpiry()), actor(req));
    }
}
