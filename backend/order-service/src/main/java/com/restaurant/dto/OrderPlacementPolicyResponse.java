package com.restaurant.dto;

public record OrderPlacementPolicyResponse(
        boolean onlineOrdersEnabled, boolean restaurantAcceptingGuestsNow) {}
