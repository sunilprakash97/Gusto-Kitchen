package com.restaurant.service;

import com.restaurant.domain.Order;
import com.restaurant.dto.StaffCustomerSummaryResponse;
import com.restaurant.dto.StaffOrderSummaryResponse;
import com.restaurant.dto.OrderDetailResponse;
import com.restaurant.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;

import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;

@Service
@RequiredArgsConstructor
public class StaffService {

    private static final Set<String> ORDER_SORT_KEYS =
            Set.of("newest", "oldest", "amountHigh", "amountLow");
    private static final Set<String> CUSTOMER_SORT_KEYS =
            Set.of("email", "spentDesc", "spentAsc", "ordersDesc", "ordersAsc");

    private final StaffAuthService staffAuthService;
    private final OrderRepository orderRepository;
    private final IdentityDisplayNameClient identityDisplayNameClient;
    private final OrderService orderService;

    public List<StaffOrderSummaryResponse> listOrdersFiltered(
            String staffEmail,
            String status,
            String search,
            String fromIso,
            String toIso,
            String sort) {
        staffAuthService.assertStaffEmail(staffEmail);
        Instant from = parseInstant(fromIso);
        Instant to = parseInstant(toIso);
        String sortKey = sort == null || sort.isBlank() ? "newest" : sort.trim();
        if (!ORDER_SORT_KEYS.contains(sortKey)) {
            throw new ResponseStatusException(BAD_REQUEST, "Invalid sort (use newest, oldest, amountHigh, amountLow)");
        }

        Stream<Order> s = orderRepository.findAllByOrderByCreatedAtDesc().stream();
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            String st = status.trim();
            s = s.filter(o -> st.equalsIgnoreCase(o.getStatus()));
        }
        if (search != null && !search.isBlank()) {
            String needle = search.trim().toLowerCase(Locale.ROOT);
            s = s.filter(o -> matchesOrderSearch(o, needle));
        }
        if (from != null) {
            s = s.filter(o -> o.getCreatedAt() != null && !o.getCreatedAt().isBefore(from));
        }
        if (to != null) {
            s = s.filter(o -> o.getCreatedAt() != null && !o.getCreatedAt().isAfter(to));
        }
        return s.sorted(orderSortComparator(sortKey)).map(this::toOrderSummary).toList();
    }

    public List<StaffCustomerSummaryResponse> listCustomersFiltered(
            String staffEmail, String q, String sort) {
        staffAuthService.assertStaffEmail(staffEmail);
        String sortKey = sort == null || sort.isBlank() ? "email" : sort.trim();
        if (!CUSTOMER_SORT_KEYS.contains(sortKey)) {
            throw new ResponseStatusException(
                    BAD_REQUEST, "Invalid sort (use email, spentDesc, spentAsc, ordersDesc, ordersAsc)");
        }
        Stream<StaffCustomerSummaryResponse> s = buildCustomerSummaries().stream();
        if (q != null && !q.isBlank()) {
            String needle = q.trim().toLowerCase(Locale.ROOT);
            s = s.filter(
                    c -> c.email().toLowerCase(Locale.ROOT).contains(needle)
                            || c.displayName().toLowerCase(Locale.ROOT).contains(needle));
        }
        return s.sorted(customerSortComparator(sortKey)).toList();
    }

    private List<StaffCustomerSummaryResponse> buildCustomerSummaries() {
        List<Order> orders = orderRepository.findAllByOrderByCreatedAtDesc();
        Map<String, List<Order>> byEmail = orders.stream()
                .filter(o -> o.getCustomerEmail() != null)
                .collect(Collectors.groupingBy(o -> o.getCustomerEmail().toLowerCase(Locale.ROOT)));
        Map<String, String> names = identityDisplayNameClient.displayNamesByEmail(byEmail.keySet());

        List<StaffCustomerSummaryResponse> out = new ArrayList<>();
        for (var e : byEmail.entrySet()) {
            String email = e.getKey();
            List<Order> list = e.getValue();
            long count = list.size();
            long spent = list.stream()
                    .filter(o -> !"PENDING_PAYMENT".equals(o.getStatus()))
                    .mapToLong(Order::getAmountCents)
                    .sum();
            String display = nz(names.get(email));
            if (display.isBlank()) {
                display = list.stream()
                        .map(Order::getCustomerName)
                        .filter(n -> n != null && !n.isBlank())
                        .findFirst()
                        .orElse("");
            }
            out.add(new StaffCustomerSummaryResponse(email, display, count, spent));
        }
        return out;
    }

    private static Instant parseInstant(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return Instant.parse(raw.trim());
        } catch (DateTimeParseException e) {
            throw new ResponseStatusException(
                    BAD_REQUEST, "Invalid 'from' / 'to': use a UTC ISO-8601 instant (e.g. 2026-04-01T00:00:00Z)");
        }
    }

    private static boolean matchesOrderSearch(Order o, String needle) {
        if (o.getId() != null && o.getId().toLowerCase(Locale.ROOT).contains(needle)) {
            return true;
        }
        if (o.getCustomerEmail() != null
                && o.getCustomerEmail().toLowerCase(Locale.ROOT).contains(needle)) {
            return true;
        }
        return o.getCustomerName() != null
                && o.getCustomerName().toLowerCase(Locale.ROOT).contains(needle);
    }

    private static Comparator<Order> orderSortComparator(String sort) {
        Comparator<Order> byCreated =
                Comparator.comparing(Order::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder()));
        return switch (sort) {
            case "oldest" -> byCreated;
            case "amountHigh" -> Comparator.comparingLong(Order::getAmountCents).reversed();
            case "amountLow" -> Comparator.comparingLong(Order::getAmountCents);
            default -> byCreated.reversed();
        };
    }

    private static Comparator<StaffCustomerSummaryResponse> customerSortComparator(String sort) {
        return switch (sort) {
            case "spentDesc" -> Comparator.comparingLong(StaffCustomerSummaryResponse::totalSpentCents)
                    .reversed();
            case "spentAsc" -> Comparator.comparingLong(StaffCustomerSummaryResponse::totalSpentCents);
            case "ordersDesc" -> Comparator.comparingLong(StaffCustomerSummaryResponse::orderCount)
                    .reversed();
            case "ordersAsc" -> Comparator.comparingLong(StaffCustomerSummaryResponse::orderCount);
            default -> Comparator.comparing(StaffCustomerSummaryResponse::email);
        };
    }

    private StaffOrderSummaryResponse toOrderSummary(Order o) {
        return new StaffOrderSummaryResponse(
                o.getId(),
                o.getCustomerEmail(),
                nz(o.getCustomerName()),
                o.getStatus(),
                o.getAmountCents(),
                o.getCreatedAt());
    }

    public OrderDetailResponse orderDetail(String staffEmail, String orderId) {
        staffAuthService.assertStaffEmail(staffEmail);
        var order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Order not found"));
        return orderService.toDetail(order);
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }
}
