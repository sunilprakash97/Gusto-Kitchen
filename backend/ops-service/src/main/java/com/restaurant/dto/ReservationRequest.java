package com.restaurant.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record ReservationRequest(
        @NotBlank @Size(max = 120) String guestName,
        @NotBlank @Email String email,
        @NotNull @Min(1) @Max(15) Integer partySize,
        @NotNull @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss") LocalDateTime reservationTime,
        
        @NotNull @Min(30) @Max(90) Integer durationMinutes,
        
        SeatingPreference seatingPreference
) {}
