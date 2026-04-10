package com.restaurant.web;

import com.restaurant.dto.OrderPlacementPolicyResponse;
import com.restaurant.dto.ReservationPolicyResponse;
import com.restaurant.security.InternalJwtService;
import com.restaurant.service.StaffAuthService;
import com.restaurant.service.VenueSettingsService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(VenueInternalController.class)
@TestPropertySource(properties = "internal.auth.enabled=false")
class VenueInternalControllerContractTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private VenueSettingsService venueSettingsService;

    @MockBean
    private StaffAuthService staffAuthService;

    @MockBean
    private InternalJwtService internalJwtService;

    @Test
    void orderPlacementPolicyContract() throws Exception {
        when(venueSettingsService.orderPlacementPolicy())
                .thenReturn(new OrderPlacementPolicyResponse(true, true));

        mockMvc.perform(get("/api/internal/venue-settings/order-placement-policy"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.onlineOrdersEnabled").value(true))
                .andExpect(jsonPath("$.restaurantAcceptingGuestsNow").value(true));
    }

    @Test
    void reservationPolicyContract() throws Exception {
        when(venueSettingsService.reservationPolicy())
                .thenReturn(new ReservationPolicyResponse(true, "WEEK", 8, 12, "08:00", "22:00"));

        mockMvc.perform(get("/api/internal/venue-settings/reservation-policy"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reservationBookingEnabled").value(true))
                .andExpect(jsonPath("$.reservationBookingWindow").value("WEEK"));
    }
}
