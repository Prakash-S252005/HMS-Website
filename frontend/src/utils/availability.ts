export const AVAILABILITY_SLOTS_KEY = 'doctor_availability_slots';

export interface DoctorShiftSlot {
  doctorId: number;
  availabilityDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
}

export function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

export function formatTime12h(time24: string): string {
  if (!time24 || !time24.includes(':')) return time24;
  const [hourStr, minStr] = time24.split(':');
  const hourNum = Number(hourStr);
  if (Number.isNaN(hourNum)) return time24;
  const period = hourNum >= 12 ? 'PM' : 'AM';
  const hour12 = hourNum % 12 === 0 ? 12 : hourNum % 12;
  return `${hour12}:${minStr.slice(0, 2)} ${period}`;
}

export function formatShiftRange(startTime: string, endTime: string): string {
  return `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`;
}

export function loadAvailabilityShifts(): DoctorShiftSlot[] {
  try {
    const raw = localStorage.getItem(AVAILABILITY_SLOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DoctorShiftSlot[]) : [];
  } catch {
    return [];
  }
}

export function saveAvailabilityShift(slot: DoctorShiftSlot): void {
  const existing = loadAvailabilityShifts().filter(
    (s) => !(s.doctorId === slot.doctorId && s.availabilityDate === slot.availabilityDate)
  );
  localStorage.setItem(AVAILABILITY_SLOTS_KEY, JSON.stringify([...existing, slot]));
}

export function removeAvailabilityShift(doctorId: number, availabilityDate: string): void {
  const filtered = loadAvailabilityShifts().filter(
    (s) => !(s.doctorId === doctorId && s.availabilityDate === availabilityDate)
  );
  localStorage.setItem(AVAILABILITY_SLOTS_KEY, JSON.stringify(filtered));
}

export function getAvailabilityShift(
  doctorId: number,
  availabilityDate: string
): DoctorShiftSlot | undefined {
  return loadAvailabilityShifts().find(
    (s) => s.doctorId === doctorId && s.availabilityDate === availabilityDate
  );
}
