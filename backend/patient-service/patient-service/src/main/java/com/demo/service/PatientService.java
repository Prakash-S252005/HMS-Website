package com.demo.service;

import com.demo.entity.Patient;
import com.demo.exception.ResourceNotFoundException;
import com.demo.repository.PatientRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PatientService {

    private final PatientRepository patientRepository;

    public PatientService(PatientRepository patientRepository) {
        this.patientRepository = patientRepository;
    }

    public Patient registerPatient(Patient patient) {
        patient.setPatientId(null);
        return patientRepository.save(patient);
    }

    public List<Patient> getAllPatients() {
        return patientRepository.findAll();
    }

    public Patient getPatientById(Long id) {
        return patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with ID: " + id));
    }

    public Patient updatePatient(Long id, Patient patient) {
        Patient existingPatient = getPatientById(id);
        existingPatient.setName(patient.getName());
        existingPatient.setAge(patient.getAge());
        existingPatient.setGender(patient.getGender());
        existingPatient.setPhoneNumber(patient.getPhoneNumber());
        existingPatient.setEmail(patient.getEmail());
        return patientRepository.save(existingPatient);
    }

    public void deletePatient(Long id) {
        patientRepository.delete(getPatientById(id));
    }

    public List<Patient> searchPatientsByName(String name) {
        return patientRepository.findByNameContainingIgnoreCase(name);
    }

    public Patient searchPatientByPhone(String phone) {
        return patientRepository.findByPhoneNumber(phone)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with phone number: " + phone));
    }

    public long countPatients() {
        return patientRepository.count();
    }
}
