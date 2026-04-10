package com.restaurant.web;

import com.restaurant.dto.ReservationStatsResponse;
import com.restaurant.service.StaffAuthService;
import com.restaurant.service.ReservationService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

@Validated
@RestController
@RequestMapping("/api/staff/operations")
@RequiredArgsConstructor
public class StaffReservationFloorController {

    private final ReservationService reservationService;
    private final StaffAuthService staffAuthService;

    @GetMapping("/reservation-floor-stats")
    public ReservationStatsResponse reservationFloorStats(@RequestParam @NotBlank String email) {
        staffAuthService.assertStaffEmail(email);
        return reservationService.stats();
    }
}
