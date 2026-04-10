package com.restaurant.dto;

public record ProfileResponse(
        String email,
        String displayName,
        String phone,
        String defaultAddressLine1,
        String defaultAddressLine2,
        String defaultCity,
        String defaultRegion,
        String defaultPostalCode,
        String defaultCountry
) {}
