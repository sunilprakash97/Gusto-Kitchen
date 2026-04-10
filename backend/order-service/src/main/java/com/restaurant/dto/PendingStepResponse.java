package com.restaurant.dto;

public record PendingStepResponse(String code, String label, boolean completed, boolean current) {}
