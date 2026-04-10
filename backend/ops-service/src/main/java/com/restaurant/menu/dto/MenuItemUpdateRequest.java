package com.restaurant.menu.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

public record MenuItemUpdateRequest(
        @NotBlank String name,
        @NotBlank String description,
        @NotBlank String category,
        @Positive double price,
        boolean chefSpecial) {}
