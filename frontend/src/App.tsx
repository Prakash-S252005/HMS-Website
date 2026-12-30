import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/ToastContext';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { DashboardPage } from './pages/DashboardPage';
import { PatientsPage } from './pages/PatientsPage';
import { DoctorsPage } from './pages/DoctorsPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { MedicalRecordsPage } from './pages/MedicalRecordsPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

const StaffOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isPatient } = useAuth();
  if (isPatient) {
    return <Navigate to="/appointments" replace />;
  }
  return <>{children}</>;
};

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route
                index
                element={
                  <StaffOnlyRoute>
                    <DashboardPage />
                  </StaffOnlyRoute>
                }
              />
              <Route
                path="patients"
                element={
                  <StaffOnlyRoute>
                    <PatientsPage />
                  </StaffOnlyRoute>
                }
              />
              <Route
                path="doctors"
                element={
                  <StaffOnlyRoute>
                    <DoctorsPage />
                  </StaffOnlyRoute>
                }
              />
              <Route path="appointments" element={<AppointmentsPage />} />
              <Route path="medical-records" element={<MedicalRecordsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
