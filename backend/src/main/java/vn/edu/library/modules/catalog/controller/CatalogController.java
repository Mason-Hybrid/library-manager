package vn.edu.library.modules.catalog.controller;

import java.util.List;
import org.springframework.web.bind.annotation.*;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.catalog.service.ICatalogService;

/** UC-01: Tra cứu tài liệu, không cần đăng nhập. */
@RestController
@RequestMapping("/api/titles")
class CatalogController {
    private final ICatalogService catalog;

    CatalogController(ICatalogService catalog) { this.catalog = catalog; }

    @GetMapping
    List<ICatalogService.TitleSummary> search(@RequestParam(required = false) String q,
                                              @RequestParam(required = false) DocType docType) {
        return catalog.searchTitles(q, docType);
    }

    @GetMapping("/{titleId}/holdings")
    ICatalogService.TitleHoldings holdings(@PathVariable String titleId) {
        return catalog.titleHoldings(titleId);
    }
}
