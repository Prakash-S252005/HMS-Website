package com.demo.medical_records_service.repository;

import com.demo.medical_records_service.entity.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {

    List<Prescription> findByRecordId(Long recordId);
}
