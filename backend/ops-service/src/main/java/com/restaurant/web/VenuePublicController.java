package com.restaurant.web;

import com.restaurant.dto.VenuePublicStatusResponse;
import com.restaurant.service.VenueSettingsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/venue")
@RequiredArgsConstructor
public class VenuePublicController {

    private final VenueSettingsService venueSettingsService;

    @GetMapping("/status")
    public VenuePublicStatusResponse status() {
        return venueSettingsService.publicStatus();
    }
}
