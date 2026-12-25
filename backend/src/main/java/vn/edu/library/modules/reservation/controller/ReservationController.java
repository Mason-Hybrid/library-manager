package vn.edu.library.modules.reservation.controller;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.auth.security.CurrentUser;
import vn.edu.library.modules.auth.security.RequireRole;
import vn.edu.library.modules.reservation.service.IReservationService;
import vn.edu.library.shared.exception.ApiResult;

/** UC-07: Đặt mượn trực tuyến (vai trò Độc giả). */
@RestController
@RequestMapping("/api/reservations")
@RequireRole(Role.READER)
class ReservationController {
    record PlaceRequest(String titleId) {}

    private final IReservationService reservations;

    ReservationController(IReservationService reservations) { this.reservations = reservations; }

    @GetMapping("/preview/{titleId}")
    IReservationService.Preview preview(@PathVariable String titleId, HttpServletRequest req) {
        return reservations.preview(CurrentUser.of(req).readerId(), titleId);
    }

    @PostMapping
    ApiResult place(@RequestBody PlaceRequest body, HttpServletRequest req) {
        var u = CurrentUser.of(req);
        var r = reservations.place(u.readerId(), body.titleId(), u.username());
        return ApiResult.ok(9, Map.of("MA_PHIEU", r.code(), "QUAY", r.pickupCounter(), "HAN_GIU", r.holdUntil()), r);
    }

    @PostMapping("/{id}/cancel")
    ApiResult cancel(@PathVariable long id, HttpServletRequest req) {
        var u = CurrentUser.of(req);
        reservations.cancel(u.readerId(), id, u.username());
        return ApiResult.ok(10, Map.of(), null);
    }

    @GetMapping("/me")
    List<IReservationService.Row> mine(HttpServletRequest req) {
        return reservations.listByReader(CurrentUser.of(req).readerId());
    }
}
