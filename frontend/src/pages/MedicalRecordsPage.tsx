import React, { useCallback, useEffect, useState } from 'react';
import {
  ClipboardList,
  FileHeart,
  Pill,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  appointmentApi,
  doctorApi,
  extractApiErrorMessage,
  medicalRecordApi,
  patientApi,
} from '../api/api';
import type {
  Appointment,
  Doctor,
  MedicalRecord,
  Patient,
  Prescription,
  PrescriptionMedicine,
} from '../types/hms';
import { useToast } from '../components/ToastContext';
import { Modal } from '../components/ui/Modal';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { useAuth } from '../context/AuthContext';

export const MedicalRecordsPage: React.FC = () => {
  const toast = useToast();
  const { user, isPatient, canManageMedicalRecords, canDelete } = useAuth();
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [patientFilter, setPatientFilter] = useState<string>('');

  // Create Medical Record Modal
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [recordForm, setRecordForm] = useState<MedicalRecord>({
    appointmentId: 0,
    patientId: 0,
    doctorId: 0,
    diagnosis: '',
    treatmentNotes: '',
  });
  const [savingRecord, setSavingRecord] = useState(false);

  // Prescriptions & Medicines Drawer/Modal
  const [activeRecord, setActiveRecord] = useState<MedicalRecord | null>(null);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [medicinesByRx, setMedicinesByRx] = useState<Record<number, PrescriptionMedicine[]>>({});
  const [rxLoading, setRxLoading] = useState(false);

  const [rxForm, setRxForm] = useState({
    prescribedDate: new Date().toISOString().slice(0, 10),
    instructions: '',
  });
  const [savingRx, setSavingRx] = useState(false);

  const [medFormByRx, setMedFormByRx] = useState<
    Record<number, { medicineName: string; dosage: string }>
  >({});

  const loadBaseData = useCallback(async () => {
    setLoading(true);
    try {
      const [pats, docs, appts] = await Promise.all([
        patientApi.getAll(),
        doctorApi.getAllDoctors(),
        appointmentApi.getAll(),
      ]);
      setPatients(pats);
      setDoctors(docs);
      setAppointments(appts);

      if (isPatient) {
        const resolvedId =
          user?.patientId ??
          pats.find((p) => p.email.toLowerCase() === (user?.email ?? '').toLowerCase())?.patientId;
        if (resolvedId) {
          const ownRecs = await medicalRecordApi.getRecordsByPatient(resolvedId);
          setRecords(ownRecs);
        } else {
          setRecords([]);
        }
      } else {
        const recs = await medicalRecordApi.getAllRecords();
        setRecords(recs);
      }
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to load medical records'));
    } finally {
      setLoading(false);
    }
  }, [isPatient, toast, user?.email, user?.patientId]);

  useEffect(() => {
    void loadBaseData();
  }, [loadBaseData]);

  const patientName = (id: number) =>
    patients.find((p) => p.patientId === id)?.name ?? `Patient #${id}`;

  const doctorName = (id: number) => {
    const doc = doctors.find((d) => d.doctorId === id);
    return doc ? `Dr. ${doc.name}` : `Doctor #${id}`;
  };

  const handlePatientFilter = async (patientIdStr: string) => {
    setPatientFilter(patientIdStr);
    setLoading(true);
    try {
      const data = patientIdStr
        ? await medicalRecordApi.getRecordsByPatient(Number(patientIdStr))
        : await medicalRecordApi.getAllRecords();
      setRecords(data);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to filter medical records'));
    } finally {
      setLoading(false);
    }
  };

  const openCreateRecordModal = () => {
    const firstAppt = appointments[0];
    setRecordForm({
      appointmentId: firstAppt?.appointmentId ?? 0,
      patientId: firstAppt?.patientId ?? patients[0]?.patientId ?? 0,
      doctorId: firstAppt?.doctorId ?? doctors[0]?.doctorId ?? 0,
      diagnosis: '',
      treatmentNotes: '',
    });
    setRecordModalOpen(true);
  };

  const handleAppointmentSelect = (appointmentId: number) => {
    const appt = appointments.find((a) => a.appointmentId === appointmentId);
    setRecordForm((prev) => ({
      ...prev,
      appointmentId,
      patientId: appt?.patientId ?? prev.patientId,
      doctorId: appt?.doctorId ?? prev.doctorId,
    }));
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRecord(true);
    try {
      const created = await medicalRecordApi.createRecord(recordForm);
      setRecords((prev) => [created, ...prev]);
      setRecordModalOpen(false);
      toast.success('Medical record created');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to create medical record'));
    } finally {
      setSavingRecord(false);
    }
  };

  const handleDeleteRecord = async (recordId?: number) => {
    if (!recordId) return;
    if (!window.confirm(`Delete medical record #${recordId}?`)) return;
    try {
      await medicalRecordApi.deleteRecord(recordId);
      setRecords((prev) => prev.filter((r) => r.recordId !== recordId));
      toast.success('Medical record deleted');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to delete medical record'));
    }
  };

  const openPrescriptionsModal = async (record: MedicalRecord) => {
    if (!record.recordId) return;
    setActiveRecord(record);
    setRxLoading(true);
    try {
      const rxList = await medicalRecordApi.getPrescriptionsByRecord(record.recordId);
      setPrescriptions(rxList);
      const medEntries = await Promise.all(
        rxList
          .filter((rx) => rx.prescriptionId != null)
          .map(async (rx) => {
            const meds = await medicalRecordApi.getMedicinesByPrescription(
              rx.prescriptionId!
            );
            return [rx.prescriptionId!, meds] as const;
          })
      );
      const map: Record<number, PrescriptionMedicine[]> = {};
      medEntries.forEach(([id, meds]) => {
        map[id] = meds;
      });
      setMedicinesByRx(map);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to load prescriptions'));
    } finally {
      setRxLoading(false);
    }
  };

  const handleAddPrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRecord?.recordId) return;
    setSavingRx(true);
    try {
      const created = await medicalRecordApi.createPrescription({
        recordId: activeRecord.recordId,
        prescribedDate: rxForm.prescribedDate,
        instructions: rxForm.instructions,
      });
      setPrescriptions((prev) => [...prev, created]);
      if (created.prescriptionId) {
        setMedicinesByRx((prev) => ({ ...prev, [created.prescriptionId!]: [] }));
      }
      setRxForm({
        prescribedDate: new Date().toISOString().slice(0, 10),
        instructions: '',
      });
      toast.success('Prescription added');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to create prescription'));
    } finally {
      setSavingRx(false);
    }
  };

  const handleAddMedicine = async (e: React.FormEvent, prescriptionId: number) => {
    e.preventDefault();
    const form = medFormByRx[prescriptionId];
    if (!form?.medicineName?.trim() || !form?.dosage?.trim()) return;
    try {
      const created = await medicalRecordApi.addMedicine({
        prescriptionId,
        medicineName: form.medicineName.trim(),
        dosage: form.dosage.trim(),
      });
      setMedicinesByRx((prev) => ({
        ...prev,
        [prescriptionId]: [...(prev[prescriptionId] ?? []), created],
      }));
      setMedFormByRx((prev) => ({
        ...prev,
        [prescriptionId]: { medicineName: '', dosage: '' },
      }));
      toast.success('Medicine added to prescription');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to add medicine'));
    }
  };

  const handleDeleteMedicine = async (prescriptionId: number, medicineId?: number) => {
    if (!medicineId) return;
    try {
      await medicalRecordApi.deleteMedicine(medicineId);
      setMedicinesByRx((prev) => ({
        ...prev,
        [prescriptionId]: (prev[prescriptionId] ?? []).filter(
          (m) => m.medicineId !== medicineId
        ),
      }));
      toast.success('Medicine removed');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to remove medicine'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        {isPatient ? (
          <div className="text-sm font-semibold text-slate-700">
            Showing your personal medical records &amp; prescriptions
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-slate-500">Filter by Patient:</span>
            <select
              value={patientFilter}
              onChange={(e) => void handlePatientFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 outline-none focus:border-teal-500"
            >
              <option value="">All Patients</option>
              {patients.map((p) => (
                <option key={p.patientId} value={p.patientId}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {canManageMedicalRecords ? (
          <button
            type="button"
            onClick={openCreateRecordModal}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            New Medical Record
          </button>
        ) : (
          <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500">
            Read-only access
          </span>
        )}
      </div>

      {/* Records Grid */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        {loading ? (
          <LoadingSpinner label="Loading medical records..." />
        ) : records.length === 0 ? (
          <EmptyState
            icon={FileHeart}
            title="No medical records found"
            description="Create a medical record linked to an appointment to track diagnoses and prescriptions."
            action={
              <button
                type="button"
                onClick={openCreateRecordModal}
                className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                New Medical Record
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {records.map((rec) => (
              <div
                key={rec.recordId}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 transition-all hover:border-teal-200 hover:bg-white hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                        Record #{rec.recordId} • Appt #{rec.appointmentId}
                      </span>
                      <h4 className="mt-2 text-base font-bold text-slate-900">
                        {rec.diagnosis}
                      </h4>
                      <p className="mt-0.5 text-xs font-medium text-slate-500">
                        Patient: <span className="text-slate-700">{patientName(rec.patientId)}</span> •{' '}
                        Doctor: <span className="text-slate-700">{doctorName(rec.doctorId)}</span>
                      </p>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteRecord(rec.recordId)}
                        className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="mt-3 rounded-xl border border-slate-200/70 bg-white p-3 text-sm text-slate-600">
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Treatment Notes
                    </p>
                    <p>{rec.treatmentNotes}</p>
                  </div>
                </div>

                <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => void openPrescriptionsModal(rec)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-100"
                  >
                    <Pill className="h-3.5 w-3.5" />
                    Prescriptions & Medicines
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Medical Record Modal */}
      <Modal
        open={recordModalOpen}
        onClose={() => setRecordModalOpen(false)}
        title="Create Medical Record"
        subtitle="Link this clinical record to an existing appointment."
      >
        <form onSubmit={handleCreateRecord} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Appointment
            </label>
            <select
              required
              value={recordForm.appointmentId}
              onChange={(e) => handleAppointmentSelect(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            >
              <option value={0} disabled>
                Select an appointment
              </option>
              {appointments.map((a) => (
                <option key={a.appointmentId} value={a.appointmentId}>
                  Appt #{a.appointmentId} — {patientName(a.patientId)} with{' '}
                  {doctorName(a.doctorId)} ({a.appointmentDate})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Patient
              </label>
              <select
                required
                value={recordForm.patientId}
                onChange={(e) =>
                  setRecordForm({ ...recordForm, patientId: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              >
                <option value={0} disabled>
                  Select patient
                </option>
                {patients.map((p) => (
                  <option key={p.patientId} value={p.patientId}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Doctor
              </label>
              <select
                required
                value={recordForm.doctorId}
                onChange={(e) =>
                  setRecordForm({ ...recordForm, doctorId: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              >
                <option value={0} disabled>
                  Select doctor
                </option>
                {doctors.map((d) => (
                  <option key={d.doctorId} value={d.doctorId}>
                    Dr. {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Diagnosis
            </label>
            <input
              type="text"
              required
              value={recordForm.diagnosis}
              onChange={(e) =>
                setRecordForm({ ...recordForm, diagnosis: e.target.value })
              }
              placeholder="e.g., Acute Bronchitis"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Treatment Notes
            </label>
            <textarea
              required
              rows={3}
              value={recordForm.treatmentNotes}
              onChange={(e) =>
                setRecordForm({ ...recordForm, treatmentNotes: e.target.value })
              }
              placeholder="Recommended rest, hydration, and follow-up in 7 days..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setRecordModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingRecord || !recordForm.appointmentId}
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {savingRecord ? 'Saving...' : 'Create Record'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Prescriptions & Medicines Modal */}
      <Modal
        open={Boolean(activeRecord)}
        onClose={() => setActiveRecord(null)}
        title={`Prescriptions — Record #${activeRecord?.recordId ?? ''}`}
        subtitle={
          activeRecord
            ? `${activeRecord.diagnosis} • ${patientName(activeRecord.patientId)}`
            : ''
        }
        maxWidth="2xl"
      >
        <div className="space-y-6">
          {canManageMedicalRecords && (
            <form
              onSubmit={handleAddPrescription}
              className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
            >
            <h4 className="text-sm font-semibold text-slate-800">Add Prescription</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="date"
                required
                value={rxForm.prescribedDate}
                onChange={(e) =>
                  setRxForm({ ...rxForm, prescribedDate: e.target.value })
                }
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
              <input
                type="text"
                required
                placeholder="Instructions (e.g., Take after meals)"
                value={rxForm.instructions}
                onChange={(e) =>
                  setRxForm({ ...rxForm, instructions: e.target.value })
                }
                className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingRx}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" />
                {savingRx ? 'Adding...' : 'Add Prescription'}
              </button>
            </div>
          </form>
          )}

          {rxLoading ? (
            <LoadingSpinner label="Loading prescriptions & medicines..." />
          ) : prescriptions.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No prescriptions yet"
              description="Create a prescription above to start adding medicines."
            />
          ) : (
            <div className="space-y-4">
              {prescriptions.map((rx) => {
                const rxId = rx.prescriptionId ?? 0;
                const meds = medicinesByRx[rxId] ?? [];
                const medForm = medFormByRx[rxId] ?? { medicineName: '', dosage: '' };

                return (
                  <div
                    key={rxId}
                    className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <span className="text-xs font-bold text-teal-700">
                          Prescription #{rxId}
                        </span>
                        <p className="text-sm font-medium text-slate-800">
                          {rx.instructions}
                        </p>
                      </div>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        {rx.prescribedDate}
                      </span>
                    </div>

                    {/* Medicines List */}
                    <div className="mt-3 space-y-2">
                      {meds.length === 0 ? (
                        <p className="text-xs italic text-slate-400">
                          No medicines added to this prescription yet.
                        </p>
                      ) : (
                        meds.map((med) => (
                          <div
                            key={med.medicineId}
                            className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"
                          >
                            <div className="flex items-center gap-2">
                              <Pill className="h-4 w-4 text-emerald-600" />
                              <span className="font-semibold text-slate-800">
                                {med.medicineName}
                              </span>
                              <span className="text-xs text-slate-500">• {med.dosage}</span>
                            </div>
                            {canManageMedicalRecords && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteMedicine(rxId, med.medicineId)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                title="Remove medicine"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    {/* Add Medicine Inline Form */}
                    {canManageMedicalRecords && (
                      <form
                        onSubmit={(e) => void handleAddMedicine(e, rxId)}
                        className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3"
                      >
                        <input
                          type="text"
                          required
                          placeholder="Medicine name (e.g., Amoxicillin)"
                          value={medForm.medicineName}
                          onChange={(e) =>
                            setMedFormByRx((prev) => ({
                              ...prev,
                              [rxId]: { ...medForm, medicineName: e.target.value },
                            }))
                          }
                          className="min-w-[160px] flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-teal-500"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Dosage (e.g., 500mg twice daily)"
                          value={medForm.dosage}
                          onChange={(e) =>
                            setMedFormByRx((prev) => ({
                              ...prev,
                              [rxId]: { ...medForm, dosage: e.target.value },
                            }))
                          }
                          className="min-w-[160px] flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-teal-500"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Medicine
                        </button>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
