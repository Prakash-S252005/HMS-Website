package com.demo.medical_records_service.service;

import com.demo.medical_records_service.client.AppointmentClient;
import com.demo.medical_records_service.entity.MedicalRecord;
import com.demo.medical_records_service.exception.ResourceNotFoundException;
import com.demo.medical_records_service.repository.MedicalRecordRepository;
import feign.FeignException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MedicalRecordService {

    private final MedicalRecordRepository recordRepository;
    private final AppointmentClient appointmentClient;

    public MedicalRecordService(
            MedicalRecordRepository recordRepository,
            AppointmentClient appointmentClient) {
        this.recordRepository = recordRepository;
        this.appointmentClient = appointmentClient;
    }

    public MedicalRecord createMedicalRecord(MedicalRecord record) {
        try {
            appointmentClient.getAppointmentById(record.getAppointmentId());
        } catch (FeignException.NotFound exception) {
            throw new ResourceNotFoundException(
                    "Appointment not found with ID: " + record.getAppointmentId());
        }
        record.setRecordId(null);
        return recordRepository.save(record);
    }

    public List<MedicalRecord> getAllMedicalRecords() {
        return recordRepository.findAll();
    }

    public MedicalRecord getMedicalRecordById(Long id) {
        return recordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medical record not found with ID: " + id));
    }

    public MedicalRecord updateMedicalRecord(Long id, MedicalRecord record) {
        MedicalRecord existingRecord = getMedicalRecordById(id);
        existingRecord.setPatientId(record.getPatientId());
        existingRecord.setDoctorId(record.getDoctorId());
        existingRecord.setAppointmentId(record.getAppointmentId());
        existingRecord.setDiagnosis(record.getDiagnosis());
        existingRecord.setTreatmentNotes(record.getTreatmentNotes());
        return recordRepository.save(existingRecord);
    }

    public void deleteMedicalRecord(Long id) {
        recordRepository.delete(getMedicalRecordById(id));
    }

    public List<MedicalRecord> getMedicalRecordsByPatientId(Long patientId) {
        return recordRepository.findByPatientId(patientId);
    }
}
