package com.restaurant.dto;

public record OrderPaidMessage(String orderId, String customerEmail, String customerName, long amountCents) {}
