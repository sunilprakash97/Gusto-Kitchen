package com.restaurant.dto;

import com.fasterxml.jackson.annotation.JsonFormat;

import java.time.LocalDateTime;

public record ReservationResponse(
        Long id,
        String guestName,
        String email,
        int partySize,
        @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss") LocalDateTime reservationTime,
        int durationMinutes,
        SeatingZone seatingZone,
        
        @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss") LocalDateTime mealEndTime,
        
        @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss") LocalDateTime seatReleasedAt
) {}
