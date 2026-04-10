package com.restaurant.dto;

import java.time.Instant;

public record StaffOrderSummaryResponse(
        String id,
        String customerEmail,
        String customerName,
        String status,
        long amountCents,
        Instant createdAt
) {}
