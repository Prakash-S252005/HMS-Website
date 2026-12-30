import axios, { AxiosError } from 'axios';
import { triggerGlobalToast } from '../components/ToastContext';
import type {
  Appointment,
  AppointmentHistory,
  Department,
  Doctor,
  DoctorAvailability,
  EmergencyContact,
  MedicalRecord,
  Patient,
  PatientInsurance,
  Prescription,
  PrescriptionMedicine,
  RescheduleRequest,
} from '../types/hms';

export const api = axios.create({
  baseURL: 'http://localhost:9090/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export const TOKEN_STORAGE_KEY = 'token';
export const USER_STORAGE_KEY = 'medcare_hms_auth_user';

api.interceptors.request.use(
  (config) => {
    const requestUrl = config.url ?? '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/patient-token');
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!isAuthEndpoint && token && token.startsWith('eyJ')) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isHandlingUnauthorized = false;

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = error.config?.url ?? '';
      const isAuthEndpoint =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/patient-token');

      if (!isAuthEndpoint && !isHandlingUnauthorized) {
        isHandlingUnauthorized = true;
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
        localStorage.removeItem('user');
        localStorage.removeItem('role');

        triggerGlobalToast('Session expired. Please sign in again.', 'error');

        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

interface SpringErrorPayload {
  message?: string;
  error?: string;
  detail?: string;
  errors?: Record<string, string> | Array<{ defaultMessage?: string; field?: string; message?: string }>;
  fieldErrors?: Record<string, string>;
}

/**
 * Extracts a human-readable error message from Spring Boot / API Gateway responses
 * (including 400 validation errors and 404 not found errors).
 */
export function extractApiErrorMessage(err: unknown, fallback = 'An unexpected error occurred'): string {
  if (!axios.isAxiosError(err)) {
    return err instanceof Error ? err.message : fallback;
  }

  const axiosErr = err as AxiosError<SpringErrorPayload | string>;
  const status = axiosErr.response?.status;
  const data = axiosErr.response?.data;

  if (!axiosErr.response) {
    return 'Cannot reach API Gateway at http://localhost:9090/api. Please verify the backend is running.';
  }

  if (typeof data === 'string' && data.trim().length > 0) {
    return data;
  }

  if (data && typeof data === 'object') {
    if (data.fieldErrors && typeof data.fieldErrors === 'object') {
      const msgs = Object.entries(data.fieldErrors).map(([k, v]) => `${k}: ${v}`);
      if (msgs.length > 0) return msgs.join(' • ');
    }

    if (Array.isArray(data.errors) && data.errors.length > 0) {
      const msgs = data.errors
        .map((e) => (e.field ? `${e.field}: ${e.defaultMessage || e.message}` : e.defaultMessage || e.message))
        .filter(Boolean);
      if (msgs.length > 0) return msgs.join(' • ');
    } else if (data.errors && typeof data.errors === 'object' && !Array.isArray(data.errors)) {
      const msgs = Object.entries(data.errors).map(([k, v]) => `${k}: ${v}`);
      if (msgs.length > 0) return msgs.join(' • ');
    }

    if (data.detail) return data.detail;
    if (data.message) return data.message;
    if (data.error) return status ? `${status} ${data.error}` : data.error;
  }

  if (status === 404) return 'Requested resource was not found (404).';
  if (status === 400) return 'Invalid request data. Please check your inputs (400).';
  return axiosErr.message || fallback;
}

// ==================== Patients, Contacts & Insurance ====================
export const patientApi = {
  getAll: () => api.get<Patient[]>('/patients').then((r) => r.data),
  getById: (id: number) => api.get<Patient>(`/patients/${id}`).then((r) => r.data),
  create: (data: Patient) => api.post<Patient>('/patients', data).then((r) => r.data),
  update: (id: number, data: Patient) => api.put<Patient>(`/patients/${id}`, data).then((r) => r.data),
  remove: (id: number) => api.delete<void>(`/patients/${id}`),
  searchByName: (name: string) =>
    api.get<Patient[]>('/patients/search', { params: { name } }).then((r) => r.data),
  searchByPhone: (phone: string) =>
    api.get<Patient | Patient[]>('/patients/search', { params: { phone } }).then((r) =>
      Array.isArray(r.data) ? r.data : r.data ? [r.data] : []
    ),
  count: () => api.get<number>('/patients/count').then((r) => r.data),

  // Emergency Contacts
  getContactsByPatient: (patientId: number) =>
    api.get<EmergencyContact[]>(`/contacts/patient/${patientId}`).then((r) => r.data),
  createContact: (data: EmergencyContact) =>
    api.post<EmergencyContact>('/contacts', data).then((r) => r.data),
  updateContact: (id: number, data: EmergencyContact) =>
    api.put<EmergencyContact>(`/contacts/${id}`, data).then((r) => r.data),
  deleteContact: (id: number) => api.delete<void>(`/contacts/${id}`),

  // Patient Insurance
  getInsuranceByPatient: (patientId: number) =>
    api.get<PatientInsurance[]>(`/insurance/patient/${patientId}`).then((r) => r.data),
  createInsurance: (data: PatientInsurance) =>
    api.post<PatientInsurance>('/insurance', data).then((r) => r.data),
  updateInsurance: (id: number, data: PatientInsurance) =>
    api.put<PatientInsurance>(`/insurance/${id}`, data).then((r) => r.data),
  deleteInsurance: (id: number) => api.delete<void>(`/insurance/${id}`),
};

// ==================== Doctors, Departments & Availability ====================
export const doctorApi = {
  getAllDoctors: () => api.get<Doctor[]>('/doctors').then((r) => r.data),
  getDoctorById: (id: number) => api.get<Doctor>(`/doctors/${id}`).then((r) => r.data),
  createDoctor: (data: Doctor) => api.post<Doctor>('/doctors', data).then((r) => r.data),
  updateDoctor: (id: number, data: Doctor) => api.put<Doctor>(`/doctors/${id}`, data).then((r) => r.data),
  deleteDoctor: (id: number) => api.delete<void>(`/doctors/${id}`),
  searchDoctorsByName: (name: string) =>
    api.get<Doctor[]>('/doctors/search', { params: { name } }).then((r) => r.data),
  getDoctorsBySpecialization: (name: string) =>
    api.get<Doctor[]>(`/doctors/specialization/${encodeURIComponent(name)}`).then((r) => r.data),
  getDoctorsByDepartment: (departmentId: number) =>
    api.get<Doctor[]>(`/doctors/department/${departmentId}`).then((r) => r.data),

  // Departments
  getAllDepartments: () => api.get<Department[]>('/departments').then((r) => r.data),
  createDepartment: (data: Department) => api.post<Department>('/departments', data).then((r) => r.data),
  updateDepartment: (id: number, data: Department) =>
    api.put<Department>(`/departments/${id}`, data).then((r) => r.data),
  deleteDepartment: (id: number) => api.delete<void>(`/departments/${id}`),
  getDepartmentDoctors: (id: number) =>
    api.get<Doctor[]>(`/departments/${id}/doctors`).then((r) => r.data),

  // Availability
  getAllAvailability: () => api.get<DoctorAvailability[]>('/availability').then((r) => r.data),
  getAvailabilityByDoctor: (doctorId: number) =>
    api.get<DoctorAvailability[]>(`/availability/doctor/${doctorId}`).then((r) => r.data),
  createAvailability: (data: DoctorAvailability) =>
    api.post<DoctorAvailability>('/availability', data).then((r) => r.data),
  updateAvailability: (id: number, data: DoctorAvailability) =>
    api.put<DoctorAvailability>(`/availability/${id}`, data).then((r) => r.data),
  deleteAvailability: (id: number) => api.delete<void>(`/availability/${id}`),
};

// ==================== Appointments & History ====================
export const appointmentApi = {
  getAll: () => api.get<Appointment[]>('/appointments').then((r) => r.data),
  getById: (id: number) => api.get<Appointment>(`/appointments/${id}`).then((r) => r.data),
  book: (data: Appointment) => api.post<Appointment>('/appointments', data).then((r) => r.data),
  update: (id: number, data: Appointment) =>
    api.put<Appointment>(`/appointments/${id}`, data).then((r) => r.data),
  remove: (id: number) => api.delete<void>(`/appointments/${id}`),
  confirm: (id: number) => api.patch<Appointment>(`/appointments/${id}/confirm`).then((r) => r.data),
  cancel: (id: number) => api.patch<Appointment>(`/appointments/${id}/cancel`).then((r) => r.data),
  complete: (id: number) => api.patch<Appointment>(`/appointments/${id}/complete`).then((r) => r.data),
  reschedule: (id: number, data: RescheduleRequest) =>
    api.put<Appointment>(`/appointments/${id}/reschedule`, data).then((r) => r.data),
  count: () => api.get<number>('/appointments/count').then((r) => r.data),
  getHistoryByAppointment: (appointmentId: number) =>
    api.get<AppointmentHistory[]>(`/appointment-history/appointment/${appointmentId}`).then((r) => r.data),
};

// ==================== Medical Records, Prescriptions & Medicines ====================
export const medicalRecordApi = {
  getAllRecords: () => api.get<MedicalRecord[]>('/medical-records').then((r) => r.data),
  getRecordsByPatient: (patientId: number) =>
    api.get<MedicalRecord[]>(`/medical-records/patient/${patientId}`).then((r) => r.data),
  createRecord: (data: MedicalRecord) =>
    api.post<MedicalRecord>('/medical-records', data).then((r) => r.data),
  updateRecord: (id: number, data: MedicalRecord) =>
    api.put<MedicalRecord>(`/medical-records/${id}`, data).then((r) => r.data),
  deleteRecord: (id: number) => api.delete<void>(`/medical-records/${id}`),

  // Prescriptions
  getPrescriptionsByRecord: (recordId: number) =>
    api.get<Prescription[]>(`/prescriptions/record/${recordId}`).then((r) => r.data),
  createPrescription: (data: Prescription) =>
    api.post<Prescription>('/prescriptions', data).then((r) => r.data),
  updatePrescription: (id: number, data: Prescription) =>
    api.put<Prescription>(`/prescriptions/${id}`, data).then((r) => r.data),
  deletePrescription: (id: number) => api.delete<void>(`/prescriptions/${id}`),

  // Prescription Medicines
  getMedicinesByPrescription: (prescriptionId: number) =>
    api.get<PrescriptionMedicine[]>(`/medicines/prescription/${prescriptionId}`).then((r) => r.data),
  addMedicine: (data: PrescriptionMedicine) =>
    api.post<PrescriptionMedicine>('/medicines', data).then((r) => r.data),
  updateMedicine: (id: number, data: PrescriptionMedicine) =>
    api.put<PrescriptionMedicine>(`/medicines/${id}`, data).then((r) => r.data),
  deleteMedicine: (id: number) => api.delete<void>(`/medicines/${id}`),
};
