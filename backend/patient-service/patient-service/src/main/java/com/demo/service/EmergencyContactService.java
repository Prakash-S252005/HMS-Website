package com.demo.service;

import com.demo.entity.EmergencyContact;
import com.demo.exception.ResourceNotFoundException;
import com.demo.repository.EmergencyContactRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EmergencyContactService {

    private final EmergencyContactRepository contactRepository;

    public EmergencyContactService(EmergencyContactRepository contactRepository) {
        this.contactRepository = contactRepository;
    }

    public EmergencyContact addContact(EmergencyContact contact) {
        contact.setContactId(null);
        return contactRepository.save(contact);
    }

    public List<EmergencyContact> getAllContacts() {
        return contactRepository.findAll();
    }

    public EmergencyContact getContactById(Long id) {
        return contactRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Emergency contact not found with ID: " + id));
    }

    public EmergencyContact updateContact(Long id, EmergencyContact contact) {
        EmergencyContact existingContact = getContactById(id);
        existingContact.setContactName(contact.getContactName());
        existingContact.setRelationship(contact.getRelationship());
        existingContact.setPhoneNumber(contact.getPhoneNumber());
        existingContact.setPatientId(contact.getPatientId());
        return contactRepository.save(existingContact);
    }

    public void deleteContact(Long id) {
        contactRepository.delete(getContactById(id));
    }

    public List<EmergencyContact> getContactsByPatientId(Long patientId) {
        return contactRepository.findByPatientId(patientId);
    }
}
