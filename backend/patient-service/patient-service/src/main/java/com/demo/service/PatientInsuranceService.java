package com.demo.service;

import com.demo.entity.PatientInsurance;
import com.demo.exception.ResourceNotFoundException;
import com.demo.repository.PatientInsuranceRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PatientInsuranceService {

    private final PatientInsuranceRepository insuranceRepository;

    public PatientInsuranceService(PatientInsuranceRepository insuranceRepository) {
        this.insuranceRepository = insuranceRepository;
    }

    public PatientInsurance addInsurance(PatientInsurance insurance) {
        insurance.setInsuranceId(null);
        return insuranceRepository.save(insurance);
    }

    public List<PatientInsurance> getAllInsurance() {
        return insuranceRepository.findAll();
    }

    public PatientInsurance getInsuranceById(Long id) {
        return insuranceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insurance record not found with ID: " + id));
    }

    public PatientInsurance updateInsurance(Long id, PatientInsurance insurance) {
        PatientInsurance existingInsurance = getInsuranceById(id);
        existingInsurance.setProviderName(insurance.getProviderName());
        existingInsurance.setPolicyNumber(insurance.getPolicyNumber());
        existingInsurance.setExpiryDate(insurance.getExpiryDate());
        existingInsurance.setPatientId(insurance.getPatientId());
        return insuranceRepository.save(existingInsurance);
    }

    public void deleteInsurance(Long id) {
        insuranceRepository.delete(getInsuranceById(id));
    }

    public List<PatientInsurance> getInsuranceByPatientId(Long patientId) {
        return insuranceRepository.findByPatientId(patientId);
    }
}
