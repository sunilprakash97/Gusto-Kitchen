package com.restaurant.dto;

import com.restaurant.validation.ValidationPatterns;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ConfirmPaymentRequest(
        @NotBlank @Size(max = 64) String orderId,
        @NotBlank @Size(max = 128) String paymentIntentId,
        @NotBlank
                @Size(max = 320)
                @Pattern(regexp = ValidationPatterns.EMAIL_LIKE, message = "Invalid email")
                String customerEmail
) {}
