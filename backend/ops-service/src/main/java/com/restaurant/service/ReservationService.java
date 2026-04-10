package com.restaurant.service;

import com.restaurant.domain.ReservationBooking;
import com.restaurant.domain.ReservationWaitlist;
import com.restaurant.dto.ReservationBookingWindow;
import com.restaurant.dto.ReservationRequest;
import com.restaurant.dto.ReservationResponse;
import com.restaurant.dto.ReservationStatsResponse;
import com.restaurant.dto.ReservationWorkflowResult;
import com.restaurant.dto.WaitlistStatusResponse;
import com.restaurant.dto.SeatingPreference;
import com.restaurant.dto.SeatingZone;
import com.restaurant.kafka.reservation.ReservationKafkaCommandProducers;
import com.restaurant.repository.ReservationBookingRepository;
import com.restaurant.repository.ReservationWaitlistRepository;
import com.restaurant.reservation.ReservationSlotUtc;
import jakarta.annotation.PostConstruct;
import org.springframework.context.annotation.Lazy;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.FormatStyle;
import java.util.ArrayList;
import java.util.Locale;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;

@Service
public class ReservationService {

    public static final int GRACE_MINUTES = 15;

    private static final List<Integer> ALLOWED_DURATIONS = List.of(30, 60, 90);
    private static final DateTimeFormatter USER_TIME =
            DateTimeFormatter.ofLocalizedTime(FormatStyle.SHORT).withLocale(Locale.US);

    public record WaitlistDrainResult(String placementId, long reservationId, String utcSlotKey) {}

    private final AtomicLong nextId = new AtomicLong(1);
    private final AtomicLong nextWaitlistId = new AtomicLong(1);
    private final ReservationBookingRepository bookingRepository;
    private final ReservationWaitlistRepository waitlistRepository;
    private final VenueReservationPolicyClient venueReservationPolicyClient;
    private final ReservationPlacementService reservationPlacementService;
    private final ReservationKafkaCommandProducers reservationKafkaCommandProducers;

    public ReservationService(
            ReservationBookingRepository bookingRepository,
            ReservationWaitlistRepository waitlistRepository,
            VenueReservationPolicyClient venueReservationPolicyClient,
            @Lazy ReservationPlacementService reservationPlacementService,
            ReservationKafkaCommandProducers reservationKafkaCommandProducers) {
        this.bookingRepository = bookingRepository;
        this.waitlistRepository = waitlistRepository;
        this.venueReservationPolicyClient = venueReservationPolicyClient;
        this.reservationPlacementService = reservationPlacementService;
        this.reservationKafkaCommandProducers = reservationKafkaCommandProducers;
    }

    private int outdoorCap() {
        return venueReservationPolicyClient.effectiveOutdoorCap();
    }

    private int indoorCap() {
        return venueReservationPolicyClient.effectiveIndoorCap();
    }

    
    public static String toLocalSlotKey(LocalDateTime start) {
        return String.format(
                TO_LOCAL_SLOT_ARGS,
                start.getYear(),
                start.getMonthValue(),
                start.getDayOfMonth(),
                start.getHour(),
                start.getMinute(),
                start.getSecond());
    }

    private static final String TO_LOCAL_SLOT_ARGS = "%04d-%02d-%02dT%02d:%02d:%02d";

    private String effectiveUtcSlotKey(ReservationWaitlist w) {
        if (w.getUtcSlotKey() != null && !w.getUtcSlotKey().isBlank()) {
            return w.getUtcSlotKey();
        }
        return ReservationSlotUtc.localStartToUtcSlotKey(
                w.getReservationTime(), ReservationSlotUtc.venueZone());
    }

    private long countPendingForUtcSlot(String utcSlotKey) {
        long indexed = waitlistRepository.countByUtcSlotKeyAndStatus(utcSlotKey, "PENDING");
        long legacy =
                waitlistRepository.findByStatusAndUtcSlotKeyIsNullOrderByCreatedAtAsc("PENDING").stream()
                        .filter(w -> utcSlotKey.equals(effectiveUtcSlotKey(w)))
                        .count();
        return indexed + legacy;
    }

    private Optional<ReservationWaitlist> findPendingDup(String email, String utcSlotKey) {
        Optional<ReservationWaitlist> hit =
                waitlistRepository.findFirstByEmailAndUtcSlotKeyAndStatus(email, utcSlotKey, "PENDING");
        if (hit.isPresent()) {
            return hit;
        }
        return waitlistRepository.findByStatusAndUtcSlotKeyIsNullOrderByCreatedAtAsc("PENDING").stream()
                .filter(w -> email.equalsIgnoreCase(w.getEmail()) && utcSlotKey.equals(effectiveUtcSlotKey(w)))
                .findFirst();
    }

    @PostConstruct
    public void restoreIdSequences() {
        long maxBooking =
                bookingRepository.findFirstByOrderByIdDesc().map(ReservationBooking::getId).orElse(0L);
        nextId.set(maxBooking + 1);
        long maxW =
                waitlistRepository.findFirstByOrderByIdDesc().map(ReservationWaitlist::getId).orElse(0L);
        nextWaitlistId.set(maxW + 1);
    }

    @Scheduled(fixedRate = 60_000)
    public void publishPeriodicWaitlistDrain() {
        if (!venueReservationPolicyClient.isReservationBookingEnabled()) {
            return;
        }
        LinkedHashSet<String> slots = new LinkedHashSet<>();
        for (String k : waitlistRepository.findDistinctUtcSlotKeysPending("PENDING")) {
            if (k != null && !k.isBlank()) {
                slots.add(k);
            }
        }
        for (ReservationWaitlist w :
                waitlistRepository.findByStatusAndUtcSlotKeyIsNullOrderByCreatedAtAsc("PENDING")) {
            slots.add(effectiveUtcSlotKey(w));
        }
        for (String utcSlotKey : slots) {
            reservationKafkaCommandProducers.publishWaitlistDrain(utcSlotKey);
        }
    }

    
    public ReservationWorkflowResult processKafkaBooking(
            ReservationRequest request, String placementId, String utcSlotKeyFromEnvelope) {
        if (placementId == null || placementId.isBlank()) {
            return new ReservationWorkflowResult.Rejected("Invalid booking ticket.");
        }
        Optional<ReservationBooking> dedupe = bookingRepository.findByPlacementId(placementId);
        if (dedupe.isPresent()) {
            return new ReservationWorkflowResult.Confirmed(documentToResponse(dedupe.get()));
        }

        if (request.guestName() == null || request.guestName().isBlank()) {
            return new ReservationWorkflowResult.Rejected("Guest name is required.");
        }
        if (request.email() == null || request.email().isBlank()) {
            return new ReservationWorkflowResult.Rejected("Email is required.");
        }

        if (utcSlotKeyFromEnvelope == null
                || utcSlotKeyFromEnvelope.isBlank()) {
            return new ReservationWorkflowResult.Rejected("Missing UTC slot key.");
        }
        String expectedUtc =
                ReservationSlotUtc.localStartToUtcSlotKey(
                        request.reservationTime(), ReservationSlotUtc.venueZone());
        if (!utcSlotKeyFromEnvelope.equals(expectedUtc)) {
            return new ReservationWorkflowResult.Rejected("Reservation slot key does not match arrival time.");
        }

        LocalDateTime start = request.reservationTime();
        String localSlotKey = toLocalSlotKey(start);

        drainWaitlistForUtcSlot(utcSlotKeyFromEnvelope);

        if (!venueReservationPolicyClient.isReservationBookingEnabled()) {
            return new ReservationWorkflowResult.Rejected("Table reservations are temporarily closed.");
        }

        Optional<String> reject = validateBookingRules(request);
        if (reject.isPresent()) {
            return new ReservationWorkflowResult.Rejected(reject.get());
        }

        SeatingPreference pref =
                request.seatingPreference() != null ? request.seatingPreference() : SeatingPreference.ANY;
        LocalDateTime seatReleasedAt = start.plusMinutes(request.durationMinutes() + GRACE_MINUTES);
        int partySize = request.partySize();

        Optional<SeatingZone> zone = tryAssignZone(pref, partySize, start, seatReleasedAt);
        if (zone.isPresent()) {
            try {
                return new ReservationWorkflowResult.Confirmed(commitBooking(request, zone.get(), placementId));
            } catch (DataIntegrityViolationException e) {
                var again = bookingRepository.findByPlacementId(placementId);
                if (again.isPresent()) {
                    return new ReservationWorkflowResult.Confirmed(documentToResponse(again.get()));
                }
                throw e;
            }
        }

        String email = request.email().trim().toLowerCase();
        var dup = findPendingDup(email, utcSlotKeyFromEnvelope);
        if (dup.isPresent()) {
            var w = dup.get();
            return new ReservationWorkflowResult.Waitlisted(
                    w.getId(),
                    w.getQueuePositionAtEntry(),
                    "You're already on the waitlist for this time slot.");
        }

        int position = (int) countPendingForUtcSlot(utcSlotKeyFromEnvelope) + 1;
        long wid = nextWaitlistId.getAndIncrement();
        var doc = new ReservationWaitlist();
        doc.setId(wid);
        doc.setPlacementId(placementId);
        doc.setGuestName(request.guestName());
        doc.setEmail(email);
        doc.setPartySize(partySize);
        doc.setReservationTime(start);
        doc.setDurationMinutes(request.durationMinutes());
        doc.setSeatingPreference(pref);
        doc.setSlotKey(localSlotKey);
        doc.setUtcSlotKey(utcSlotKeyFromEnvelope);
        waitlistRepository.save(doc);

        return new ReservationWorkflowResult.Waitlisted(
                wid,
                position,
                "This seating window is full. You're #"
                        + position
                        + " on the waitlist — we'll confirm you automatically if capacity opens.");
    }

    public List<WaitlistDrainResult> drainWaitlistForUtcSlot(String utcSlotKey) {
        List<WaitlistDrainResult> results = new ArrayList<>();
        if (utcSlotKey == null
                || utcSlotKey.isBlank()
                || !venueReservationPolicyClient.isReservationBookingEnabled()) {
            return results;
        }
        LocalDateTime now = LocalDateTime.now();
        List<ReservationWaitlist> rows = new ArrayList<>(
                waitlistRepository.findByUtcSlotKeyAndStatusOrderByCreatedAtAsc(utcSlotKey, "PENDING"));
        for (ReservationWaitlist w :
                waitlistRepository.findByStatusAndUtcSlotKeyIsNullOrderByCreatedAtAsc("PENDING")) {
            if (!utcSlotKey.equals(effectiveUtcSlotKey(w))) {
                continue;
            }
            rows.add(w);
        }
        rows.sort(Comparator.comparing(ReservationWaitlist::getCreatedAt));
        for (ReservationWaitlist w : rows) {
            if (w.getUtcSlotKey() == null || w.getUtcSlotKey().isBlank()) {
                w.setUtcSlotKey(utcSlotKey);
                waitlistRepository.save(w);
            }
            LocalDateTime slotEnd = w.getReservationTime().plusMinutes(w.getDurationMinutes() + GRACE_MINUTES);
            if (now.isAfter(slotEnd)) {
                w.setStatus("EXPIRED");
                waitlistRepository.save(w);
                continue;
            }
            ReservationRequest req = new ReservationRequest(
                    w.getGuestName(),
                    w.getEmail(),
                    w.getPartySize(),
                    w.getReservationTime(),
                    w.getDurationMinutes(),
                    w.getSeatingPreference());
            Optional<String> bad = validateBookingRules(req);
            if (bad.isPresent()) {
                continue;
            }
            SeatingPreference pref =
                    w.getSeatingPreference() != null ? w.getSeatingPreference() : SeatingPreference.ANY;
            LocalDateTime seatReleasedAt = w.getReservationTime().plusMinutes(w.getDurationMinutes() + GRACE_MINUTES);
            Optional<SeatingZone> zone =
                    tryAssignZone(pref, w.getPartySize(), w.getReservationTime(), seatReleasedAt);
            if (zone.isEmpty()) {
                continue;
            }
            String pid = w.getPlacementId() != null ? w.getPlacementId() : "";
            try {
                ReservationResponse res = commitBooking(req, zone.get(), pid);
                w.setStatus("FULFILLED");
                w.setFulfilledReservationId(res.id());
                waitlistRepository.save(w);
                if (pid != null && !pid.isBlank()) {
                    results.add(new WaitlistDrainResult(pid, res.id(), utcSlotKey));
                }
            } catch (DataIntegrityViolationException e) {
                var existing = !pid.isBlank() ? bookingRepository.findByPlacementId(pid) : Optional.<ReservationBooking>empty();
                if (existing.isPresent()) {
                    w.setStatus("FULFILLED");
                    w.setFulfilledReservationId(existing.get().getId());
                    waitlistRepository.save(w);
                    results.add(new WaitlistDrainResult(pid, existing.get().getId(), utcSlotKey));
                }
            }
        }
        return results;
    }

    private Optional<String> validateBookingRules(ReservationRequest request) {
        if (!ALLOWED_DURATIONS.contains(request.durationMinutes())) {
            return Optional.of("Stay length must be 30, 60, or 90 minutes.");
        }
        LocalDateTime start = request.reservationTime();
        try {
            validateQuarterHourSlot(start);
            validateBookingCalendarWindow(start);
            validateServiceWindow(start, request.durationMinutes());
        } catch (ResponseStatusException e) {
            return Optional.of(
                    Optional.ofNullable(e.getReason()).orElse("Invalid reservation request."));
        }
        SeatingPreference pref =
                request.seatingPreference() != null ? request.seatingPreference() : SeatingPreference.ANY;
        int partySize = request.partySize();
        int oCap = outdoorCap();
        int iCap = indoorCap();
        if (partySize > oCap && pref == SeatingPreference.OUTDOOR) {
            return Optional.of("Outdoor seating fits parties up to " + oCap + ".");
        }
        if (partySize > iCap && pref == SeatingPreference.INDOOR) {
            return Optional.of("Indoor seating fits parties up to " + iCap + ".");
        }
        return Optional.empty();
    }

    private void validateQuarterHourSlot(LocalDateTime start) {
        if (start.getSecond() != 0 || start.getNano() != 0) {
            throw new ResponseStatusException(BAD_REQUEST, "Reservation time must be on a 15-minute mark.");
        }
        if (start.getMinute() % 15 != 0) {
            throw new ResponseStatusException(
                    BAD_REQUEST,
                    "Reservation times must use 15-minute steps only (e.g. 8:00, 8:15, 8:30, 8:45).");
        }
    }

    private void validateBookingCalendarWindow(LocalDateTime start) {
        LocalDate today = LocalDate.now();
        LocalDate day = start.toLocalDate();
        if (day.isBefore(today)) {
            throw new ResponseStatusException(BAD_REQUEST, "Reservation date cannot be in the past.");
        }
        ReservationBookingWindow window = venueReservationPolicyClient.bookingWindow();
        LocalDate maxInclusive =
                switch (window) {
                    case DAY -> today;
                    case WEEK -> today.plusDays(6);
                    case MONTH -> today.plusDays(29);
                };
        if (day.isAfter(maxInclusive)) {
            throw new ResponseStatusException(
                    BAD_REQUEST,
                    "That date is outside the open booking window (" + window + ").");
        }
    }

    private void validateServiceWindow(LocalDateTime start, int durationMinutes) {
        LocalDate day = start.toLocalDate();
        LocalTime t = start.toLocalTime();
        LocalTime open = venueReservationPolicyClient.serviceOpensAt();
        LocalTime lastMealEnd = venueReservationPolicyClient.serviceClosesAt();
        if (t.isBefore(open)) {
            throw new ResponseStatusException(
                    BAD_REQUEST, "Reservations start at " + open.format(USER_TIME) + ".");
        }
        LocalDateTime mealEnd = start.plusMinutes(durationMinutes);
        if (!mealEnd.toLocalDate().equals(day) || mealEnd.toLocalTime().isAfter(lastMealEnd)) {
            throw new ResponseStatusException(
                    BAD_REQUEST,
                    "Meal would run past "
                            + lastMealEnd.format(USER_TIME)
                            + ". Pick an earlier time or shorter stay.");
        }
    }

    private Optional<SeatingZone> tryAssignZone(
            SeatingPreference pref, int partySize, LocalDateTime start, LocalDateTime seatReleasedAt) {
        int oCap = outdoorCap();
        int iCap = indoorCap();
        if (partySize > oCap && pref == SeatingPreference.OUTDOOR) {
            return Optional.empty();
        }
        if (partySize > iCap && pref == SeatingPreference.INDOOR) {
            return Optional.empty();
        }
        if (pref == SeatingPreference.OUTDOOR) {
            return canPlace(SeatingZone.OUTDOOR, partySize, start, seatReleasedAt)
                    ? Optional.of(SeatingZone.OUTDOOR)
                    : Optional.empty();
        }
        if (pref == SeatingPreference.INDOOR) {
            return canPlace(SeatingZone.INDOOR, partySize, start, seatReleasedAt)
                    ? Optional.of(SeatingZone.INDOOR)
                    : Optional.empty();
        }
        if (partySize <= oCap && canPlace(SeatingZone.OUTDOOR, partySize, start, seatReleasedAt)) {
            return Optional.of(SeatingZone.OUTDOOR);
        }
        if (partySize <= iCap && canPlace(SeatingZone.INDOOR, partySize, start, seatReleasedAt)) {
            return Optional.of(SeatingZone.INDOOR);
        }
        return Optional.empty();
    }

    private ReservationResponse commitBooking(ReservationRequest request, SeatingZone zone, String placementId) {
        LocalDateTime start = request.reservationTime();
        LocalDateTime seatReleasedAt = start.plusMinutes(request.durationMinutes() + GRACE_MINUTES);
        if (!canPlace(zone, request.partySize(), start, seatReleasedAt)) {
            throw new IllegalStateException("Capacity changed — could not confirm.");
        }
        long id = nextId.getAndIncrement();
        LocalDateTime mealEnd = start.plusMinutes(request.durationMinutes());
        persistBooking(id, request, zone, mealEnd, seatReleasedAt, placementId);
        int cap = zone == SeatingZone.OUTDOOR ? outdoorCap() : indoorCap();
        if (zoneUsed(zone, start, seatReleasedAt) > cap) {
            bookingRepository.deleteById(id);
            throw new IllegalStateException("Capacity changed — could not confirm.");
        }
        return new ReservationResponse(
                id,
                request.guestName(),
                request.email(),
                request.partySize(),
                start,
                request.durationMinutes(),
                zone,
                mealEnd,
                seatReleasedAt);
    }

    private void persistBooking(
            long id,
            ReservationRequest request,
            SeatingZone zone,
            LocalDateTime mealEnd,
            LocalDateTime seatReleasedAt,
            String placementId) {
        var doc = new ReservationBooking();
        doc.setId(id);
        doc.setGuestName(request.guestName());
        doc.setEmail(request.email().trim().toLowerCase());
        doc.setPartySize(request.partySize());
        doc.setSeatingZone(zone);
        doc.setReservationTime(request.reservationTime());
        doc.setDurationMinutes(request.durationMinutes());
        doc.setMealEndTime(mealEnd);
        doc.setSeatReleasedAt(seatReleasedAt);
        doc.setPlacementId(placementId != null && !placementId.isBlank() ? placementId : null);
        bookingRepository.save(doc);
    }

    public List<ReservationResponse> listForGuestEmail(String email) {
        String key = email.trim().toLowerCase();
        return bookingRepository.findByEmailIgnoreCaseOrderByReservationTimeDesc(key).stream()
                .map(this::documentToResponse)
                .collect(Collectors.toList());
    }

    public ReservationResponse getPersistedBookingForGuest(long id, String email) {
        String key = email.trim().toLowerCase();
        var doc = bookingRepository
                .findById(id)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Reservation not found."));
        if (!key.equals(doc.getEmail())) {
            throw new ResponseStatusException(NOT_FOUND, "Reservation not found.");
        }
        return documentToResponse(doc);
    }

    public WaitlistStatusResponse getWaitlistForGuest(long id, String email) {
        String key = email.trim().toLowerCase();
        var w = waitlistRepository
                .findById(id)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Waitlist entry not found."));
        if (!key.equals(w.getEmail())) {
            throw new ResponseStatusException(NOT_FOUND, "Waitlist entry not found.");
        }
        return new WaitlistStatusResponse(
                w.getId(), w.getStatus(), w.getQueuePositionAtEntry(), w.getSlotKey(), w.getFulfilledReservationId());
    }

    public List<ReservationResponse> listAllPersistedBookings() {
        return bookingRepository.findAllByOrderByReservationTimeDesc().stream()
                .map(this::documentToResponse)
                .collect(Collectors.toList());
    }

    public ReservationStatsResponse stats() {
        LocalDateTime now = LocalDateTime.now();
        int oCap = outdoorCap();
        int iCap = indoorCap();
        List<ReservationBooking> liveNow =
                bookingRepository.findByReservationTimeLessThanEqualAndSeatReleasedAtGreaterThan(now, now);
        int outdoorUsed = liveNow.stream()
                .filter(d -> d.getSeatingZone() == SeatingZone.OUTDOOR)
                .mapToInt(ReservationBooking::getPartySize)
                .sum();
        int indoorUsed = liveNow.stream()
                .filter(d -> d.getSeatingZone() == SeatingZone.INDOOR)
                .mapToInt(ReservationBooking::getPartySize)
                .sum();
        int activeBookings = (int) liveNow.size();
        long dbTotal = bookingRepository.count();
        return new ReservationStatsResponse(
                oCap,
                iCap,
                oCap + iCap,
                outdoorUsed,
                indoorUsed,
                Math.max(0, oCap - outdoorUsed),
                Math.max(0, iCap - indoorUsed),
                activeBookings,
                0,
                0,
                dbTotal,
                venueReservationPolicyClient.serviceOpensAt(),
                venueReservationPolicyClient.serviceClosesAt(),
                GRACE_MINUTES,
                "Seat counts reflect overlapping guest reservations in the database; "
                        + "waitlist promotion is Kafka-driven (UTC slot keys).");
    }

    private ReservationResponse documentToResponse(ReservationBooking d) {
        return new ReservationResponse(
                d.getId(),
                d.getGuestName(),
                d.getEmail(),
                d.getPartySize(),
                d.getReservationTime(),
                d.getDurationMinutes(),
                d.getSeatingZone(),
                d.getMealEndTime(),
                d.getSeatReleasedAt());
    }

    private boolean canPlace(SeatingZone zone, int seats, LocalDateTime start, LocalDateTime end) {
        if (seats <= 0) {
            return true;
        }
        int cap = zone == SeatingZone.OUTDOOR ? outdoorCap() : indoorCap();
        return zoneUsed(zone, start, end) + seats <= cap;
    }

    private int zoneUsed(SeatingZone zone, LocalDateTime start, LocalDateTime end) {
        return bookingRepository
                .findBySeatingZoneAndReservationTimeBeforeAndSeatReleasedAtAfter(zone, end, start)
                .stream()
                .mapToInt(ReservationBooking::getPartySize)
                .sum();
    }
}
