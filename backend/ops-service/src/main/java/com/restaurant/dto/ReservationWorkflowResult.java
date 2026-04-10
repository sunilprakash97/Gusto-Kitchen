package com.restaurant.dto;

public sealed interface ReservationWorkflowResult {

    record Confirmed(ReservationResponse reservation) implements ReservationWorkflowResult {}

    record Rejected(String reason) implements ReservationWorkflowResult {}

    record Waitlisted(long waitlistId, int queuePosition, String message) implements ReservationWorkflowResult {}
}
