package com.demo.controller;

import com.demo.entity.DoctorAvailability;
import com.demo.service.DoctorAvailabilityService;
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
@RequestMapping("/api/availability")
public class DoctorAvailabilityController {

    private final DoctorAvailabilityService availabilityService;

    public DoctorAvailabilityController(DoctorAvailabilityService availabilityService) {
        this.availabilityService = availabilityService;
    }

    @PostMapping
    public ResponseEntity<DoctorAvailability> addAvailability(
            @Valid @RequestBody DoctorAvailability availability) {
        return ResponseEntity.status(HttpStatus.CREATED).body(availabilityService.addAvailability(availability));
    }

    @GetMapping
    public List<DoctorAvailability> getAllAvailability() {
        return availabilityService.getAllAvailability();
    }

    @GetMapping("/{id}")
    public DoctorAvailability getAvailabilityById(@PathVariable Long id) {
        return availabilityService.getAvailabilityById(id);
    }

    @PutMapping("/{id}")
    public DoctorAvailability updateAvailability(
            @PathVariable Long id, @Valid @RequestBody DoctorAvailability availability) {
        return availabilityService.updateAvailability(id, availability);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAvailability(@PathVariable Long id) {
        availabilityService.deleteAvailability(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/doctor/{doctorId}")
    public List<DoctorAvailability> getAvailabilityByDoctorId(@PathVariable Long doctorId) {
        return availabilityService.getAvailabilityByDoctorId(doctorId);
    }
}
