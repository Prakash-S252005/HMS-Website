package com.demo.appointment_service.service;

import com.demo.appointment_service.entity.AppointmentHistory;
import com.demo.appointment_service.exception.ResourceNotFoundException;
import com.demo.appointment_service.repository.AppointmentHistoryRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AppointmentHistoryService {

    private final AppointmentHistoryRepository historyRepository;

    public AppointmentHistoryService(AppointmentHistoryRepository historyRepository) {
        this.historyRepository = historyRepository;
    }

    public List<AppointmentHistory> getAllHistory() {
        return historyRepository.findAll();
    }

    public AppointmentHistory getHistoryById(Long id) {
        return historyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment history not found with ID: " + id));
    }

    public List<AppointmentHistory> getHistoryByAppointmentId(Long appointmentId) {
        return historyRepository.findByAppointmentId(appointmentId);
    }
}
