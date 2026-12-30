package com.demo.appointment_service.controller;

import com.demo.appointment_service.entity.AppointmentHistory;
import com.demo.appointment_service.service.AppointmentHistoryService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/appointment-history")
public class AppointmentHistoryController {

    private final AppointmentHistoryService historyService;

    public AppointmentHistoryController(AppointmentHistoryService historyService) {
        this.historyService = historyService;
    }

    @GetMapping
    public List<AppointmentHistory> getAllHistory() {
        return historyService.getAllHistory();
    }

    @GetMapping("/{id}")
    public AppointmentHistory getHistoryById(@PathVariable Long id) {
        return historyService.getHistoryById(id);
    }

    @GetMapping("/appointment/{appointmentId}")
    public List<AppointmentHistory> getHistoryByAppointmentId(@PathVariable Long appointmentId) {
        return historyService.getHistoryByAppointmentId(appointmentId);
    }
}
