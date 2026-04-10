package com.restaurant.web;

import com.restaurant.dto.ProfileResponse;
import com.restaurant.dto.UpdateProfileRequest;
import com.restaurant.service.ProfileService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

@Validated
@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @GetMapping
    public ProfileResponse get(@RequestParam @NotBlank String email) {
        return profileService.getByEmail(email);
    }

    @PatchMapping
    public ProfileResponse patch(
            @RequestParam @NotBlank String email, @Valid @RequestBody UpdateProfileRequest body) {
        profileService.assertEmailMatches(email, body.email());
        return profileService.upsert(body);
    }
}
