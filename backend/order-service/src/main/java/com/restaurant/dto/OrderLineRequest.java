package com.restaurant.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record OrderLineRequest(
        @NotNull @Min(1) Long menuItemId,
        @NotBlank @Size(max = 200) String name,
        @NotNull @Min(1) @Max(9999) Integer quantity,
        @NotNull @DecimalMin(value = "0.01", inclusive = true) Double unitPrice
) {}
