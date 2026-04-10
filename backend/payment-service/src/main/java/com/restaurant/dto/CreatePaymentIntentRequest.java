package com.restaurant.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreatePaymentIntentRequest(
        @NotNull @Min(50) @Max(99999999) Long amountCents,
        @NotBlank @Size(max = 64) String orderId
) {}
