package com.demo.service;

import com.demo.entity.DoctorAvailability;
import com.demo.exception.ResourceNotFoundException;
import com.demo.repository.DoctorAvailabilityRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DoctorAvailabilityService {

    private final DoctorAvailabilityRepository availabilityRepository;

    public DoctorAvailabilityService(DoctorAvailabilityRepository availabilityRepository) {
        this.availabilityRepository = availabilityRepository;
    }

    public DoctorAvailability addAvailability(DoctorAvailability availability) {
        availability.setAvailabilityId(null);
        return availabilityRepository.save(availability);
    }

    public List<DoctorAvailability> getAllAvailability() {
        return availabilityRepository.findAll();
    }

    public DoctorAvailability getAvailabilityById(Long id) {
        return availabilityRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Availability not found with ID: " + id));
    }

    public DoctorAvailability updateAvailability(Long id, DoctorAvailability availability) {
        DoctorAvailability existingAvailability = getAvailabilityById(id);
        existingAvailability.setDoctorId(availability.getDoctorId());
        existingAvailability.setAvailabilityDate(availability.getAvailabilityDate());
        return availabilityRepository.save(existingAvailability);
    }

    public void deleteAvailability(Long id) {
        availabilityRepository.delete(getAvailabilityById(id));
    }

    public List<DoctorAvailability> getAvailabilityByDoctorId(Long doctorId) {
        return availabilityRepository.findByDoctorId(doctorId);
    }
}
