package com.restaurant.dto;

public record ReservationPlacementStatusResponse(
        String status,
        Long reservationId,
        Long waitlistId,
        Integer queuePosition,
        String message) {

    public static ReservationPlacementStatusResponse pending() {
        return new ReservationPlacementStatusResponse("PENDING", null, null, null, null);
    }

    public static ReservationPlacementStatusResponse confirmed(long reservationId) {
        return new ReservationPlacementStatusResponse("CONFIRMED", reservationId, null, null, null);
    }

    public static ReservationPlacementStatusResponse rejected(String message) {
        return new ReservationPlacementStatusResponse("REJECTED", null, null, null, message);
    }

    public static ReservationPlacementStatusResponse waitlisted(long waitlistId, int queuePosition, String message) {
        return new ReservationPlacementStatusResponse(
                "WAITLISTED", null, waitlistId, queuePosition, message);
    }
}
