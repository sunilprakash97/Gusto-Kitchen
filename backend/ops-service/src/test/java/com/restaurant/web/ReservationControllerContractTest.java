package com.restaurant.web;

import com.restaurant.dto.ReservationResponse;
import com.restaurant.dto.SeatingZone;
import com.restaurant.security.InternalJwtService;
import com.restaurant.service.ReservationPlacementService;
import com.restaurant.service.ReservationService;
import com.restaurant.service.VenueReservationPolicyClient;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.context.TestPropertySource;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ReservationController.class)
@TestPropertySource(properties = "internal.auth.enabled=false")
class ReservationControllerContractTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ReservationService reservationService;

    @MockBean
    private ReservationPlacementService reservationPlacementService;

    @MockBean
    private VenueReservationPolicyClient venueReservationPolicyClient;

    @MockBean
    private InternalJwtService internalJwtService;

    @Test
    void listReservationsContract() throws Exception {
        when(reservationService.listForGuestEmail("guest@gustoresto.com"))
                .thenReturn(List.of(new ReservationResponse(
                        11L,
                        "Guest Name",
                        "guest@gustoresto.com",
                        2,
                        LocalDateTime.parse("2026-04-10T18:00:00"),
                        60,
                        SeatingZone.INDOOR,
                        LocalDateTime.parse("2026-04-10T19:00:00"),
                        LocalDateTime.parse("2026-04-10T19:15:00"))));

        mockMvc.perform(get("/api/reservations").param("email", "guest@gustoresto.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(11))
                .andExpect(jsonPath("$[0].email").value("guest@gustoresto.com"))
                .andExpect(jsonPath("$[0].seatingZone").value("INDOOR"));
    }
}
