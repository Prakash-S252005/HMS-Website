package com.demo.medical_records_service.service;

import com.demo.medical_records_service.entity.PrescriptionMedicine;
import com.demo.medical_records_service.exception.ResourceNotFoundException;
import com.demo.medical_records_service.repository.PrescriptionMedicineRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PrescriptionMedicineService {

    private final PrescriptionMedicineRepository medicineRepository;

    public PrescriptionMedicineService(PrescriptionMedicineRepository medicineRepository) {
        this.medicineRepository = medicineRepository;
    }

    public PrescriptionMedicine addMedicine(PrescriptionMedicine medicine) {
        medicine.setMedicineId(null);
        return medicineRepository.save(medicine);
    }

    public List<PrescriptionMedicine> getAllMedicines() {
        return medicineRepository.findAll();
    }

    public PrescriptionMedicine getMedicineById(Long id) {
        return medicineRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Prescribed medicine not found with ID: " + id));
    }

    public PrescriptionMedicine updateMedicine(Long id, PrescriptionMedicine medicine) {
        PrescriptionMedicine existingMedicine = getMedicineById(id);
        existingMedicine.setPrescriptionId(medicine.getPrescriptionId());
        existingMedicine.setMedicineName(medicine.getMedicineName());
        existingMedicine.setDosage(medicine.getDosage());
        return medicineRepository.save(existingMedicine);
    }

    public void deleteMedicine(Long id) {
        medicineRepository.delete(getMedicineById(id));
    }

    public List<PrescriptionMedicine> getMedicinesByPrescriptionId(Long prescriptionId) {
        return medicineRepository.findByPrescriptionId(prescriptionId);
    }
}
