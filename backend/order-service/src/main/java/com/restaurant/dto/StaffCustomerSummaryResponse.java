package com.restaurant.dto;

public record StaffCustomerSummaryResponse(
        String email,
        String displayName,
        long orderCount,
        long totalSpentCents
) {}
