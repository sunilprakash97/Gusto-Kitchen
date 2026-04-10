package com.restaurant.web;

import com.restaurant.dto.ReservationPlacementStatusResponse;
import com.restaurant.dto.ReservationQueuedResponse;
import com.restaurant.dto.ReservationRequest;
import com.restaurant.dto.ReservationResponse;
import com.restaurant.dto.WaitlistStatusResponse;
import com.restaurant.service.ReservationPlacementService;
import com.restaurant.service.ReservationService;
import com.restaurant.service.VenueReservationPolicyClient;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

import java.util.List;

import static org.springframework.http.HttpStatus.ACCEPTED;

@Validated
@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;
    private final ReservationPlacementService reservationPlacementService;
    private final VenueReservationPolicyClient venueReservationPolicyClient;

    @GetMapping
    public List<ReservationResponse> listMine(@RequestParam @NotBlank String email) {
        return reservationService.listForGuestEmail(email);
    }

    
    @PostMapping
    @ResponseStatus(ACCEPTED)
    public ReservationQueuedResponse create(@Valid @RequestBody ReservationRequest request) {
        venueReservationPolicyClient.assertReservationBookingEnabled();
        return reservationPlacementService.enqueue(request);
    }

    @GetMapping("/placement/{placementId}")
    public ReservationPlacementStatusResponse placementStatus(@PathVariable @NotBlank String placementId) {
        return reservationPlacementService.status(placementId);
    }

    
    @GetMapping("/lookup")
    public ReservationResponse lookup(
            @RequestParam long id, @RequestParam @NotBlank String email) {
        return reservationService.getPersistedBookingForGuest(id, email);
    }

    @GetMapping("/waitlist/lookup")
    public WaitlistStatusResponse waitlistLookup(@RequestParam long id, @RequestParam @NotBlank String email) {
        return reservationService.getWaitlistForGuest(id, email);
    }
}
