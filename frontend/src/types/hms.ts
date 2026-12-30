export interface Patient {
  patientId?: number;
  name: string;
  age: number;
  gender: string;
  phoneNumber: string;
  email: string;
}

export interface EmergencyContact {
  contactId?: number;
  contactName: string;
  relationship: string;
  phoneNumber: string;
  patientId: number;
}

export interface PatientInsurance {
  insuranceId?: number;
  providerName: string;
  policyNumber: string;
  expiryDate: string; // YYYY-MM-DD
  patientId: number;
}

export interface Department {
  departmentId?: number;
  departmentName: string;
  location: string;
}

export interface Doctor {
  doctorId?: number;
  name: string;
  specialization: string;
  phoneNumber: string;
  consultationFee: number;
  departmentId: number;
}

export interface DoctorAvailability {
  availabilityId?: number;
  doctorId: number;
  availabilityDate: string; // YYYY-MM-DD
}

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | string;

export interface Appointment {
  appointmentId?: number;
  patientId: number;
  doctorId: number;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm or HH:mm:ss
  status?: AppointmentStatus;
}

export interface RescheduleRequest {
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm or HH:mm:ss
}

export interface AppointmentHistory {
  historyId?: number;
  appointmentId: number;
  previousStatus: string;
  newStatus: string;
  remarks?: string;
}

export interface MedicalRecord {
  recordId?: number;
  patientId: number;
  doctorId: number;
  appointmentId: number;
  diagnosis: string;
  treatmentNotes: string;
}

export interface Prescription {
  prescriptionId?: number;
  recordId: number;
  prescribedDate: string; // YYYY-MM-DD
  instructions: string;
}

export interface PrescriptionMedicine {
  medicineId?: number;
  prescriptionId: number;
  medicineName: string;
  dosage: string;
}
