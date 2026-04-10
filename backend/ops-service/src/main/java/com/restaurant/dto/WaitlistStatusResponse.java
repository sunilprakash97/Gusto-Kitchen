package com.restaurant.dto;

public record WaitlistStatusResponse(
        long id, String status, int queuePositionAtEntry, String slotKey, Long fulfilledReservationId) {}
