import React, { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  History,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import axios from 'axios';
import {
  appointmentApi,
  doctorApi,
  extractApiErrorMessage,
  patientApi,
} from '../api/api';
import type {
  Appointment,
  AppointmentHistory,
  Doctor,
  DoctorAvailability,
  Patient,
} from '../types/hms';
import {
  formatShiftRange,
  getAvailabilityShift,
  getTodayDateString,
} from '../utils/availability';
import { useToast } from '../components/ToastContext';
import { Modal } from '../components/ui/Modal';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';

export const AppointmentsPage: React.FC = () => {
  const toast = useToast();
  const { user, isPatient, canDelete } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Book appointment modal (PATIENT only)
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [bookForm, setBookForm] = useState({
    patientId: 0,
    doctorId: '',
    appointmentDate: '',
    appointmentTime: '09:30',
  });
  const [booking, setBooking] = useState(false);
  const [selectedDoctorSlots, setSelectedDoctorSlots] = useState<DoctorAvailability[]>([]);
  const [loadingDoctorSlots, setLoadingDoctorSlots] = useState(false);
  const todayDate = getTodayDateString();

  // Reschedule modal
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [rescheduleForm, setRescheduleForm] = useState({
    appointmentDate: '',
    appointmentTime: '',
  });
  const [rescheduling, setRescheduling] = useState(false);

  // History modal
  const [historyTarget, setHistoryTarget] = useState<Appointment | null>(null);
  const [historyList, setHistoryList] = useState<AppointmentHistory[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [appts, pats, docs] = await Promise.all([
        appointmentApi.getAll(),
        patientApi.getAll(),
        doctorApi.getAllDoctors(),
      ]);
      setAppointments(appts);
      setPatients(pats);
      setDoctors(docs);
    } catch (err) {
      if (!(axios.isAxiosError(err) && err.response?.status === 401)) {
        toast.error(extractApiErrorMessage(err, 'Failed to load appointments'));
      }
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const patientName = (id: number) =>
    patients.find((p) => p.patientId === id)?.name ?? `Patient #${id}`;

  const doctorName = (id: number) => {
    const d = doctors.find((doc) => doc.doctorId === id);
    return d ? `Dr. ${d.name}` : `Doctor #${id}`;
  };

  const currentPatientId =
    user?.patientId ??
    patients.find((p) => p.email.toLowerCase() === (user?.email ?? '').toLowerCase())?.patientId;

  const openBookModal = () => {
    setBookForm({
      patientId: currentPatientId ?? 0,
      doctorId: '',
      appointmentDate: todayDate,
      appointmentTime: '09:30',
    });
    setSelectedDoctorSlots([]);
    setBookModalOpen(true);
  };

  const handleBookDoctorChange = async (doctorIdStr: string) => {
    setBookForm((prev) => ({ ...prev, doctorId: doctorIdStr }));
    if (!doctorIdStr) {
      setSelectedDoctorSlots([]);
      return;
    }
    setLoadingDoctorSlots(true);
    try {
      const slots = await doctorApi.getAvailabilityByDoctor(Number(doctorIdStr));
      setSelectedDoctorSlots(
        slots
          .filter((s) => s.availabilityDate >= todayDate)
          .sort((a, b) => a.availabilityDate.localeCompare(b.availabilityDate))
      );
    } catch {
      setSelectedDoctorSlots([]);
    } finally {
      setLoadingDoctorSlots(false);
    }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm.doctorId) {
      toast.error('Please select a doctor.');
      return;
    }
    const resolvedPatientId = currentPatientId ?? bookForm.patientId;
    if (!resolvedPatientId) {
      toast.error('Patient profile not found. Please contact support.');
      return;
    }

    const selectedDoctorId = Number(bookForm.doctorId);
    const requestedTime = bookForm.appointmentTime.slice(0, 5);
    const slotTaken = appointments.some((a) => {
      const status = (a.status ?? 'PENDING').toUpperCase();
      const isActive = status === 'PENDING' || status === 'CONFIRMED' || status === 'BOOKED';
      return (
        isActive &&
        a.doctorId === selectedDoctorId &&
        a.appointmentDate === bookForm.appointmentDate &&
        a.appointmentTime.slice(0, 5) === requestedTime
      );
    });
    if (slotTaken) {
      toast.error('This slot is already booked. Please choose a different time.');
      return;
    }

    setBooking(true);
    try {
      const created = await appointmentApi.book({
        patientId: resolvedPatientId,
        doctorId: Number(bookForm.doctorId),
        appointmentDate: bookForm.appointmentDate,
        appointmentTime: bookForm.appointmentTime,
        status: 'PENDING',
      });
      setAppointments((prev) => [created, ...prev]);
      setBookModalOpen(false);
      toast.success('Appointment booked successfully');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to book appointment'));
    } finally {
      setBooking(false);
    }
  };

  const handleDeleteAppointment = async (id?: number) => {
    if (!id) return;
    if (!window.confirm(`Delete appointment #${id}?`)) return;
    try {
      await appointmentApi.remove(id);
      setAppointments((prev) => prev.filter((a) => a.appointmentId !== id));
      toast.success('Appointment deleted');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to delete appointment'));
    }
  };

  const handleAction = async (
    id: number | undefined,
    action: 'confirm' | 'cancel' | 'complete'
  ) => {
    if (!id) return;
    try {
      const updated = await appointmentApi[action](id);
      setAppointments((prev) =>
        prev.map((a) => (a.appointmentId === id ? updated : a))
      );
      toast.success(`Appointment ${action}ed`);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, `Failed to ${action} appointment`));
    }
  };

  const openReschedule = (appt: Appointment) => {
    setRescheduleTarget(appt);
    setRescheduleForm({
      appointmentDate: appt.appointmentDate,
      appointmentTime: appt.appointmentTime.slice(0, 5),
    });
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget?.appointmentId) return;
    setRescheduling(true);
    try {
      const updated = await appointmentApi.reschedule(
        rescheduleTarget.appointmentId,
        rescheduleForm
      );
      setAppointments((prev) =>
        prev.map((a) =>
          a.appointmentId === rescheduleTarget.appointmentId ? updated : a
        )
      );
      setRescheduleTarget(null);
      toast.success('Appointment rescheduled');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to reschedule appointment'));
    } finally {
      setRescheduling(false);
    }
  };

  const openHistory = async (appt: Appointment) => {
    if (!appt.appointmentId) return;
    setHistoryTarget(appt);
    setHistoryLoading(true);
    try {
      const data = await appointmentApi.getHistoryByAppointment(appt.appointmentId);
      setHistoryList(data);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Failed to load appointment history'));
      setHistoryList([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const scopedAppointments = isPatient
    ? appointments.filter((a) => currentPatientId != null && a.patientId === currentPatientId)
    : appointments;

  const filteredAppointments =
    statusFilter === 'ALL'
      ? scopedAppointments
      : scopedAppointments.filter(
          (a) => (a.status ?? 'PENDING').toUpperCase() === statusFilter
        );

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === status
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {isPatient && (
          <button
            type="button"
            onClick={openBookModal}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Book Appointment
          </button>
        )}
      </div>

      {/* Appointments Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        {loading ? (
          <LoadingSpinner label="Loading appointments..." />
        ) : filteredAppointments.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No appointments found"
            description={
              isPatient
                ? 'Book a new appointment or switch the status filter.'
                : 'No appointments match the selected status filter.'
            }
            action={
              isPatient ? (
                <button
                  type="button"
                  onClick={openBookModal}
                  className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  Book Appointment
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pr-4">ID</th>
                  <th className="pb-3 pr-4">Patient</th>
                  <th className="pb-3 pr-4">Doctor</th>
                  <th className="pb-3 pr-4">Schedule</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAppointments.map((appt) => {
                  const status = (appt.status ?? 'PENDING').toUpperCase();
                  const isFinal = status === 'COMPLETED' || status === 'CANCELLED';

                  return (
                    <tr key={appt.appointmentId} className="hover:bg-slate-50/70">
                      <td className="py-4 pr-4 font-mono text-xs text-slate-500">
                        #{appt.appointmentId}
                      </td>
                      <td className="py-4 pr-4 font-semibold text-slate-900">
                        {patientName(appt.patientId)}
                      </td>
                      <td className="py-4 pr-4 text-slate-700">
                        {doctorName(appt.doctorId)}
                      </td>
                      <td className="py-4 pr-4">
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Clock className="h-3.5 w-3.5 text-teal-600" />
                          <span>
                            {appt.appointmentDate} at {appt.appointmentTime}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 pr-4">
                        <StatusBadge status={appt.status} />
                      </td>
                      <td className="py-4 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {!isPatient && status === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => void handleAction(appt.appointmentId, 'confirm')}
                              className="inline-flex items-center gap-1 rounded-xl bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100"
                              title="Confirm appointment"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Confirm
                            </button>
                          )}
                          {(status === 'PENDING' || status === 'CONFIRMED' || status === 'BOOKED') && (
                            <>
                              {!isPatient && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => void handleAction(appt.appointmentId, 'complete')}
                                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                    title="Mark completed"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Complete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openReschedule(appt)}
                                    className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                                    title="Reschedule"
                                  >
                                    <CalendarClock className="h-3.5 w-3.5" />
                                    Reschedule
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => void handleAction(appt.appointmentId, 'cancel')}
                                className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                title="Cancel appointment"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Cancel
                              </button>
                            </>
                          )}
                          {isFinal && (
                            <span className="px-1 text-xs text-slate-400">Closed</span>
                          )}
                          <button
                            type="button"
                            onClick={() => void openHistory(appt)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            title="View status history"
                          >
                            <History className="h-3.5 w-3.5" />
                            History
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteAppointment(appt.appointmentId)}
                              className="rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                              title="Delete appointment"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Book Appointment Modal (PATIENT only) */}
      {isPatient && (
        <Modal
          open={bookModalOpen}
          onClose={() => setBookModalOpen(false)}
          title="Book New Appointment"
          subtitle="Choose a doctor, date, and time for your visit."
        >
          <form onSubmit={handleBook} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Patient</label>
              <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700">
                {user?.name} ({user?.email})
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Doctor</label>
              <select
                required
                value={bookForm.doctorId}
                onChange={(e) => void handleBookDoctorChange(e.target.value)}
                className={`w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 ${
                  bookForm.doctorId === '' ? 'text-slate-400' : 'text-slate-900'
                }`}
              >
                <option value="" disabled>
                  Select a doctor
                </option>
                {doctors.map((d) => (
                  <option key={d.doctorId} value={d.doctorId} className="text-slate-900">
                    Dr. {d.name} — {d.specialization}
                  </option>
                ))}
              </select>
            </div>

            {bookForm.doctorId && (
              <div className="rounded-2xl border border-teal-200/80 bg-teal-50/40 p-3.5">
                <p className="mb-2 text-xs font-semibold text-teal-800">
                  Doctor&apos;s Upcoming Availability
                </p>
                {loadingDoctorSlots ? (
                  <p className="text-xs text-slate-500">Checking available shifts...</p>
                ) : selectedDoctorSlots.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No upcoming availability dates posted yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedDoctorSlots.slice(0, 6).map((slot) => {
                      const shift = getAvailabilityShift(
                        slot.doctorId,
                        slot.availabilityDate
                      );
                      return (
                        <button
                          key={slot.availabilityId ?? slot.availabilityDate}
                          type="button"
                          onClick={() =>
                            setBookForm((prev) => ({
                              ...prev,
                              appointmentDate: slot.availabilityDate,
                            }))
                          }
                          className="rounded-xl border border-teal-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-teal-400 hover:bg-teal-50"
                        >
                          <span className="font-semibold text-slate-900">
                            {slot.availabilityDate}
                          </span>
                          {shift && (
                            <span className="ml-1.5 text-teal-700">
                              ({formatShiftRange(shift.startTime, shift.endTime)})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Date</label>
                <input
                  type="date"
                  required
                  min={todayDate}
                  value={bookForm.appointmentDate}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, appointmentDate: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Time</label>
                <input
                  type="time"
                  required
                  value={bookForm.appointmentTime}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, appointmentTime: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setBookModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={booking || !bookForm.doctorId}
                className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {booking ? 'Booking...' : 'Book Appointment'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={`Reschedule Appointment #${rescheduleTarget?.appointmentId ?? ''}`}
        subtitle="Choose a new date and time."
      >
        <form onSubmit={handleReschedule} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                New Date
              </label>
              <input
                type="date"
                required
                value={rescheduleForm.appointmentDate}
                onChange={(e) =>
                  setRescheduleForm({ ...rescheduleForm, appointmentDate: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                New Time
              </label>
              <input
                type="time"
                required
                value={rescheduleForm.appointmentTime}
                onChange={(e) =>
                  setRescheduleForm({ ...rescheduleForm, appointmentTime: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={rescheduling}
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {rescheduling ? 'Saving...' : 'Confirm Reschedule'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Appointment History Modal */}
      <Modal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title={`Appointment #${historyTarget?.appointmentId ?? ''} History`}
        subtitle="Audit log of status transitions"
      >
        {historyLoading ? (
          <LoadingSpinner label="Loading history..." />
        ) : historyList.length === 0 ? (
          <EmptyState
            icon={History}
            title="No history entries"
            description="Status transitions for this appointment will appear here."
          />
        ) : (
          <div className="space-y-3">
            {historyList.map((item) => (
              <div
                key={item.historyId}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.previousStatus} />
                  <span className="text-xs font-bold text-slate-400">→</span>
                  <StatusBadge status={item.newStatus} />
                </div>
                {item.remarks && (
                  <p className="mt-2 text-xs text-slate-600">{item.remarks}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};
