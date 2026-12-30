package com.demo.appointment_service.service;

import com.demo.appointment_service.client.DoctorClient;
import com.demo.appointment_service.client.PatientClient;
import com.demo.appointment_service.dto.RescheduleRequest;
import com.demo.appointment_service.entity.Appointment;
import com.demo.appointment_service.entity.AppointmentHistory;
import com.demo.appointment_service.exception.ResourceNotFoundException;
import com.demo.appointment_service.repository.AppointmentHistoryRepository;
import com.demo.appointment_service.repository.AppointmentRepository;
import feign.FeignException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final AppointmentHistoryRepository historyRepository;
    private final PatientClient patientClient;
    private final DoctorClient doctorClient;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            AppointmentHistoryRepository historyRepository,
            PatientClient patientClient,
            DoctorClient doctorClient) {
        this.appointmentRepository = appointmentRepository;
        this.historyRepository = historyRepository;
        this.patientClient = patientClient;
        this.doctorClient = doctorClient;
    }

    @Transactional
    public Appointment bookAppointment(Appointment appointment) {
        validatePatientExists(appointment.getPatientId());
        validateDoctorExists(appointment.getDoctorId());

        appointment.setAppointmentId(null);
        appointment.setStatus("PENDING");
        Appointment savedAppointment = appointmentRepository.save(appointment);
        saveHistory(savedAppointment.getAppointmentId(), "NONE", savedAppointment.getStatus(),
                "Appointment booked");
        return savedAppointment;
    }

    public List<Appointment> getAllAppointments() {
        return appointmentRepository.findAll();
    }

    public Appointment getAppointmentById(Long id) {
        return appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with ID: " + id));
    }

    @Transactional
    public Appointment updateAppointment(Long id, Appointment appointment) {
        Appointment existingAppointment = getAppointmentById(id);
        String previousStatus = existingAppointment.getStatus();
        existingAppointment.setPatientId(appointment.getPatientId());
        existingAppointment.setDoctorId(appointment.getDoctorId());
        existingAppointment.setAppointmentDate(appointment.getAppointmentDate());
        existingAppointment.setAppointmentTime(appointment.getAppointmentTime());
        existingAppointment.setStatus(appointment.getStatus());
        Appointment savedAppointment = appointmentRepository.save(existingAppointment);
        if (!previousStatus.equalsIgnoreCase(savedAppointment.getStatus())) {
            saveHistory(id, previousStatus, savedAppointment.getStatus(), "Appointment updated");
        }
        return savedAppointment;
    }

    @Transactional
    public void deleteAppointment(Long id) {
        appointmentRepository.delete(getAppointmentById(id));
    }

    @Transactional
    public Appointment cancelAppointment(Long id) {
        return changeStatus(id, "CANCELLED", "Appointment cancelled");
    }

    @Transactional
    public Appointment confirmAppointment(Long id) {
        return changeStatus(id, "CONFIRMED", "Appointment confirmed");
    }

    @Transactional
    public Appointment completeAppointment(Long id) {
        return changeStatus(id, "COMPLETED", "Appointment completed");
    }

    @Transactional
    public Appointment rescheduleAppointment(Long id, RescheduleRequest request) {
        Appointment appointment = getAppointmentById(id);
        String status = appointment.getStatus();
        String remarks = "Rescheduled from " + appointment.getAppointmentDate() + " "
                + appointment.getAppointmentTime() + " to " + request.appointmentDate() + " "
                + request.appointmentTime();
        appointment.setAppointmentDate(request.appointmentDate());
        appointment.setAppointmentTime(request.appointmentTime());
        Appointment savedAppointment = appointmentRepository.save(appointment);
        saveHistory(id, status, status, remarks);
        return savedAppointment;
    }

    public List<Appointment> getAppointmentsByPatientId(Long patientId) {
        return appointmentRepository.findByPatientId(patientId);
    }

    public List<Appointment> getAppointmentsByDoctorId(Long doctorId) {
        return appointmentRepository.findByDoctorId(doctorId);
    }

    public List<Appointment> getAppointmentsByDate(LocalDate date) {
        return appointmentRepository.findByAppointmentDate(date);
    }

    public List<Appointment> getAppointmentsByStatus(String status) {
        return appointmentRepository.findByStatusIgnoreCase(status);
    }

    public List<Appointment> getAppointmentsByDoctorAndDate(Long doctorId, LocalDate date) {
        return appointmentRepository.findByDoctorIdAndAppointmentDate(doctorId, date);
    }

    public long countAppointments() {
        return appointmentRepository.count();
    }

    private Appointment changeStatus(Long id, String newStatus, String remarks) {
        Appointment appointment = getAppointmentById(id);
        String previousStatus = appointment.getStatus();
        appointment.setStatus(newStatus);
        Appointment savedAppointment = appointmentRepository.save(appointment);
        saveHistory(id, previousStatus, newStatus, remarks);
        return savedAppointment;
    }

    private void saveHistory(Long appointmentId, String previousStatus, String newStatus, String remarks) {
        AppointmentHistory history = new AppointmentHistory();
        history.setAppointmentId(appointmentId);
        history.setPreviousStatus(previousStatus);
        history.setNewStatus(newStatus);
        history.setRemarks(remarks);
        historyRepository.save(history);
    }

    private void validatePatientExists(Long patientId) {
        try {
            patientClient.getPatientById(patientId);
        } catch (FeignException.NotFound exception) {
            throw new ResourceNotFoundException("Patient not found with ID: " + patientId);
        }
    }

    private void validateDoctorExists(Long doctorId) {
        try {
            doctorClient.getDoctorById(doctorId);
        } catch (FeignException.NotFound exception) {
            throw new ResourceNotFoundException("Doctor not found with ID: " + doctorId);
        }
    }
}
