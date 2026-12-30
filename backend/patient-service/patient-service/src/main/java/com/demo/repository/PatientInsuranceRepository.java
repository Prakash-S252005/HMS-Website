package com.demo.repository;

import com.demo.entity.PatientInsurance;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PatientInsuranceRepository extends JpaRepository<PatientInsurance, Long> {

    List<PatientInsurance> findByPatientId(Long patientId);
}
