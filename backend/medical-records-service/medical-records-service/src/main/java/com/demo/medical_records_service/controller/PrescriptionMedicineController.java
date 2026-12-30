package com.demo.medical_records_service.controller;

import com.demo.medical_records_service.entity.PrescriptionMedicine;
import com.demo.medical_records_service.service.PrescriptionMedicineService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/medicines")
public class PrescriptionMedicineController {

    private final PrescriptionMedicineService medicineService;

    public PrescriptionMedicineController(PrescriptionMedicineService medicineService) {
        this.medicineService = medicineService;
    }

    @PostMapping
    public ResponseEntity<PrescriptionMedicine> addMedicine(@Valid @RequestBody PrescriptionMedicine medicine) {
        return ResponseEntity.status(HttpStatus.CREATED).body(medicineService.addMedicine(medicine));
    }

    @GetMapping
    public List<PrescriptionMedicine> getAllMedicines() {
        return medicineService.getAllMedicines();
    }

    @GetMapping("/{id}")
    public PrescriptionMedicine getMedicineById(@PathVariable Long id) {
        return medicineService.getMedicineById(id);
    }

    @PutMapping("/{id}")
    public PrescriptionMedicine updateMedicine(
            @PathVariable Long id, @Valid @RequestBody PrescriptionMedicine medicine) {
        return medicineService.updateMedicine(id, medicine);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMedicine(@PathVariable Long id) {
        medicineService.deleteMedicine(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/prescription/{prescriptionId}")
    public List<PrescriptionMedicine> getMedicinesByPrescriptionId(@PathVariable Long prescriptionId) {
        return medicineService.getMedicinesByPrescriptionId(prescriptionId);
    }
}
