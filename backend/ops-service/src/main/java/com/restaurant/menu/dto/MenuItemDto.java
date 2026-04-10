package com.restaurant.menu.dto;

import java.util.List;

public record MenuItemDto(
        Long id,
        String name,
        String description,
        String category,
        double price,
        List<String> mealPeriods,
        boolean chefSpecial) {}
