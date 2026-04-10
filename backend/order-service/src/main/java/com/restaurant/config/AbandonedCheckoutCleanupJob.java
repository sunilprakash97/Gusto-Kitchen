package com.restaurant.config;

import com.restaurant.service.OrderService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import lombok.RequiredArgsConstructor;

@Component
@Slf4j
@RequiredArgsConstructor
public class AbandonedCheckoutCleanupJob {

    private final OrderService orderService;

    @Scheduled(fixedDelayString = "${restaurant.order.abandoned-checkout-scan-ms:120000}", initialDelay = 60_000)
    public void expireAbandonedCheckouts() {
        try {
            int n = orderService.expireStalePendingCheckouts();
            if (n > 0) {
                log.info("Expired {} abandoned checkout(s)", n);
            }
        } catch (RuntimeException e) {
            log.warn("Abandoned checkout sweep failed — will retry on next tick", e);
        }
    }
}
