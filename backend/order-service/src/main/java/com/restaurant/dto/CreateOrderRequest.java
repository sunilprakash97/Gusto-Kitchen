package com.restaurant.dto;

import jakarta.validation.Valid;
import com.restaurant.validation.ValidationPatterns;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateOrderRequest(
        @NotBlank
                @Size(min = 3, max = 320)
                @Pattern(regexp = ValidationPatterns.EMAIL_LIKE, message = "Invalid email")
                String customerEmail,
        @NotBlank @Size(max = 120) String customerName,
        @NotNull @Min(1) Long amountCents,
        @NotEmpty @Valid List<OrderLineRequest> lineItems,
        @NotBlank @Size(max = 200) String addressLine1,
        @NotBlank @Size(max = 80) String city,
        @NotBlank @Size(max = 80) String region,
        @NotBlank @Size(max = 32) String postalCode,
        @NotBlank @Size(max = 80) String country
) {}
