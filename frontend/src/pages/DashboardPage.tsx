import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  FileHeart,
  RefreshCw,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  appointmentApi,
  doctorApi,
  extractApiErrorMessage,
  medicalRecordApi,
  patientApi,
} from '../api/api';
import type { Appointment, Doctor, Patient } from '../types/hms';
import { useToast } from '../components/ToastContext';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/StatusBadge';

export const DashboardPage: React.FC = () => {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    patients: 0,
    doctors: 0,
    appointments: 0,
    records: 0,
  });
  const [allAppointments, setAllAppointments] = useState<Appointment[]>([]);
  const [recentAppointments, setRecentAppointments] = useState<Appointment[]>([]);
  const [patientsMap, setPatientsMap] = useState<Record<number, Patient>>({});
  const [doctorsMap, setDoctorsMap] = useState<Record<number, Doctor>>({});

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [
        patientCountRes,
        doctorsRes,
        appointmentCountRes,
        recordsRes,
        appointmentsRes,
        patientsRes,
      ] = await Promise.allSettled([
        patientApi.count(),
        doctorApi.getAllDoctors(),
        appointmentApi.count(),
        medicalRecordApi.getAllRecords(),
        appointmentApi.getAll(),
        patientApi.getAll(),
      ]);

      const nextStats = {
        patients: patientCountRes.status === 'fulfilled' ? patientCountRes.value : 0,
        doctors: doctorsRes.status === 'fulfilled' ? doctorsRes.value.length : 0,
        appointments: appointmentCountRes.status === 'fulfilled' ? appointmentCountRes.value : 0,
        records: recordsRes.status === 'fulfilled' ? recordsRes.value.length : 0,
      };
      setStats(nextStats);

      if (patientsRes.status === 'fulfilled') {
        const map: Record<number, Patient> = {};
        patientsRes.value.forEach((p) => {
          if (p.patientId != null) map[p.patientId] = p;
        });
        setPatientsMap(map);
      }

      if (doctorsRes.status === 'fulfilled') {
        const map: Record<number, Doctor> = {};
        doctorsRes.value.forEach((d) => {
          if (d.doctorId != null) map[d.doctorId] = d;
        });
        setDoctorsMap(map);
      }

      if (appointmentsRes.status === 'fulfilled') {
        setAllAppointments(appointmentsRes.value);
        const sorted = [...appointmentsRes.value].sort(
          (a, b) => (b.appointmentId ?? 0) - (a.appointmentId ?? 0)
        );
        setRecentAppointments(sorted.slice(0, 6));
      }

      const firstRejected = [
        patientCountRes,
        doctorsRes,
        appointmentCountRes,
        recordsRes,
        appointmentsRes,
      ].find((r) => r.status === 'rejected');

      if (firstRejected && firstRejected.status === 'rejected') {
        toast.error(
          extractApiErrorMessage(firstRejected.reason, 'Failed to load some dashboard metrics')
        );
      }
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  // Appointment status breakdown counts & percentages
  const statusBreakdown = useMemo(() => {
    const total = allAppointments.length;
    const counts = {
      BOOKED: 0,
      CONFIRMED: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };

    allAppointments.forEach((a) => {
      const s = (a.status ?? 'PENDING').toUpperCase();
      if (s === 'BOOKED' || s === 'PENDING') counts.BOOKED += 1;
      else if (s === 'CONFIRMED') counts.CONFIRMED += 1;
      else if (s === 'COMPLETED') counts.COMPLETED += 1;
      else if (s === 'CANCELLED') counts.CANCELLED += 1;
    });

    const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

    return {
      total,
      items: [
        {
          key: 'BOOKED',
          label: 'Booked / Pending',
          count: counts.BOOKED,
          percent: pct(counts.BOOKED),
          barClass: 'bg-sky-500',
          badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
        },
        {
          key: 'CONFIRMED',
          label: 'Confirmed',
          count: counts.CONFIRMED,
          percent: pct(counts.CONFIRMED),
          barClass: 'bg-teal-500',
          badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
        },
        {
          key: 'COMPLETED',
          label: 'Completed',
          count: counts.COMPLETED,
          percent: pct(counts.COMPLETED),
          barClass: 'bg-emerald-500',
          badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        },
        {
          key: 'CANCELLED',
          label: 'Cancelled',
          count: counts.CANCELLED,
          percent: pct(counts.CANCELLED),
          barClass: 'bg-rose-500',
          badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        },
      ],
    };
  }, [allAppointments]);

  const statCards = [
    {
      label: 'Total Patients',
      value: stats.patients,
      icon: Users,
      accent: 'bg-teal-50 text-teal-600 ring-teal-500/15',
      link: '/patients',
      linkLabel: 'Manage patients',
    },
    {
      label: 'Active Doctors',
      value: stats.doctors,
      icon: Stethoscope,
      accent: 'bg-emerald-50 text-emerald-600 ring-emerald-500/15',
      link: '/doctors',
      linkLabel: 'View medical staff',
    },
    {
      label: 'Appointments',
      value: stats.appointments,
      icon: CalendarCheck,
      accent: 'bg-cyan-50 text-cyan-700 ring-cyan-500/15',
      link: '/appointments',
      linkLabel: 'Open schedule',
    },
    {
      label: 'Medical Records',
      value: stats.records,
      icon: FileHeart,
      accent: 'bg-slate-100 text-slate-700 ring-slate-500/15',
      link: '/medical-records',
      linkLabel: 'Browse records',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Hospital Snapshot</h3>
          <p className="text-sm text-slate-500">
            Live metrics aggregated across all microservices
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition-all hover:border-teal-300 hover:bg-teal-50/40 hover:text-teal-800 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">{card.label}</p>
                  <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                    {loading ? '—' : card.value}
                  </p>
                </div>
                <div className={`rounded-2xl p-3 ring-1 ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <Link
                to={card.link}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-900"
              >
                {card.linkLabel}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          );
        })}
      </div>

      {/* Appointments by Status Breakdown Chart */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Appointments by Status</h3>
            <p className="text-sm text-slate-500">
              Live distribution across {statusBreakdown.total} total appointment
              {statusBreakdown.total === 1 ? '' : 's'}
            </p>
          </div>
          {statusBreakdown.total > 0 && (
            <div className="flex flex-wrap gap-2">
              {statusBreakdown.items.map((item) => (
                <span
                  key={item.key}
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${item.badgeClass}`}
                >
                  {item.key}: {item.count}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Stacked Summary Bar */}
        <div className="mb-5 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
          {statusBreakdown.total > 0 &&
            statusBreakdown.items.map((item) =>
              item.count > 0 ? (
                <div
                  key={item.key}
                  style={{ width: `${item.percent}%` }}
                  className={`${item.barClass} transition-all duration-500`}
                  title={`${item.label}: ${item.count} (${item.percent}%)`}
                />
              ) : null
            )}
        </div>

        {/* Individual Horizontal Bars */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statusBreakdown.items.map((item) => (
            <div
              key={item.key}
              className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700">{item.label}</span>
                <span className="text-slate-900">
                  {item.count} <span className="text-slate-400">({item.percent}%)</span>
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                <div
                  style={{ width: `${item.percent}%` }}
                  className={`h-full rounded-full ${item.barClass} transition-all duration-500`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Appointments Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Recent Appointments</h3>
            <p className="text-sm text-slate-500">Latest bookings across departments</p>
          </div>
          <Link
            to="/appointments"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-100"
          >
            View all appointments
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Fetching recent appointments..." />
        ) : recentAppointments.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No appointments yet"
            description="Book your first patient appointment or seed demo data to see live activity here."
            action={
              <Link
                to="/appointments"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700"
              >
                Book Appointment
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pr-4">ID</th>
                  <th className="pb-3 pr-4">Patient</th>
                  <th className="pb-3 pr-4">Doctor</th>
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 pr-4">Time</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentAppointments.map((appt) => {
                  const patient = patientsMap[appt.patientId];
                  const doctor = doctorsMap[appt.doctorId];
                  return (
                    <tr
                      key={appt.appointmentId}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-500">
                        #{appt.appointmentId}
                      </td>
                      <td className="py-3.5 pr-4 font-medium text-slate-900">
                        {patient ? patient.name : `Patient #${appt.patientId}`}
                      </td>
                      <td className="py-3.5 pr-4 text-slate-600">
                        {doctor ? `Dr. ${doctor.name}` : `Doctor #${appt.doctorId}`}
                      </td>
                      <td className="py-3.5 pr-4 text-slate-600">{appt.appointmentDate}</td>
                      <td className="py-3.5 pr-4 text-slate-600">{appt.appointmentTime}</td>
                      <td className="py-3.5">
                        <StatusBadge status={appt.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
