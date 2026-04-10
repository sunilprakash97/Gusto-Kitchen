package com.restaurant.service;

import com.restaurant.domain.VenueSettings;
import com.restaurant.dto.OrderPlacementPolicyResponse;
import com.restaurant.dto.ReservationBookingWindow;
import com.restaurant.dto.ReservationPolicyResponse;
import com.restaurant.dto.VenuePublicStatusResponse;
import com.restaurant.dto.VenueSettingsResponse;
import com.restaurant.dto.VenueSettingsUpdateRequest;
import com.restaurant.repository.VenueSettingsRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;

import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.FORBIDDEN;

@Service
@RequiredArgsConstructor
public class VenueSettingsService {

    private static final DateTimeFormatter HM = DateTimeFormatter.ofPattern("HH:mm");

    private final VenueSettingsRepository repository;

    
    public static boolean computeGuestFacingOpen(VenueSettings s) {
        LocalTime now = LocalTime.now(ZoneId.systemDefault());
        boolean inHours = !now.isBefore(s.getServiceOpensAt()) && now.isBefore(s.getServiceClosesAt());
        return switch (s.getRestaurantVisibilityMode()) {
            case FORCE_CLOSED -> false;
            case FORCE_OPEN -> true;
            case SCHEDULE -> inHours;
        };
    }

    public VenueSettings getOrCreate() {
        return repository
                .findById(VenueSettings.SINGLETON_ID)
                .orElseGet(() -> repository.save(new VenueSettings()));
    }

    public int effectiveOutdoorCap() {
        var s = getOrCreate();
        return s.getOutdoorSeatCapOverride() != null
                ? s.getOutdoorSeatCapOverride()
                : VenueSettings.DEFAULT_OUTDOOR_CAP;
    }

    public int effectiveIndoorCap() {
        var s = getOrCreate();
        return s.getIndoorSeatCapOverride() != null
                ? s.getIndoorSeatCapOverride()
                : VenueSettings.DEFAULT_INDOOR_CAP;
    }

    public ReservationBookingWindow bookingWindow() {
        return ReservationBookingWindow.fromConfig(getOrCreate().getReservationBookingWindow());
    }

    public VenueSettingsResponse toResponse() {
        var s = getOrCreate();
        return new VenueSettingsResponse(
                s.isOnlineOrdersEnabled(),
                s.isReservationBookingEnabled(),
                ReservationBookingWindow.fromConfig(s.getReservationBookingWindow()),
                effectiveOutdoorCap(),
                effectiveIndoorCap(),
                s.getOutdoorSeatCapOverride(),
                s.getIndoorSeatCapOverride(),
                s.getServiceOpensAt(),
                s.getServiceClosesAt(),
                s.getRestaurantVisibilityMode(),
                computeGuestFacingOpen(s));
    }

    public VenuePublicStatusResponse publicStatus() {
        var s = getOrCreate();
        return new VenuePublicStatusResponse(
                s.isOnlineOrdersEnabled(),
                s.isReservationBookingEnabled(),
                ReservationBookingWindow.fromConfig(s.getReservationBookingWindow()),
                effectiveOutdoorCap(),
                effectiveIndoorCap(),
                s.getServiceOpensAt(),
                s.getServiceClosesAt(),
                s.getRestaurantVisibilityMode(),
                computeGuestFacingOpen(s));
    }

    public void assertOnlineOrdersEnabled() {
        if (!getOrCreate().isOnlineOrdersEnabled()) {
            throw new ResponseStatusException(FORBIDDEN, "Online orders are temporarily closed.");
        }
    }

    public void assertReservationBookingEnabled() {
        if (!getOrCreate().isReservationBookingEnabled()) {
            throw new ResponseStatusException(FORBIDDEN, "Table reservations are temporarily closed.");
        }
    }

    
    public OrderPlacementPolicyResponse orderPlacementPolicy() {
        var s = getOrCreate();
        return new OrderPlacementPolicyResponse(
                s.isOnlineOrdersEnabled(), computeGuestFacingOpen(s));
    }

    
    public ReservationPolicyResponse reservationPolicy() {
        var s = getOrCreate();
        String window = s.getReservationBookingWindow();
        if (window == null || window.isBlank()) {
            window = "WEEK";
        }
        return new ReservationPolicyResponse(
                s.isReservationBookingEnabled(),
                window.trim().toUpperCase(),
                effectiveOutdoorCap(),
                effectiveIndoorCap(),
                s.getServiceOpensAt().format(HM),
                s.getServiceClosesAt().format(HM));
    }

    public VenueSettingsResponse update(VenueSettingsUpdateRequest req) {
        ReservationBookingWindow.fromConfig(req.reservationBookingWindow());
        if (req.serviceOpensAt().compareTo(req.serviceClosesAt()) >= 0) {
            throw new ResponseStatusException(
                    BAD_REQUEST, "Service open time must be before closing time (same calendar day).");
        }
        if (req.outdoorSeatCapOverride() != null
                && (req.outdoorSeatCapOverride() < 1 || req.outdoorSeatCapOverride() > 99)) {
            throw new ResponseStatusException(BAD_REQUEST, "Outdoor seat override must be between 1 and 99.");
        }
        if (req.indoorSeatCapOverride() != null
                && (req.indoorSeatCapOverride() < 1 || req.indoorSeatCapOverride() > 99)) {
            throw new ResponseStatusException(BAD_REQUEST, "Indoor seat override must be between 1 and 99.");
        }

        Integer outdoor = req.outdoorSeatCapOverride();
        Integer indoor = req.indoorSeatCapOverride();
        
        if (outdoor != null && outdoor == VenueSettings.DEFAULT_OUTDOOR_CAP) {
            outdoor = null;
        }
        if (indoor != null && indoor == VenueSettings.DEFAULT_INDOOR_CAP) {
            indoor = null;
        }

        var s = getOrCreate();
        s.setOnlineOrdersEnabled(req.onlineOrdersEnabled());
        s.setReservationBookingEnabled(req.reservationBookingEnabled());
        s.setReservationBookingWindow(req.reservationBookingWindow().trim().toUpperCase());
        s.setOutdoorSeatCapOverride(outdoor);
        s.setIndoorSeatCapOverride(indoor);
        s.setServiceOpensAt(req.serviceOpensAt());
        s.setServiceClosesAt(req.serviceClosesAt());
        s.setRestaurantVisibilityMode(req.restaurantVisibilityMode());
        repository.save(s);
        return toResponse();
    }
}
