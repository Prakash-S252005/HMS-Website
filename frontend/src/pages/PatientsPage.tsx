import React, { useCallback, useEffect, useState } from 'react';
import {
  Contact,
  Edit2,
  Mail,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { extractApiErrorMessage, patientApi } from '../api/api';
import type { EmergencyContact, Patient, PatientInsurance } from '../types/hms';
import { useToast } from '../components/ToastContext';
import { Modal } from '../components/ui/Modal';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { useAuth } from '../context/AuthContext';

const EMPTY_PATIENT: Patient = {
  name: '',
  age: 0,
  gender: 'Male',
  phoneNumber: '',
  email: '',
};

export const PatientsPage: React.FC = () => {
  const toast = useToast();
  const { canEditPatients, canDelete } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  // Search state
  const [searchMode, setSearchMode] = useState<'name' | 'phone'>('name');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // Patient form modal
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [patientForm, setPatientForm] = useState<Patient>(EMPTY_PATIENT);
  const [savingPatient, setSavingPatient] = useState(false);

  // Contacts & Insurance drawer
  const [drawerPatient, setDrawerPatient] = useState<Patient | null>(null);
  const [drawerTab, setDrawerTab] = useState<'contacts' | 'insurance'>('contacts');
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [insurances, setInsurances] = useState<PatientInsurance[]>([]);

  const [contactForm, setContactForm] = useState<Omit<EmergencyContact, 'patientId'>>({
    contactName: '',
    relationship: '',
    phoneNumber: '',
  });
  const [savingContact, setSavingContact] = useState(false);

  const [insuranceForm, setInsuranceForm] = useState<Omit<PatientInsurance, 'patientId'>>({
    providerName: '',
    policyNumber: '',
    expiryDate: '',
  });
  const [savingInsurance, setSavingInsurance] = useState(false);

  const fetchAllPatients = useCallback(async () => {
    setLoading(true);
    try {
      const data = await patientApi.getAll();
      setPatients(data);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to load patients'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void fetchAllPatients();
  }, [fetchAllPatients]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      void fetchAllPatients();
      return;
    }
    setIsSearching(true);
    setLoading(true);
    try {
      const results =
        searchMode === 'name'
          ? await patientApi.searchByName(trimmed)
          : await patientApi.searchByPhone(trimmed);
      setPatients(results);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Search failed'));
      setPatients([]);
    } finally {
      setLoading(false);
      setIsSearching(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    void fetchAllPatients();
  };

  const openCreateModal = () => {
    setEditingPatient(null);
    setPatientForm(EMPTY_PATIENT);
    setPatientModalOpen(true);
  };

  const openEditModal = (patient: Patient) => {
    setEditingPatient(patient);
    setPatientForm({
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
      phoneNumber: patient.phoneNumber,
      email: patient.email,
    });
    setPatientModalOpen(true);
  };

  const handleSavePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = patientForm.email.trim().toLowerCase();
    const trimmedPhone = patientForm.phoneNumber.trim();
    const duplicate = patients.some(
      (p) =>
        p.patientId !== editingPatient?.patientId &&
        (p.email.trim().toLowerCase() === trimmedEmail ||
          p.phoneNumber.trim() === trimmedPhone)
    );
    if (duplicate) {
      toast.error('A patient with this email or phone number is already registered.');
      return;
    }

    setSavingPatient(true);
    try {
      if (editingPatient?.patientId) {
        await patientApi.update(editingPatient.patientId, patientForm);
        toast.success('Patient updated successfully');
      } else {
        await patientApi.create(patientForm);
        toast.success('Patient registered successfully');
      }
      setPatientModalOpen(false);
      void fetchAllPatients();
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Could not save patient'));
    } finally {
      setSavingPatient(false);
    }
  };

  const handleDeletePatient = async (patient: Patient) => {
    if (!patient.patientId) return;
    if (!window.confirm(`Delete patient "${patient.name}"?`)) return;
    try {
      await patientApi.remove(patient.patientId);
      toast.success('Patient deleted');
      setPatients((prev) => prev.filter((p) => p.patientId !== patient.patientId));
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to delete patient'));
    }
  };

  const loadDrawerData = useCallback(
    async (patientId: number) => {
      setDrawerLoading(true);
      try {
        const [contactsData, insuranceData] = await Promise.all([
          patientApi.getContactsByPatient(patientId),
          patientApi.getInsuranceByPatient(patientId),
        ]);
        setContacts(contactsData);
        setInsurances(insuranceData);
      } catch (err) {
        toast.error(extractApiErrorMessage(err, 'Failed to load patient details'));
      } finally {
        setDrawerLoading(false);
      }
    },
    [toast]
  );

  const openDetailsDrawer = (patient: Patient, initialTab: 'contacts' | 'insurance' = 'contacts') => {
    if (!patient.patientId) return;
    setDrawerPatient(patient);
    setDrawerTab(initialTab);
    setContactForm({ contactName: '', relationship: '', phoneNumber: '' });
    setInsuranceForm({ providerName: '', policyNumber: '', expiryDate: '' });
    void loadDrawerData(patient.patientId);
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drawerPatient?.patientId) return;
    setSavingContact(true);
    try {
      const created = await patientApi.createContact({
        ...contactForm,
        patientId: drawerPatient.patientId,
      });
      setContacts((prev) => [...prev, created]);
      setContactForm({ contactName: '', relationship: '', phoneNumber: '' });
      toast.success('Emergency contact added');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to add emergency contact'));
    } finally {
      setSavingContact(false);
    }
  };

  const handleDeleteContact = async (contactId?: number) => {
    if (!contactId) return;
    try {
      await patientApi.deleteContact(contactId);
      setContacts((prev) => prev.filter((c) => c.contactId !== contactId));
      toast.success('Emergency contact removed');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to delete contact'));
    }
  };

  const handleAddInsurance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drawerPatient?.patientId) return;
    setSavingInsurance(true);
    try {
      const created = await patientApi.createInsurance({
        ...insuranceForm,
        patientId: drawerPatient.patientId,
      });
      setInsurances((prev) => [...prev, created]);
      setInsuranceForm({ providerName: '', policyNumber: '', expiryDate: '' });
      toast.success('Insurance policy added');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to add insurance policy'));
    } finally {
      setSavingInsurance(false);
    }
  };

  const handleDeleteInsurance = async (insuranceId?: number) => {
    if (!insuranceId) return;
    try {
      await patientApi.deleteInsurance(insuranceId);
      setInsurances((prev) => prev.filter((i) => i.insuranceId !== insuranceId));
      toast.success('Insurance policy removed');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to delete insurance'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={handleSearch} className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setSearchMode('name')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                searchMode === 'name'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Name
            </button>
            <button
              type="button"
              onClick={() => setSearchMode('phone')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                searchMode === 'phone'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Phone
            </button>
          </div>

          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                searchMode === 'name' ? 'Search patients by name...' : 'Search by exact phone...'
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-9 text-sm text-slate-800 outline-none transition-all focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isSearching}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50/40 hover:text-teal-800"
          >
            Search
          </button>
        </form>

        {canEditPatients && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition-all hover:bg-teal-700"
          >
            <UserPlus className="h-4 w-4" />
            Register Patient
          </button>
        )}
      </div>

      {/* Patient List */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        {loading ? (
          <LoadingSpinner label="Loading patients..." />
        ) : patients.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No patients found"
            description={
              searchQuery
                ? 'No patients matched your search criteria.'
                : 'Get started by registering your first patient.'
            }
            action={
              searchQuery ? (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Reset Search
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  Register Patient
                </button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pr-4">ID</th>
                  <th className="pb-3 pr-4">Patient Name</th>
                  <th className="pb-3 pr-4">Age / Gender</th>
                  <th className="pb-3 pr-4">Contact</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map((patient) => (
                  <tr
                    key={patient.patientId}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="py-4 pr-4 font-mono text-xs text-slate-500">
                      #{patient.patientId}
                    </td>
                    <td className="py-4 pr-4">
                      <p className="font-semibold text-slate-900">{patient.name}</p>
                    </td>
                    <td className="py-4 pr-4 text-slate-600">
                      {patient.age} yrs • {patient.gender}
                    </td>
                    <td className="py-4 pr-4">
                      <div className="space-y-0.5 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-teal-600" />
                          <span>{patient.phoneNumber}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          <span>{patient.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetailsDrawer(patient, 'contacts')}
                          className="inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-teal-50/70 px-2.5 py-1.5 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-100"
                          title="Emergency Contacts & Insurance"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Contacts & Insurance
                        </button>
                        {canEditPatients && (
                          <button
                            type="button"
                            onClick={() => openEditModal(patient)}
                            className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                            title="Edit patient"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void handleDeletePatient(patient)}
                            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            title="Delete patient"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Patient Modal */}
      <Modal
        open={patientModalOpen}
        onClose={() => setPatientModalOpen(false)}
        title={editingPatient ? 'Edit Patient' : 'Register New Patient'}
        subtitle="Enter patient demographic and contact details."
      >
        <form onSubmit={handleSavePatient} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Full Name</label>
            <input
              type="text"
              required
              value={patientForm.name}
              onChange={(e) => setPatientForm({ ...patientForm, name: e.target.value })}
              placeholder="e.g., Sarah Jenkins"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Age</label>
              <input
                type="number"
                min={0}
                required
                value={patientForm.age}
                onChange={(e) =>
                  setPatientForm({ ...patientForm, age: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Gender</label>
              <select
                value={patientForm.gender}
                onChange={(e) => setPatientForm({ ...patientForm, gender: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Phone Number
              </label>
              <input
                type="text"
                required
                value={patientForm.phoneNumber}
                onChange={(e) =>
                  setPatientForm({ ...patientForm, phoneNumber: e.target.value })
                }
                placeholder="e.g., 555-0192"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                required
                value={patientForm.email}
                onChange={(e) => setPatientForm({ ...patientForm, email: e.target.value })}
                placeholder="sarah@example.com"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setPatientModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPatient}
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-60"
            >
              {savingPatient ? 'Saving...' : editingPatient ? 'Save Changes' : 'Register Patient'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Emergency Contacts & Insurance Slide-over Drawer */}
      {drawerPatient && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-slate-900/40 backdrop-blur-xs"
          onClick={() => setDrawerPatient(null)}
        >
          <div
            className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                  Patient Profile #{drawerPatient.patientId}
                </p>
                <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                  {drawerPatient.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {drawerPatient.phoneNumber} • {drawerPatient.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerPatient(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-slate-100 px-6 pt-3">
              <button
                type="button"
                onClick={() => setDrawerTab('contacts')}
                className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${
                  drawerTab === 'contacts'
                    ? 'border-teal-600 text-teal-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Contact className="h-4 w-4" />
                Emergency Contacts ({contacts.length})
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('insurance')}
                className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${
                  drawerTab === 'insurance'
                    ? 'border-teal-600 text-teal-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Insurance ({insurances.length})
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {drawerLoading ? (
                <LoadingSpinner label="Loading patient records..." />
              ) : drawerTab === 'contacts' ? (
                <>
                  {canEditPatients && (
                    <form
                      onSubmit={handleAddContact}
                      className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
                    >
                    <h4 className="text-sm font-semibold text-slate-800">
                      Add Emergency Contact
                    </h4>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        placeholder="Contact Name"
                        value={contactForm.contactName}
                        onChange={(e) =>
                          setContactForm({ ...contactForm, contactName: e.target.value })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Relationship"
                        value={contactForm.relationship}
                        onChange={(e) =>
                          setContactForm({ ...contactForm, relationship: e.target.value })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Phone Number"
                        value={contactForm.phoneNumber}
                        onChange={(e) =>
                          setContactForm({ ...contactForm, phoneNumber: e.target.value })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingContact}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {savingContact ? 'Adding...' : 'Add Contact'}
                      </button>
                    </div>
                  </form>
                  )}

                  {contacts.length === 0 ? (
                    <EmptyState
                      icon={Contact}
                      title="No emergency contacts"
                      description="Add an emergency contact for this patient above."
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {contacts.map((c) => (
                        <div
                          key={c.contactId}
                          className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">{c.contactName}</p>
                            <p className="text-xs text-slate-500">
                              {c.relationship} • {c.phoneNumber}
                            </p>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteContact(c.contactId)}
                              className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete contact"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  {canEditPatients && (
                    <form
                      onSubmit={handleAddInsurance}
                      className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
                    >
                    <h4 className="text-sm font-semibold text-slate-800">
                      Add Insurance Policy
                    </h4>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        placeholder="Provider Name"
                        value={insuranceForm.providerName}
                        onChange={(e) =>
                          setInsuranceForm({ ...insuranceForm, providerName: e.target.value })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Policy Number"
                        value={insuranceForm.policyNumber}
                        onChange={(e) =>
                          setInsuranceForm({ ...insuranceForm, policyNumber: e.target.value })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                      />
                      <input
                        type="date"
                        required
                        value={insuranceForm.expiryDate}
                        onChange={(e) =>
                          setInsuranceForm({ ...insuranceForm, expiryDate: e.target.value })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingInsurance}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {savingInsurance ? 'Adding...' : 'Add Policy'}
                      </button>
                    </div>
                  </form>
                  )}

                  {insurances.length === 0 ? (
                    <EmptyState
                      icon={ShieldCheck}
                      title="No insurance policies"
                      description="Add an insurance policy for this patient above."
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {insurances.map((ins) => (
                        <div
                          key={ins.insuranceId}
                          className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">{ins.providerName}</p>
                            <p className="text-xs text-slate-500">
                              Policy: {ins.policyNumber} • Expires: {ins.expiryDate}
                            </p>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteInsurance(ins.insuranceId)}
                              className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete insurance"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
