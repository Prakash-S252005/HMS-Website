import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CalendarDays,
  Edit2,
  MapPin,
  Phone,
  Plus,
  Search,
  Stethoscope,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { doctorApi, extractApiErrorMessage } from '../api/api';
import type { Department, Doctor, DoctorAvailability } from '../types/hms';
import { useToast } from '../components/ToastContext';
import { Modal } from '../components/ui/Modal';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { REGISTERED_DOCTORS_KEY, useAuth } from '../context/AuthContext';
import {
  formatShiftRange,
  getAvailabilityShift,
  getTodayDateString,
  removeAvailabilityShift,
  saveAvailabilityShift,
} from '../utils/availability';

type TabKey = 'doctors' | 'departments' | 'availability';

export const DoctorsPage: React.FC = () => {
  const toast = useToast();
  const { canManageDoctors, canManageDepartments, canDelete } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('doctors');

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [availabilities, setAvailabilities] = useState<DoctorAvailability[]>([]);
  const [loading, setLoading] = useState(true);

  // Doctor filters
  const [filterMode, setFilterMode] = useState<'name' | 'specialization'>('name');
  const [searchText, setSearchText] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('');

interface DoctorFormState {
  name: string;
  qualification: string;
  specialization: string;
  phoneNumber: string;
  consultationFee: string;
  departmentId: string;
}

const EMPTY_DOCTOR_FORM: DoctorFormState = {
  name: '',
  qualification: '',
  specialization: '',
  phoneNumber: '',
  consultationFee: '',
  departmentId: '',
};

function formatDoctorDisplay(name: string): string {
  const trimmed = name.trim();
  return /^dr\.?\s+/i.test(trimmed) ? trimmed : `Dr. ${trimmed}`;
}
  // Doctor modal
  const [doctorModalOpen, setDoctorModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [doctorForm, setDoctorForm] = useState<DoctorFormState>(EMPTY_DOCTOR_FORM);
  const [doctorEmail, setDoctorEmail] = useState('');
  const [doctorPassword, setDoctorPassword] = useState('');
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptLocation, setNewDeptLocation] = useState('');
  const [savingDoctor, setSavingDoctor] = useState(false);

  // Department modal
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deptForm, setDeptForm] = useState<Department>({
    departmentName: '',
    location: '',
  });
  const [savingDept, setSavingDept] = useState(false);

  // Department doctors viewer modal
  const [deptDoctorsModal, setDeptDoctorsModal] = useState<{
    dept: Department;
    list: Doctor[];
    loading: boolean;
  } | null>(null);

  // Availability filter & form
  const [availDoctorFilter, setAvailDoctorFilter] = useState<string>('');
  const [availForm, setAvailForm] = useState<DoctorAvailability>({
    doctorId: 0,
    availabilityDate: '',
  });
  const [availStartTime, setAvailStartTime] = useState('09:00');
  const [availEndTime, setAvailEndTime] = useState('17:00');
  const [savingAvail, setSavingAvail] = useState(false);
  const todayDate = getTodayDateString();

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [docs, depts, avails] = await Promise.all([
        doctorApi.getAllDoctors(),
        doctorApi.getAllDepartments(),
        doctorApi.getAllAvailability(),
      ]);
      setDoctors(docs);
      setDepartments(depts);
      setAvailabilities(avails);
      if (docs.length > 0 && docs[0].doctorId) {
        setAvailForm((prev) =>
          prev.doctorId === 0 ? { ...prev, doctorId: docs[0].doctorId! } : prev
        );
      }
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to load doctors & departments'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const deptNameById = (id: number) =>
    departments.find((d) => d.departmentId === id)?.departmentName ?? `Dept #${id}`;

  const doctorNameById = (id: number) => {
    const doc = doctors.find((d) => d.doctorId === id);
    return doc ? formatDoctorDisplay(doc.name) : `Doctor #${id}`;
  };

  // Doctor filtering
  const handleDoctorSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchText.trim();
    if (!trimmed) {
      setSelectedDeptFilter('');
      void loadAll();
      return;
    }
    setLoading(true);
    try {
      const data =
        filterMode === 'name'
          ? await doctorApi.searchDoctorsByName(trimmed)
          : await doctorApi.getDoctorsBySpecialization(trimmed);
      setDoctors(data);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Doctor search failed'));
      setDoctors([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDepartmentFilterChange = async (deptIdStr: string) => {
    setSelectedDeptFilter(deptIdStr);
    setSearchText('');
    setLoading(true);
    try {
      if (!deptIdStr) {
        const docs = await doctorApi.getAllDoctors();
        setDoctors(docs);
      } else {
        const docs = await doctorApi.getDoctorsByDepartment(Number(deptIdStr));
        setDoctors(docs);
      }
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to filter by department'));
    } finally {
      setLoading(false);
    }
  };

  const openAddDoctor = () => {
    setEditingDoctor(null);
    setDoctorForm(EMPTY_DOCTOR_FORM);
    setDoctorEmail('');
    setDoctorPassword('');
    setNewDeptName('');
    setNewDeptLocation('');
    setDoctorModalOpen(true);
  };

  const openEditDoctor = (doc: Doctor) => {
    setEditingDoctor(doc);
    const qualMatch = doc.name.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
    setDoctorForm({
      name: qualMatch ? qualMatch[1].trim() : doc.name,
      qualification: qualMatch ? qualMatch[2].trim() : '',
      specialization: doc.specialization,
      phoneNumber: doc.phoneNumber,
      consultationFee: String(doc.consultationFee ?? ''),
      departmentId: doc.departmentId ? String(doc.departmentId) : '',
    });
    setNewDeptName('');
    setNewDeptLocation('');
    setDoctorModalOpen(true);
  };

  const handleSaveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    const fee = Number(doctorForm.consultationFee);
    if (!doctorForm.consultationFee || Number.isNaN(fee) || fee <= 0) {
      toast.error('Please enter a valid positive consultation fee.');
      return;
    }
    if (!doctorForm.departmentId) {
      toast.error('Please select a department.');
      return;
    }
    if (
      doctorForm.departmentId === '__new__' &&
      (!newDeptName.trim() || !newDeptLocation.trim())
    ) {
      toast.error('Please enter both the new department name and location.');
      return;
    }
    if (
      doctorForm.departmentId === '__new__' &&
      departments.some(
        (d) => d.departmentName.trim().toLowerCase() === newDeptName.trim().toLowerCase()
      )
    ) {
      toast.error('A department with this name already exists.');
      return;
    }

    const trimmedPhone = doctorForm.phoneNumber.trim();
    if (
      doctors.some(
        (d) =>
          d.doctorId !== editingDoctor?.doctorId &&
          d.phoneNumber.trim() === trimmedPhone
      )
    ) {
      toast.error('A doctor with this phone number already exists.');
      return;
    }

    if (!editingDoctor && doctorEmail.trim()) {
      try {
        const raw = localStorage.getItem(REGISTERED_DOCTORS_KEY);
        const existingDocs = raw
          ? (JSON.parse(raw) as Array<{ email: string }>)
          : [];
        if (
          existingDocs.some(
            (d) => d.email.trim().toLowerCase() === doctorEmail.trim().toLowerCase()
          )
        ) {
          toast.error('A doctor with this login email already exists.');
          return;
        }
      } catch {
        // Ignore parse error
      }
    }

    const formattedName = doctorForm.qualification.trim()
      ? `${doctorForm.name.trim()} (${doctorForm.qualification.trim()})`
      : doctorForm.name.trim();

    setSavingDoctor(true);
    try {
      let resolvedDepartmentId = Number(doctorForm.departmentId);
      if (doctorForm.departmentId === '__new__') {
        const createdDept = await doctorApi.createDepartment({
          departmentName: newDeptName.trim(),
          location: newDeptLocation.trim(),
        });
        if (!createdDept.departmentId) {
          throw new Error('Department created without a valid departmentId.');
        }
        resolvedDepartmentId = createdDept.departmentId;
      }

      const payload: Doctor = {
        name: formattedName,
        specialization: doctorForm.specialization.trim(),
        phoneNumber: doctorForm.phoneNumber.trim(),
        consultationFee: fee,
        departmentId: resolvedDepartmentId,
      };

      if (editingDoctor?.doctorId) {
        await doctorApi.updateDoctor(editingDoctor.doctorId, payload);
        toast.success('Doctor updated');
      } else {
        await doctorApi.createDoctor(payload);
        if (doctorEmail.trim() && doctorPassword) {
          try {
            const raw = localStorage.getItem(REGISTERED_DOCTORS_KEY);
            const existing = raw
              ? (JSON.parse(raw) as Array<{
                  name: string;
                  email: string;
                  password: string;
                  role: 'DOCTOR';
                }>)
              : [];
            const filtered = existing.filter(
              (d) => d.email.trim().toLowerCase() !== doctorEmail.trim().toLowerCase()
            );
            localStorage.setItem(
              REGISTERED_DOCTORS_KEY,
              JSON.stringify([
                ...filtered,
                {
                  name: formattedName,
                  email: doctorEmail.trim(),
                  password: doctorPassword,
                  role: 'DOCTOR',
                },
              ])
            );
          } catch {
            // Ignore localStorage parse error
          }
          toast.success('Doctor added & login credentials saved');
        } else {
          toast.success('Doctor added');
        }
      }
      setDoctorModalOpen(false);
      void loadAll();
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to save doctor'));
    } finally {
      setSavingDoctor(false);
    }
  };

  const handleDeleteDoctor = async (doc: Doctor) => {
    if (!doc.doctorId) return;
    if (!window.confirm(`Remove Dr. ${doc.name}?`)) return;
    try {
      await doctorApi.deleteDoctor(doc.doctorId);
      toast.success('Doctor deleted');
      setDoctors((prev) => prev.filter((d) => d.doctorId !== doc.doctorId));
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to delete doctor'));
    }
  };

  // Departments
  const openAddDept = () => {
    setEditingDept(null);
    setDeptForm({ departmentName: '', location: '' });
    setDeptModalOpen(true);
  };

  const openEditDept = (dept: Department) => {
    setEditingDept(dept);
    setDeptForm({ departmentName: dept.departmentName, location: dept.location });
    setDeptModalOpen(true);
  };

  const handleSaveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = deptForm.departmentName.trim().toLowerCase();
    const duplicate = departments.some(
      (d) =>
        d.departmentId !== editingDept?.departmentId &&
        d.departmentName.trim().toLowerCase() === trimmedName
    );
    if (duplicate) {
      toast.error('A department with this name already exists.');
      return;
    }

    setSavingDept(true);
    try {
      if (editingDept?.departmentId) {
        await doctorApi.updateDepartment(editingDept.departmentId, deptForm);
        toast.success('Department updated');
      } else {
        await doctorApi.createDepartment(deptForm);
        toast.success('Department created');
      }
      setDeptModalOpen(false);
      void loadAll();
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to save department'));
    } finally {
      setSavingDept(false);
    }
  };

  const handleDeleteDept = async (dept: Department) => {
    if (!dept.departmentId) return;
    if (!window.confirm(`Delete department "${dept.departmentName}"?`)) return;
    try {
      await doctorApi.deleteDepartment(dept.departmentId);
      toast.success('Department deleted');
      setDepartments((prev) => prev.filter((d) => d.departmentId !== dept.departmentId));
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to delete department'));
    }
  };

  const handleViewDeptDoctors = async (dept: Department) => {
    if (!dept.departmentId) return;
    setDeptDoctorsModal({ dept, list: [], loading: true });
    try {
      const list = await doctorApi.getDepartmentDoctors(dept.departmentId);
      setDeptDoctorsModal({ dept, list, loading: false });
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to load department doctors'));
      setDeptDoctorsModal(null);
    }
  };

  // Availability
  const handleAvailFilterChange = async (doctorIdStr: string) => {
    setAvailDoctorFilter(doctorIdStr);
    setLoading(true);
    try {
      const data = doctorIdStr
        ? await doctorApi.getAvailabilityByDoctor(Number(doctorIdStr))
        : await doctorApi.getAllAvailability();
      setAvailabilities(data);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to load availability'));
    } finally {
      setLoading(false);
    }
  };

  const handleAddAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!availForm.doctorId || !availForm.availabilityDate) {
      toast.error('Please select a doctor and availability date.');
      return;
    }
    if (availForm.availabilityDate < todayDate) {
      toast.error('Availability date cannot be in the past. Please choose today or a future date.');
      return;
    }
    if (!availStartTime || !availEndTime || availEndTime <= availStartTime) {
      toast.error('End time must be later than start time.');
      return;
    }
    setSavingAvail(true);
    try {
      const created = await doctorApi.createAvailability(availForm);
      saveAvailabilityShift({
        doctorId: availForm.doctorId,
        availabilityDate: availForm.availabilityDate,
        startTime: availStartTime,
        endTime: availEndTime,
      });
      setAvailabilities((prev) => [...prev, created]);
      setAvailForm((prev) => ({ ...prev, availabilityDate: '' }));
      toast.success('Availability slot added');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to add availability'));
    } finally {
      setSavingAvail(false);
    }
  };

  const handleDeleteAvailability = async (id?: number) => {
    if (!id) return;
    const target = availabilities.find((a) => a.availabilityId === id);
    try {
      await doctorApi.deleteAvailability(id);
      if (target) {
        removeAvailabilityShift(target.doctorId, target.availabilityDate);
      }
      setAvailabilities((prev) => prev.filter((a) => a.availabilityId !== id));
      toast.success('Availability removed');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to delete availability'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'doctors' as const, label: 'Doctors', icon: Stethoscope },
            { key: 'departments' as const, label: 'Departments', icon: Building2 },
            { key: 'availability' as const, label: 'Doctor Availability', icon: CalendarDays },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-teal-600 text-white shadow-sm shadow-teal-600/20'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'doctors' && canManageDoctors && (
          <button
            type="button"
            onClick={openAddDoctor}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Add Doctor
          </button>
        )}
        {activeTab === 'departments' && canManageDepartments && (
          <button
            type="button"
            onClick={openAddDept}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Add Department
          </button>
        )}
      </div>

      {/* TAB 1: DOCTORS */}
      {activeTab === 'doctors' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
            <form onSubmit={handleDoctorSearch} className="flex flex-1 flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setFilterMode('name')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    filterMode === 'name'
                      ? 'bg-white text-teal-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Name
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('specialization')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    filterMode === 'specialization'
                      ? 'bg-white text-teal-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Specialization
                </button>
              </div>
              <div className="relative min-w-[200px] flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={
                    filterMode === 'name'
                      ? 'Search doctor name...'
                      : 'e.g., Cardiology...'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm outline-none focus:border-teal-500 focus:bg-white"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchText('');
                      void loadAll();
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50/40"
              >
                Search
              </button>
            </form>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Department:</span>
              <select
                value={selectedDeptFilter}
                onChange={(e) => void handleDepartmentFilterChange(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-teal-500"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.departmentName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {!editingDoctor && (
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Login Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="off"
                  value={doctorEmail}
                  onChange={(e) => setDoctorEmail(e.target.value)}
                  placeholder="doctor@medcare.hms"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Initial Password
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  autoComplete="new-password"
                  value={doctorPassword}
                  onChange={(e) => setDoctorPassword(e.target.value)}
                  placeholder="Create password"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            {loading ? (
              <LoadingSpinner label="Loading doctors..." />
            ) : doctors.length === 0 ? (
              <EmptyState
                icon={Stethoscope}
                title="No doctors found"
                description="Add a doctor or adjust your search/department filter."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {doctors.map((doc) => (
                  <div
                    key={doc.doctorId}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 transition-all hover:border-teal-200 hover:bg-white hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                            {doc.specialization}
                          </span>
                          <h4 className="mt-2 text-base font-bold text-slate-900">
                            {formatDoctorDisplay(doc.name)}
                          </h4>
                          <p className="text-xs font-medium text-slate-500">
                            {deptNameById(doc.departmentId)}
                          </p>
                        </div>
                        <span className="rounded-xl bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                          ₹{doc.consultationFee}
                        </span>
                      </div>
                      <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-600">
                        <Phone className="h-3.5 w-3.5 text-teal-600" />
                        <span>{doc.phoneNumber}</span>
                      </div>
                    </div>

                    {(canManageDoctors || canDelete) && (
                      <div className="mt-4 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-3">
                        {canManageDoctors && (
                          <button
                            type="button"
                            onClick={() => openEditDoctor(doc)}
                            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="Edit doctor"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteDoctor(doc)}
                            className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete doctor"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DEPARTMENTS */}
      {activeTab === 'departments' && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          {loading ? (
            <LoadingSpinner label="Loading departments..." />
          ) : departments.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No departments yet"
              description="Create hospital departments to organize your medical staff."
              action={
                <button
                  type="button"
                  onClick={openAddDept}
                  className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  Add Department
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {departments.map((dept) => (
                <div
                  key={dept.departmentId}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 transition-all hover:border-teal-200 hover:bg-white hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900">{dept.departmentName}</h4>
                        <p className="flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="h-3 w-3" />
                          {dept.location}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => void handleViewDeptDoctors(dept)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100"
                    >
                      <Users className="h-3.5 w-3.5" />
                      View Doctors
                    </button>
                    <div className="flex items-center gap-1">
                      {canManageDepartments && (
                        <button
                          type="button"
                          onClick={() => openEditDept(dept)}
                          className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteDept(dept)}
                          className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DOCTOR AVAILABILITY */}
      {activeTab === 'availability' && (
        <div className={`grid grid-cols-1 gap-6 ${canManageDoctors ? 'lg:grid-cols-3' : ''}`}>
          {canManageDoctors && (
            <form
              onSubmit={handleAddAvailability}
              className="h-fit space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
            >
            <h4 className="text-base font-semibold text-slate-900">Add Availability Slot</h4>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Doctor</label>
              <select
                required
                value={availForm.doctorId}
                onChange={(e) =>
                  setAvailForm({ ...availForm, doctorId: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              >
                <option value={0} disabled>
                  Select a doctor
                </option>
                {doctors.map((d) => (
                  <option key={d.doctorId} value={d.doctorId}>
                    Dr. {d.name} ({d.specialization})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Date</label>
              <input
                type="date"
                required
                min={todayDate}
                value={availForm.availabilityDate}
                onChange={(e) =>
                  setAvailForm({ ...availForm, availabilityDate: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  From Time
                </label>
                <input
                  type="time"
                  required
                  value={availStartTime}
                  onChange={(e) => setAvailStartTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  To Time
                </label>
                <input
                  type="time"
                  required
                  value={availEndTime}
                  onChange={(e) => setAvailEndTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingAvail || doctors.length === 0}
              className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-60"
            >
              {savingAvail ? 'Saving...' : 'Add Availability'}
            </button>
          </form>
          )}

          <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-base font-semibold text-slate-900">Scheduled Dates</h4>
              <select
                value={availDoctorFilter}
                onChange={(e) => void handleAvailFilterChange(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-teal-500"
              >
                <option value="">All Doctors</option>
                {doctors.map((d) => (
                  <option key={d.doctorId} value={d.doctorId}>
                    Dr. {d.name}
                  </option>
                ))}
              </select>
            </div>

            {loading ? (
              <LoadingSpinner label="Loading availability..." />
            ) : availabilities.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No availability slots"
                description="Add an available date for a doctor using the form."
              />
            ) : (
              <div className="space-y-2.5">
                {availabilities.map((slot) => {
                  const isPast = slot.availabilityDate < todayDate;
                  const shift = getAvailabilityShift(slot.doctorId, slot.availabilityDate);
                  return (
                    <div
                      key={slot.availabilityId}
                      className={`flex items-center justify-between rounded-2xl border border-slate-200/80 px-4 py-3 ${
                        isPast ? 'bg-slate-100/60 opacity-60' : 'bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                          <CalendarDays className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900">
                              {doctorNameById(slot.doctorId)}
                            </p>
                            {isPast && (
                              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                Past
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            {slot.availabilityDate}
                            {shift && (
                              <span className="ml-2 font-semibold text-teal-700">
                                • {formatShiftRange(shift.startTime, shift.endTime)}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteAvailability(slot.availabilityId)}
                          className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Remove slot"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Doctor Modal */}
      <Modal
        open={doctorModalOpen}
        onClose={() => setDoctorModalOpen(false)}
        title={editingDoctor ? 'Edit Doctor' : 'Add New Doctor'}
      >
        <form onSubmit={handleSaveDoctor} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Name</label>
              <input
                type="text"
                required
                value={doctorForm.name}
                onChange={(e) => setDoctorForm({ ...doctorForm, name: e.target.value })}
                placeholder="e.g., Dr. Harish R"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Qualification
              </label>
              <input
                type="text"
                value={doctorForm.qualification}
                onChange={(e) =>
                  setDoctorForm({ ...doctorForm, qualification: e.target.value })
                }
                placeholder="e.g., MBBS, MD"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Specialization
              </label>
              <input
                type="text"
                required
                value={doctorForm.specialization}
                onChange={(e) =>
                  setDoctorForm({ ...doctorForm, specialization: e.target.value })
                }
                placeholder="e.g., Interventional Cardiologist"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Phone Number
              </label>
              <input
                type="text"
                required
                value={doctorForm.phoneNumber}
                onChange={(e) =>
                  setDoctorForm({ ...doctorForm, phoneNumber: e.target.value })
                }
                placeholder="e.g., 555-0144"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Consultation Fee (₹)
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                value={doctorForm.consultationFee}
                onChange={(e) => {
                  const digitsOnly = e.target.value
                    .replace(/\D/g, '')
                    .replace(/^0+(?=\d)/, '');
                  setDoctorForm({ ...doctorForm, consultationFee: digitsOnly });
                }}
                placeholder="e.g., 500"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Department
              </label>
              <select
                required
                value={doctorForm.departmentId}
                onChange={(e) =>
                  setDoctorForm({ ...doctorForm, departmentId: e.target.value })
                }
                className={`w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 ${
                  doctorForm.departmentId === '' ? 'text-slate-400' : 'text-slate-900'
                }`}
              >
                <option value="" disabled>
                  Select a department
                </option>
                {departments.map((d) => (
                  <option key={d.departmentId} value={d.departmentId} className="text-slate-900">
                    {d.departmentName}
                  </option>
                ))}
                <option value="__new__" className="font-semibold text-teal-700">
                  + Add New Department
                </option>
              </select>
            </div>
          </div>
          {doctorForm.departmentId === '__new__' && (
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-teal-200/80 bg-teal-50/40 p-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  New Department Name
                </label>
                <input
                  type="text"
                  required
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="e.g., Endocrinology"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Location
                </label>
                <input
                  type="text"
                  required
                  value={newDeptLocation}
                  onChange={(e) => setNewDeptLocation(e.target.value)}
                  placeholder="e.g., Block B - Floor 3"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>
            </div>
          )}
          {!editingDoctor && (
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Login Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="off"
                  value={doctorEmail}
                  onChange={(e) => setDoctorEmail(e.target.value)}
                  placeholder="doctor@medcare.hms"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Initial Password
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  autoComplete="new-password"
                  value={doctorPassword}
                  onChange={(e) => setDoctorPassword(e.target.value)}
                  placeholder="Create password"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setDoctorModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingDoctor}
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {savingDoctor ? 'Saving...' : editingDoctor ? 'Save Changes' : 'Add Doctor'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Department Modal */}
      <Modal
        open={deptModalOpen}
        onClose={() => setDeptModalOpen(false)}
        title={editingDept ? 'Edit Department' : 'Add Department'}
      >
        <form onSubmit={handleSaveDept} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Department Name
            </label>
            <input
              type="text"
              required
              value={deptForm.departmentName}
              onChange={(e) =>
                setDeptForm({ ...deptForm, departmentName: e.target.value })
              }
              placeholder="e.g., Cardiology"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Location
            </label>
            <input
              type="text"
              required
              value={deptForm.location}
              onChange={(e) => setDeptForm({ ...deptForm, location: e.target.value })}
              placeholder="e.g., Wing B, 3rd Floor"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setDeptModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingDept}
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {savingDept ? 'Saving...' : editingDept ? 'Save Changes' : 'Add Department'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Department Doctors Modal */}
      <Modal
        open={Boolean(deptDoctorsModal)}
        onClose={() => setDeptDoctorsModal(null)}
        title={deptDoctorsModal ? `${deptDoctorsModal.dept.departmentName} Doctors` : ''}
        subtitle={deptDoctorsModal?.dept.location}
      >
        {deptDoctorsModal?.loading ? (
          <LoadingSpinner label="Loading department doctors..." />
        ) : deptDoctorsModal?.list.length === 0 ? (
          <EmptyState
            icon={Stethoscope}
            title="No doctors assigned"
            description="No doctors are currently assigned to this department."
          />
        ) : (
          <div className="space-y-2.5">
            {deptDoctorsModal?.list.map((d) => (
              <div
                key={d.doctorId}
                className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5"
              >
                <div>
                  <p className="font-semibold text-slate-900">{formatDoctorDisplay(d.name)}</p>
                  <p className="text-xs text-slate-500">
                    {d.specialization} • {d.phoneNumber}
                  </p>
                </div>
                <span className="rounded-xl bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  ₹{d.consultationFee}
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};
