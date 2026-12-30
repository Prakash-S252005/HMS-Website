package com.demo.controller;

import com.demo.entity.PatientInsurance;
import com.demo.service.PatientInsuranceService;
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
@RequestMapping("/api/insurance")
public class PatientInsuranceController {

    private final PatientInsuranceService insuranceService;

    public PatientInsuranceController(PatientInsuranceService insuranceService) {
        this.insuranceService = insuranceService;
    }

    @PostMapping
    public ResponseEntity<PatientInsurance> addInsurance(@Valid @RequestBody PatientInsurance insurance) {
        return ResponseEntity.status(HttpStatus.CREATED).body(insuranceService.addInsurance(insurance));
    }

    @GetMapping
    public List<PatientInsurance> getAllInsurance() {
        return insuranceService.getAllInsurance();
    }

    @GetMapping("/{id}")
    public PatientInsurance getInsuranceById(@PathVariable Long id) {
        return insuranceService.getInsuranceById(id);
    }

    @PutMapping("/{id}")
    public PatientInsurance updateInsurance(
            @PathVariable Long id, @Valid @RequestBody PatientInsurance insurance) {
        return insuranceService.updateInsurance(id, insurance);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteInsurance(@PathVariable Long id) {
        insuranceService.deleteInsurance(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/patient/{patientId}")
    public List<PatientInsurance> getInsuranceByPatientId(@PathVariable Long patientId) {
        return insuranceService.getInsuranceByPatientId(patientId);
    }
}
