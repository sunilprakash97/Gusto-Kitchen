package com.restaurant.web;

import com.restaurant.dto.OrderPlacementPolicyResponse;
import com.restaurant.dto.ReservationPolicyResponse;
import com.restaurant.dto.VenueSettingsResponse;
import com.restaurant.service.StaffAuthService;
import com.restaurant.service.VenueSettingsService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

@Validated
@RestController
@RequestMapping("/api/internal/venue-settings")
@RequiredArgsConstructor
public class VenueInternalController {

    private final VenueSettingsService venueSettingsService;
    private final StaffAuthService staffAuthService;

    @GetMapping("/dashboard-venue")
    public VenueSettingsResponse dashboardVenue(@RequestParam @NotBlank String email) {
        staffAuthService.assertStaffEmail(email);
        return venueSettingsService.toResponse();
    }

    
    @GetMapping("/order-placement-policy")
    public OrderPlacementPolicyResponse orderPlacementPolicy() {
        return venueSettingsService.orderPlacementPolicy();
    }

    @GetMapping("/reservation-policy")
    public ReservationPolicyResponse reservationPolicy() {
        return venueSettingsService.reservationPolicy();
    }
}
