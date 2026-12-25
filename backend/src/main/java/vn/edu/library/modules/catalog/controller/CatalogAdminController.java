package vn.edu.library.modules.catalog.controller;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.web.bind.annotation.*;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.auth.security.CurrentUser;
import vn.edu.library.modules.auth.security.RequireRole;
import vn.edu.library.modules.catalog.domain.*;
import vn.edu.library.modules.catalog.service.ICatalogService;
import vn.edu.library.shared.common.Actor;

/** UC-02: Quản lý đầu sách, bản sách, vị trí (vai trò Nhân viên). Không có thao tác xóa. */
@RestController
@RequestMapping("/api/catalog")
@RequireRole(Role.LIBRARIAN)
class CatalogAdminController {
    record CopyRequest(String barcode, String locationId, UsageMode usageMode, CopyStatus status) {}

    private final ICatalogService catalog;

    CatalogAdminController(ICatalogService catalog) { this.catalog = catalog; }

    private static Actor actor(HttpServletRequest req) {
        var u = CurrentUser.of(req);
        return new Actor(u.accountId(), u.username(), req.getRemoteAddr());
    }

    @GetMapping("/titles")
    List<ICatalogService.TitleDetail> list(@RequestParam(required = false) String q) { return catalog.manageList(q); }

    @GetMapping("/locations")
    List<ShelfLocation> locations() { return catalog.locations(); }

    @PostMapping("/locations")
    ShelfLocation addLocation(@RequestBody ShelfLocation l, HttpServletRequest req) { return catalog.addLocation(l, actor(req)); }

    @PostMapping("/titles")
    BookTitle create(@RequestBody BookTitle t, HttpServletRequest req) { return catalog.saveTitle(t, true, actor(req)); }

    @PutMapping("/titles/{id}")
    BookTitle update(@PathVariable String id, @RequestBody BookTitle t, HttpServletRequest req) {
        return catalog.saveTitle(new BookTitle(id, t.isbn(), t.title(), t.authors(), t.publisher(), t.publishYear(), t.docType(), t.active()),
                false, actor(req));
    }

    @PostMapping("/titles/{id}/copies")
    BookCopy addCopy(@PathVariable String id, @RequestBody CopyRequest r, HttpServletRequest req) {
        return catalog.addCopy(id, r.barcode(), r.locationId(), r.usageMode(), actor(req));
    }

    @PutMapping("/copies/{copyId}")
    void updateCopy(@PathVariable long copyId, @RequestBody CopyRequest r, HttpServletRequest req) {
        catalog.manageCopy(copyId, r.locationId(), r.usageMode(), r.status(), actor(req));
    }
}
