package com.demo.controller;

import com.demo.entity.EmergencyContact;
import com.demo.service.EmergencyContactService;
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
@RequestMapping("/api/contacts")
public class EmergencyContactController {

    private final EmergencyContactService contactService;

    public EmergencyContactController(EmergencyContactService contactService) {
        this.contactService = contactService;
    }

    @PostMapping
    public ResponseEntity<EmergencyContact> addContact(@Valid @RequestBody EmergencyContact contact) {
        return ResponseEntity.status(HttpStatus.CREATED).body(contactService.addContact(contact));
    }

    @GetMapping
    public List<EmergencyContact> getAllContacts() {
        return contactService.getAllContacts();
    }

    @GetMapping("/{id}")
    public EmergencyContact getContactById(@PathVariable Long id) {
        return contactService.getContactById(id);
    }

    @PutMapping("/{id}")
    public EmergencyContact updateContact(
            @PathVariable Long id, @Valid @RequestBody EmergencyContact contact) {
        return contactService.updateContact(id, contact);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteContact(@PathVariable Long id) {
        contactService.deleteContact(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/patient/{patientId}")
    public List<EmergencyContact> getContactsByPatientId(@PathVariable Long patientId) {
        return contactService.getContactsByPatientId(patientId);
    }
}
