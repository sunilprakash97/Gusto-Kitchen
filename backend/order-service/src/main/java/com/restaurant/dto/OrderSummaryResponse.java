package com.restaurant.dto;

import java.time.Instant;

public record OrderSummaryResponse(
        String id,
        String status,
        long amountCents,
        Instant createdAt
) {}
