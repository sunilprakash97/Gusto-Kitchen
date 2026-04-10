package com.restaurant.dto;

public record OrderPlacementMessage(String placementId, CreateOrderRequest payload) {}
