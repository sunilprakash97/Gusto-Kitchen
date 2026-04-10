package com.restaurant.web;

import com.restaurant.dto.VenueSettingsResponse;
import com.restaurant.dto.VenueSettingsUpdateRequest;
import com.restaurant.service.StaffAuthService;
import com.restaurant.service.VenueSettingsService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

@Validated
@RestController
@RequestMapping("/api/staff/venue-settings")
@RequiredArgsConstructor
public class StaffVenueController {

    private final VenueSettingsService venueSettingsService;
    private final StaffAuthService staffAuthService;

    @GetMapping
    public VenueSettingsResponse get(@RequestParam @NotBlank String email) {
        staffAuthService.assertStaffEmail(email);
        return venueSettingsService.toResponse();
    }

    @PutMapping
    public VenueSettingsResponse put(
            @RequestParam @NotBlank String email, @Valid @RequestBody VenueSettingsUpdateRequest body) {
        staffAuthService.assertStaffEmail(email);
        return venueSettingsService.update(body);
    }
}
