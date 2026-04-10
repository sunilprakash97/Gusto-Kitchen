package com.restaurant.service;

import com.restaurant.domain.Order;
import com.restaurant.domain.OrderLineEmbeddable;
import com.restaurant.domain.OrderStatusEvent;
import com.restaurant.dto.ConfirmPaymentRequest;
import com.restaurant.dto.CreateOrderRequest;
import com.restaurant.dto.CreateOrderResponse;
import com.restaurant.dto.OrderDetailResponse;
import com.restaurant.dto.OrderLineRequest;
import com.restaurant.dto.OrderPaidMessage;
import com.restaurant.dto.OrderStatusEventResponse;
import com.restaurant.dto.OrderSummaryResponse;
import com.restaurant.dto.PendingStepResponse;
import com.restaurant.repository.OrderRepository;
import com.restaurant.repository.OrderStatusEventRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import com.stripe.model.StripeObject;
import com.stripe.net.Webhook;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;

@Service
@Slf4j
@RequiredArgsConstructor
public class OrderService {

    private static final List<String> STEP_CODES = List.of(
            "PAID", "KITCHEN_ACK", "PREPARING", "READY", "COMPLETE");
    private static final List<String> STEP_LABELS = List.of(
            "Payment received", "Kitchen has your order", "Preparing your meal",
            "Ready for pickup", "Order complete");

    private final OrderRepository orderRepository;
    private final OrderStatusEventRepository eventRepository;
    private final OrderEventProducer orderEventProducer;
    private final OrderWorkflowTaskService orderWorkflowTaskService;
    private final ObjectMapper objectMapper;

    @Value("${restaurant.order.checkout-timeout-minutes:60}")
    private int checkoutTimeoutMinutes;

    @Value("${stripe.webhook-secret:}")
    private String stripeWebhookSecret;

    public CreateOrderResponse create(CreateOrderRequest req) {
        List<OrderLineRequest> merged = OrderLineMerge.mergeLineItems(req.lineItems());
        long sum = lineItemsTotalCents(merged);
        if (sum != req.amountCents()) {
            throw new ResponseStatusException(BAD_REQUEST, "Cart total does not match line items");
        }
        var order = new Order();
        order.setId(UUID.randomUUID().toString());
        order.setCustomerEmail(req.customerEmail().trim().toLowerCase());
        order.setCustomerName(req.customerName().trim());
        order.setAmountCents(req.amountCents());
        order.setAddressLine1(req.addressLine1().trim());
        order.setCity(req.city().trim());
        order.setRegion(req.region().trim());
        order.setPostalCode(req.postalCode().trim());
        order.setCountry(req.country().trim());
        order.setStatus("PENDING_PAYMENT");
        order.setLineItems(merged.stream()
                .map(li -> new OrderLineEmbeddable(
                        li.menuItemId(), li.name(), li.quantity(), li.unitPrice()))
                .toList());
        order.setCreatedAt(Instant.now());
        order.setUpdatedAt(Instant.now());
        orderRepository.save(order);
        return new CreateOrderResponse(order.getId(), order.getStatus());
    }

    
    public int expireStalePendingCheckouts() {
        if (checkoutTimeoutMinutes <= 0) {
            return 0;
        }
        Instant cutoff = Instant.now().minus(Duration.ofMinutes(checkoutTimeoutMinutes));
        List<Order> candidates = orderRepository.findByStatusAndCreatedAtBefore("PENDING_PAYMENT", cutoff);
        int n = 0;
        for (Order o : candidates) {
            if (tryAtomicExpireCheckout(o.getId(), cutoff)) {
                n++;
            }
        }
        return n;
    }

    private boolean tryAtomicExpireCheckout(String orderId, Instant cutoff) {
        Instant now = Instant.now();
        int updated = orderRepository.expireStaleCheckout(orderId, cutoff, now);
        if (updated == 0) {
            return false;
        }
        log.info("Checkout expired orderId={} (unpaid timeout {} minutes)", orderId, checkoutTimeoutMinutes);
        return true;
    }

    private static long lineItemsTotalCents(List<OrderLineRequest> items) {
        try {
            long total = 0;
            for (OrderLineRequest li : items) {
                long unitCents = BigDecimal.valueOf(li.unitPrice())
                        .multiply(BigDecimal.valueOf(100))
                        .setScale(0, RoundingMode.HALF_UP)
                        .longValueExact();
                total = Math.addExact(total, Math.multiplyExact(unitCents, li.quantity()));
            }
            return total;
        } catch (ArithmeticException e) {
            throw new ResponseStatusException(BAD_REQUEST, "Order amount calculation overflow");
        }
    }

    public void assertOrderReadyForPayment(String orderId, long amountCents) {
        var order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Order not found"));
        if (!"PENDING_PAYMENT".equals(order.getStatus())) {
            if ("EXPIRED".equals(order.getStatus())) {
                throw new ResponseStatusException(BAD_REQUEST, "Checkout expired — start a new order");
            }
            throw new ResponseStatusException(BAD_REQUEST, "Order is not awaiting payment");
        }
        if (order.getAmountCents() != amountCents) {
            throw new ResponseStatusException(BAD_REQUEST, "Amount does not match order");
        }
    }

    public void confirmPayment(ConfirmPaymentRequest req) throws StripeException {
        log.info("confirmPayment start orderId={} email={}", req.orderId(), req.customerEmail());
        var order = orderRepository.findById(req.orderId())
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Order not found"));
        if (!order.getCustomerEmail().equalsIgnoreCase(req.customerEmail().trim())) {
            throw new ResponseStatusException(BAD_REQUEST, "Email does not match order");
        }
        if (!"PENDING_PAYMENT".equals(order.getStatus())) {
            if ("EXPIRED".equals(order.getStatus())) {
                throw new ResponseStatusException(
                        BAD_REQUEST, "Checkout expired before payment — place a new order");
            }
            log.info(
                    "confirmPayment skip: order {} already status={} (idempotent — no duplicate workflow)",
                    req.orderId(), order.getStatus());
            return;
        }
        PaymentIntent pi = PaymentIntent.retrieve(req.paymentIntentId());
        validatePaymentIntentForOrder(req.orderId(), pi);
        finalizePaidOrderIfPending(req.orderId(), pi.getId());
    }

    
    public void handleStripeWebhook(String rawBody, String stripeSignature) throws StripeException {
        if (stripeWebhookSecret == null || stripeWebhookSecret.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Stripe webhook not configured (set STRIPE_WEBHOOK_SECRET)");
        }
        if (stripeSignature == null || stripeSignature.isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Missing Stripe-Signature header");
        }
        Event event = Webhook.constructEvent(rawBody, stripeSignature, stripeWebhookSecret.trim());
        if (!"payment_intent.succeeded".equals(event.getType())) {
            log.debug("Ignoring Stripe webhook type {}", event.getType());
            return;
        }
        PaymentIntent pi = extractPaymentIntentFromWebhookPayload(rawBody, event);
        if (pi == null) {
            log.warn("Could not resolve PaymentIntent from payment_intent.succeeded webhook");
            return;
        }
        String orderId = pi.getMetadata() != null ? pi.getMetadata().get("orderId") : null;
        if (orderId == null || orderId.isBlank()) {
            log.warn("PaymentIntent {} has no orderId metadata — skipping", pi.getId());
            return;
        }
        if (!orderRepository.existsById(orderId)) {
            log.warn("Webhook references unknown orderId={}", orderId);
            return;
        }
        validatePaymentIntentForOrder(orderId, pi);
        finalizePaidOrderIfPending(orderId, pi.getId());
    }

    private PaymentIntent extractPaymentIntentFromWebhookPayload(String rawBody, Event event)
            throws StripeException {
        try {
            Optional<StripeObject> opt = event.getDataObjectDeserializer().getObject();
            if (opt.isPresent() && opt.get() instanceof PaymentIntent p) {
                return p;
            }
        } catch (RuntimeException e) {
            log.debug("Embedded PI deserialization failed: {}", e.getMessage());
        }
        try {
            JsonNode root = objectMapper.readTree(rawBody);
            String piId = root.path("data").path("object").path("id").asText("");
            if (!piId.isBlank()) {
                return PaymentIntent.retrieve(piId);
            }
        } catch (Exception e) {
            log.warn("Failed to parse webhook payload for PI id: {}", e.getMessage());
        }
        return null;
    }

    private void validatePaymentIntentForOrder(String orderId, PaymentIntent pi) {
        if (!"succeeded".equals(pi.getStatus())) {
            throw new ResponseStatusException(BAD_REQUEST, "Payment not completed");
        }
        String metaOrder = pi.getMetadata() != null ? pi.getMetadata().get("orderId") : null;
        if (!Objects.equals(metaOrder, orderId)) {
            throw new ResponseStatusException(BAD_REQUEST, "Payment intent does not match order");
        }
        var order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Order not found"));
        long paidAmount = pi.getAmount() == null ? 0L : pi.getAmount();
        if (paidAmount != order.getAmountCents()) {
            throw new ResponseStatusException(BAD_REQUEST, "Payment amount mismatch");
        }
    }

    private void finalizePaidOrderIfPending(String orderId, String paymentIntentId) {
        var order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Order not found"));
        if ("PAID".equals(order.getStatus())) {
            if (paymentIntentId != null && paymentIntentId.equals(order.getStripePaymentIntentId())) {
                log.debug("Order {} already PAID with same intent (idempotent)", orderId);
                return;
            }
            throw new ResponseStatusException(BAD_REQUEST, "Order already paid with a different payment");
        }
        if (!"PENDING_PAYMENT".equals(order.getStatus())) {
            if ("EXPIRED".equals(order.getStatus())) {
                throw new ResponseStatusException(
                        BAD_REQUEST, "Checkout expired — payment cannot be applied to this order");
            }
            log.info(
                    "finalizePaid skip: order {} status {} (idempotent — no duplicate workflow)",
                    orderId,
                    order.getStatus());
            return;
        }
        order.setStatus("PAID");
        order.setStripePaymentIntentId(paymentIntentId);
        order.setUpdatedAt(Instant.now());
        orderRepository.save(order);
        saveEvent(order.getId(), "PAID", "Payment confirmed", "Stripe payment succeeded.");
        var msg = new OrderPaidMessage(
                order.getId(), order.getCustomerEmail(), order.getCustomerName(), order.getAmountCents());
        log.info("Order {} marked PAID — publishing order-paid event for {}", order.getId(), msg.customerEmail());
        try {
            orderEventProducer.publishPaid(msg);
        } catch (Exception e) {
            log.warn(
                    "Order {} saved as PAID but Kafka publish failed — enqueueing kitchen workflow via DB scheduler: {}",
                    order.getId(), e.getMessage());
            orderWorkflowTaskService.enqueueFirstStepAfterPaid(order.getId(), Instant.now());
        }
    }

    public boolean tryAdvanceWorkflowStep(String orderId, String stepCode) {
        var order = orderRepository
                .findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Order not found"));
        String expectedPrior = switch (stepCode) {
            case "KITCHEN_ACK" -> "PAID";
            case "PREPARING" -> "KITCHEN_ACK";
            case "READY" -> "PREPARING";
            case "COMPLETE" -> "READY";
            default -> null;
        };
        if (expectedPrior == null) {
            log.warn("Unknown workflow step {}", stepCode);
            return false;
        }
        String current = order.getStatus();
        if (expectedPrior.equals(current)) {
            applyWorkflowStepContent(orderId, stepCode);
            return true;
        }
        if (milestoneRank(current) >= milestoneRank(stepCode)) {
            log.debug("Order {} skip step {} — already at {}", orderId, stepCode, current);
            return false;
        }
        log.warn(
                "Order {} cannot apply step {} — expected prior {} but was {}",
                orderId,
                stepCode,
                expectedPrior,
                current);
        return false;
    }

    private void applyWorkflowStepContent(String orderId, String stepCode) {
        switch (stepCode) {
            case "KITCHEN_ACK" -> addStatusEvent(
                    orderId, stepCode, "Kitchen received your order", "Queued for preparation.");
            case "PREPARING" -> addStatusEvent(
                    orderId, stepCode, "Preparing your meal", "The kitchen is working on your items.");
            case "READY" -> addStatusEvent(
                    orderId, stepCode, "Ready for pickup", "Your order is ready at the counter.");
            case "COMPLETE" -> addStatusEvent(
                    orderId, stepCode, "Order complete", "Thanks for dining with us — enjoy!");
            default -> log.warn("No workflow content for step {}", stepCode);
        }
    }

    public List<OrderSummaryResponse> listForCustomer(String email) {
        return orderRepository.findByCustomerEmailOrderByCreatedAtDesc(email.trim().toLowerCase())
                .stream()
                .map(o -> new OrderSummaryResponse(o.getId(), o.getStatus(), o.getAmountCents(), o.getCreatedAt()))
                .toList();
    }

    public OrderDetailResponse detailForCustomer(String orderId, String email) {
        var order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Order not found"));
        if (!order.getCustomerEmail().equalsIgnoreCase(email.trim())) {
            throw new ResponseStatusException(NOT_FOUND, "Order not found");
        }
        return toDetail(order);
    }

    public OrderDetailResponse toDetail(Order order) {
        var history = eventRepository.findByOrderIdOrderByAtAsc(order.getId()).stream()
                .map(e -> new OrderStatusEventResponse(e.getCode(), e.getTitle(), e.getDetail(), e.getAt()))
                .toList();
        var lines = order.getLineItems().stream()
                .map(li -> new OrderLineRequest(li.getMenuItemId(), li.getName(), li.getQuantity(),
                        li.getUnitPrice()))
                .toList();
        return new OrderDetailResponse(
                order.getId(),
                order.getCustomerEmail(),
                order.getStatus(),
                order.getAmountCents(),
                order.getAddressLine1(),
                order.getAddressLine2(),
                order.getCity(),
                order.getRegion(),
                order.getPostalCode(),
                order.getCountry(),
                lines,
                order.getCreatedAt(),
                history,
                buildPendingSteps(order.getStatus()));
    }

    public void addStatusEvent(String orderId, String code, String title, String detail) {
        var order = orderRepository
                .findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Order not found"));
        order.setStatus(code);
        order.setUpdatedAt(Instant.now());
        orderRepository.save(order);
        saveEvent(orderId, code, title, detail);
    }

    private void saveEvent(String orderId, String code, String title, String detail) {
        var ev = new OrderStatusEvent();
        ev.setId(UUID.randomUUID().toString());
        ev.setOrderId(orderId);
        ev.setCode(code);
        ev.setTitle(title);
        ev.setDetail(detail);
        ev.setAt(Instant.now());
        eventRepository.save(ev);
    }

    private List<PendingStepResponse> buildPendingSteps(String rawStatus) {
        if ("EXPIRED".equals(rawStatus)) {
            return List.of(new PendingStepResponse(
                    "EXPIRED",
                    "Checkout expired before payment",
                    false,
                    true));
        }
        int r = milestoneRank(rawStatus);
        List<PendingStepResponse> out = new ArrayList<>();
        for (int i = 0; i < STEP_CODES.size(); i++) {
            boolean completed = r > i;
            boolean current = r == i;
            String label = STEP_LABELS.get(i);
            if (i == 0 && "PENDING_PAYMENT".equals(rawStatus)) {
                label = "Awaiting payment";
            }
            out.add(new PendingStepResponse(STEP_CODES.get(i), label, completed, current));
        }
        return out;
    }

    private int milestoneRank(String status) {
        if (status == null || "PENDING_PAYMENT".equals(status)) {
            return 0;
        }
        return switch (status) {
            case "PAID" -> 1;
            case "KITCHEN_ACK" -> 2;
            case "PREPARING" -> 3;
            case "READY" -> 4;
            case "COMPLETE" -> 5;
            default -> 0;
        };
    }

}
