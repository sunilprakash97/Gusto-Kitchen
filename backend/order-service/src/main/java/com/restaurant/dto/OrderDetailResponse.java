package com.restaurant.dto;

import java.time.Instant;
import java.util.List;

public record OrderDetailResponse(
        String id,
        String customerEmail,
        String status,
        long amountCents,
        String addressLine1,
        String addressLine2,
        String city,
        String region,
        String postalCode,
        String country,
        List<OrderLineRequest> lineItems,
        Instant createdAt,
        List<OrderStatusEventResponse> history,
        List<PendingStepResponse> pendingSteps
) {}
