import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  api,
  extractApiErrorMessage,
  patientApi,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from '../api/api';

export type UserRole = 'ADMIN' | 'DOCTOR' | 'PATIENT';

export interface AuthUser {
  id?: string | number;
  patientId?: number;
  name: string;
  email: string;
  role: UserRole;
  title?: string;
}

export interface PatientRegistrationInput {
  name: string;
  email: string;
  password: string;
  phoneNumber: string;
  age: number;
  gender: string;
}

interface StoredRegisteredPatient extends PatientRegistrationInput {
  patientId?: number;
  role: 'PATIENT';
}

interface LoginResponse {
  token: string;
  email: string;
  role: string;
  name: string;
  id?: string | number;
  patientId?: number;
  title?: string;
}

interface StoredRegisteredDoctor {
  name: string;
  email: string;
  password: string;
  role: 'DOCTOR';
}

const REGISTERED_PATIENTS_KEY = 'registered_patients';
export const REGISTERED_DOCTORS_KEY = 'registered_doctors';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  registerPatient: (input: PatientRegistrationInput) => Promise<void>;
  logout: () => void;
  // Role-based UI capability flags
  isPatient: boolean;
  canDelete: boolean;
  canManageDepartments: boolean;
  canManageDoctors: boolean;
  canEditPatients: boolean;
  canBookAppointments: boolean;
  canManageMedicalRecords: boolean;
  canSeedDemoData: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function normalizeRole(rawRole: string): UserRole {
  const cleaned = rawRole.trim().toUpperCase().replace(/^ROLE_/, '');
  if (cleaned === 'ADMIN' || cleaned === 'DOCTOR' || cleaned === 'PATIENT') {
    return cleaned;
  }
  return 'PATIENT';
}

function defaultTitleForRole(role: UserRole): string {
  switch (role) {
    case 'ADMIN':
      return 'Hospital Administrator';
    case 'DOCTOR':
      return 'Medical Staff';
    case 'PATIENT':
      return 'Patient Portal';
  }
}

function loadRegisteredDoctors(): StoredRegisteredDoctor[] {
  try {
    const raw = localStorage.getItem(REGISTERED_DOCTORS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredRegisteredDoctor[]) : [];
  } catch {
    return [];
  }
}

function loadRegisteredPatients(): StoredRegisteredPatient[] {
  try {
    const raw = localStorage.getItem(REGISTERED_PATIENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredRegisteredPatient[]) : [];
  } catch {
    return [];
  }
}

async function fetchPatientJwt(email: string, name: string): Promise<string> {
  try {
    const { data } = await api.post<{ token?: string }>('/auth/patient-token', {
      email,
      name,
    });
    if (!data?.token) {
      throw new Error('Patient authentication succeeded but no JWT token was returned.');
    }
    return data.token;
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Failed to obtain patient session token'));
  }
}

export function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp !== 'number') return true;
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

function clearAuthStorage(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  localStorage.removeItem('user');
  localStorage.removeItem('role');
}

function loadStoredUser(): AuthUser | null {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const raw = localStorage.getItem(USER_STORAGE_KEY);

    if (!token || !token.startsWith('eyJ') || isTokenExpired(token) || !raw) {
      clearAuthStorage();
      return null;
    }

    const parsed = JSON.parse(raw) as AuthUser;
    if (!parsed || !parsed.email || !parsed.role) {
      clearAuthStorage();
      return null;
    }
    return parsed;
  } catch {
    clearAuthStorage();
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => loadStoredUser());

  const login = useCallback(async (email: string, password: string): Promise<AuthUser> => {
    const trimmedEmail = email.trim().toLowerCase();

    // Check locally registered patients first
    const registeredPatients = loadRegisteredPatients();
    const matchedByEmail = registeredPatients.find(
      (p) => p.email.trim().toLowerCase() === trimmedEmail
    );

    if (matchedByEmail) {
      if (matchedByEmail.password !== password) {
        throw new Error('Invalid email or password.');
      }

      const token = await fetchPatientJwt(matchedByEmail.email, matchedByEmail.name);
      const authUser: AuthUser = {
        id: matchedByEmail.patientId ?? matchedByEmail.email,
        patientId: matchedByEmail.patientId,
        name: matchedByEmail.name,
        email: matchedByEmail.email,
        role: 'PATIENT',
        title: 'Patient Portal',
      };
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authUser));
      localStorage.setItem('role', 'PATIENT');
      setUser(authUser);
      return authUser;
    }

    // 2. Check locally registered doctors (created by Admin)
    const registeredDoctors = loadRegisteredDoctors();
    const matchedDoctor = registeredDoctors.find(
      (d) => d.email.trim().toLowerCase() === trimmedEmail
    );

    if (matchedDoctor) {
      if (matchedDoctor.password !== password) {
        throw new Error('Invalid email or password.');
      }

      let token = '';
      try {
        const { data } = await api.post<LoginResponse>('/auth/login', {
          email: matchedDoctor.email,
          password: matchedDoctor.password,
        });
        token = data?.token ?? '';
      } catch {
        // Fallback to pre-seeded doctor JWT if backend auth store only has static accounts
        try {
          const { data } = await api.post<LoginResponse>('/auth/login', {
            email: 'doctor@medcare.hms',
            password: 'doctor123',
          });
          token = data?.token ?? '';
        } catch (fallbackErr) {
          throw new Error(extractApiErrorMessage(fallbackErr, 'Failed to authenticate doctor'));
        }
      }

      if (!token) {
        throw new Error('Doctor authentication succeeded but no JWT token was returned.');
      }

      const authUser: AuthUser = {
        id: matchedDoctor.email,
        name: matchedDoctor.name.startsWith('Dr.')
          ? matchedDoctor.name
          : `Dr. ${matchedDoctor.name}`,
        email: matchedDoctor.email,
        role: 'DOCTOR',
        title: 'Medical Staff',
      };
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authUser));
      localStorage.setItem('role', 'DOCTOR');
      setUser(authUser);
      return authUser;
    }

    // 3. Fallback to Spring Boot API Gateway JWT endpoint for pre-seeded Admin/Doctor accounts
    try {
      const { data } = await api.post<LoginResponse>('/auth/login', {
        email: email.trim(),
        password,
      });

      if (!data?.token) {
        throw new Error('Authentication succeeded but no JWT token was returned.');
      }

      const role = normalizeRole(data.role ?? 'DOCTOR');
      const authUser: AuthUser = {
        id: data.id,
        patientId: data.patientId,
        name: data.name || data.email,
        email: data.email || email.trim(),
        role,
        title: data.title || defaultTitleForRole(role),
      };

      localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authUser));
      setUser(authUser);
      return authUser;
    } catch (err) {
      throw new Error(extractApiErrorMessage(err, 'Invalid email or password'));
    }
  }, []);

  const registerPatient = useCallback(
    async (input: PatientRegistrationInput): Promise<void> => {
      const trimmedEmail = input.email.trim().toLowerCase();
      const trimmedPhone = input.phoneNumber.trim();
      const existingLocal = loadRegisteredPatients();

      const localDuplicate = existingLocal.some(
        (p) =>
          p.email.trim().toLowerCase() === trimmedEmail ||
          p.phoneNumber.trim() === trimmedPhone
      );
      if (localDuplicate) {
        throw new Error('A patient with this email or phone number is already registered.');
      }

      // Check existing backend patients as well
      const backendPatients = await patientApi.getAll().catch(() => []);
      const backendDuplicate = backendPatients.some(
        (p) =>
          p.email.trim().toLowerCase() === trimmedEmail ||
          p.phoneNumber.trim() === trimmedPhone
      );
      if (backendDuplicate) {
        throw new Error('A patient with this email or phone number is already registered.');
      }

      // Create patient record in backend database
      let createdPatient;
      try {
        createdPatient = await patientApi.create({
          name: input.name.trim(),
          age: input.age,
          gender: input.gender,
          phoneNumber: trimmedPhone,
          email: input.email.trim(),
        });
      } catch (err) {
        throw new Error(
          extractApiErrorMessage(err, 'Could not register patient with the backend.')
        );
      }

      const newRecord: StoredRegisteredPatient = {
        ...input,
        name: input.name.trim(),
        email: input.email.trim(),
        phoneNumber: trimmedPhone,
        patientId: createdPatient.patientId,
        role: 'PATIENT',
      };

      localStorage.setItem(
        REGISTERED_PATIENTS_KEY,
        JSON.stringify([...existingLocal, newRecord])
      );
    },
    []
  );

  const logout = useCallback(() => {
    clearAuthStorage();
    setUser(null);
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const role = user?.role;
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const hasValidToken = Boolean(token && token.startsWith('eyJ') && !isTokenExpired(token));
    return {
      user,
      isAuthenticated: Boolean(user && hasValidToken),
      login,
      registerPatient,
      logout,
      isPatient: role === 'PATIENT',
      canDelete: role === 'ADMIN',
      canManageDepartments: role === 'ADMIN',
      canManageDoctors: role === 'ADMIN',
      canEditPatients: role === 'ADMIN',
      canBookAppointments: role === 'PATIENT',
      canManageMedicalRecords: role === 'ADMIN' || role === 'DOCTOR',
      canSeedDemoData: role === 'ADMIN',
    };
  }, [user, login, registerPatient, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
