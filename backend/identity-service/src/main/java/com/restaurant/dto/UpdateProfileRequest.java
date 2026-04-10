package com.restaurant.dto;

import com.restaurant.validation.ValidationPatterns;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank
                @Size(max = 320)
                @Pattern(regexp = ValidationPatterns.EMAIL_LIKE, message = "Invalid email")
                String email,
        @Size(max = 120) String displayName,
        @Size(max = 40) String phone,
        @Size(max = 200) String defaultAddressLine1,
        @Size(max = 200) String defaultAddressLine2,
        @Size(max = 80) String defaultCity,
        @Size(max = 80) String defaultRegion,
        @Size(max = 32) String defaultPostalCode,
        @Size(max = 80) String defaultCountry
) {}
