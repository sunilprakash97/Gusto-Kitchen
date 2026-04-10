package com.restaurant.dto;

import java.time.Instant;

public record OrderStatusEventResponse(
        String code,
        String title,
        String detail,
        Instant at
) {}
