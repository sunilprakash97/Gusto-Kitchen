package com.restaurant.web;

import com.restaurant.dto.ReservationResponse;
import com.restaurant.service.StaffAuthService;
import com.restaurant.service.ReservationService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

import java.util.List;

@Validated
@RestController
@RequestMapping("/api/staff/reservations")
@RequiredArgsConstructor
public class StaffReservationController {

    private final ReservationService reservationService;
    private final StaffAuthService staffAuthService;

    @GetMapping
    public List<ReservationResponse> list(@RequestParam @NotBlank String email) {
        staffAuthService.assertStaffEmail(email);
        return reservationService.listAllPersistedBookings();
    }
}
