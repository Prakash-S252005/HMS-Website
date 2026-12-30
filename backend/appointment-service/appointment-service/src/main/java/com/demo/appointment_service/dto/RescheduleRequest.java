package com.demo.appointment_service.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;

public record RescheduleRequest(
        @NotNull(message = "Appointment date is required") LocalDate appointmentDate,
        @NotNull(message = "Appointment time is required") LocalTime appointmentTime) {
}
