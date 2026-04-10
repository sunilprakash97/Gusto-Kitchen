package com.restaurant.dto;

public record OrderPlacementStatusResponse(
        String status,
        String orderId,
        String orderStatus,
        String error) {

    public static OrderPlacementStatusResponse pending() {
        return new OrderPlacementStatusResponse("PENDING", null, null, null);
    }

    public static OrderPlacementStatusResponse ready(String orderId, String orderStatus) {
        return new OrderPlacementStatusResponse("READY", orderId, orderStatus, null);
    }

    public static OrderPlacementStatusResponse failed(String error) {
        return new OrderPlacementStatusResponse("FAILED", null, null, error);
    }
}
