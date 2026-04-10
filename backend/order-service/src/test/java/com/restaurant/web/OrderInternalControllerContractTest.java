package com.restaurant.web;

import com.restaurant.service.OrderService;
import com.restaurant.security.InternalJwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(OrderInternalController.class)
@TestPropertySource(properties = "internal.auth.enabled=false")
class OrderInternalControllerContractTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private OrderService orderService;

    @MockBean
    private InternalJwtService internalJwtService;

    @Test
    void paymentEligibilityContract() throws Exception {
        mockMvc.perform(get("/api/internal/orders/order-123/payment-eligibility")
                        .queryParam("amountCents", "1299"))
                .andExpect(status().isNoContent());
        verify(orderService).assertOrderReadyForPayment("order-123", 1299L);
    }
}
