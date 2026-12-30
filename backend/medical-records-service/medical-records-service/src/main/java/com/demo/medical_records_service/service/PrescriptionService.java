package com.demo.medical_records_service.service;

import com.demo.medical_records_service.entity.Prescription;
import com.demo.medical_records_service.exception.ResourceNotFoundException;
import com.demo.medical_records_service.repository.PrescriptionRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PrescriptionService {

    private final PrescriptionRepository prescriptionRepository;

    public PrescriptionService(PrescriptionRepository prescriptionRepository) {
        this.prescriptionRepository = prescriptionRepository;
    }

    public Prescription createPrescription(Prescription prescription) {
        prescription.setPrescriptionId(null);
        return prescriptionRepository.save(prescription);
    }

    public List<Prescription> getAllPrescriptions() {
        return prescriptionRepository.findAll();
    }

    public Prescription getPrescriptionById(Long id) {
        return prescriptionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Prescription not found with ID: " + id));
    }

    public Prescription updatePrescription(Long id, Prescription prescription) {
        Prescription existingPrescription = getPrescriptionById(id);
        existingPrescription.setRecordId(prescription.getRecordId());
        existingPrescription.setPrescribedDate(prescription.getPrescribedDate());
        existingPrescription.setInstructions(prescription.getInstructions());
        return prescriptionRepository.save(existingPrescription);
    }

    public void deletePrescription(Long id) {
        prescriptionRepository.delete(getPrescriptionById(id));
    }

    public List<Prescription> getPrescriptionsByRecordId(Long recordId) {
        return prescriptionRepository.findByRecordId(recordId);
    }
}
