import type { DayOfWeek, TimetableSlotItem } from '@/utils/timetableConflicts';

const DAY_INDEX: Record<DayOfWeek, number> = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

function nextDateForDay(day: DayOfWeek): string {
  const now = new Date();
  const current = now.getDay(); // 0=Sun..6=Sat
  const target = DAY_INDEX[day];
  let diff = target - current;
  if (diff < 0) diff += 7;
  const d = new Date(now);
  d.setDate(now.getDate() + diff);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${da}`;
}

function toIcsTime(dateStr: string, hhmm: string): string {
  const [h, m] = hhmm.split(':');
  return `${dateStr}T${h.padStart(2, '0')}${m.padStart(2, '0')}00`;
}

export function exportTimetableToIcs(slots: TimetableSlotItem[], fileLabel = 'MACA_BCA_BCS_Timetable'): void {
  const active = slots.filter((s) => s.status !== 'Cancelled');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MACA ERP//Dept of Management Science and Computer Studies//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const s of active) {
    const dt = nextDateForDay(s.day);
    const dtStart = toIcsTime(dt, s.startTime);
    const dtEnd = toIcsTime(dt, s.endTime);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${s.id}@maca.ac.in`);
    lines.push(`DTSTART:${dtStart}`);
    lines.push(`DTEND:${dtEnd}`);
    lines.push('RRULE:FREQ=WEEKLY');
    lines.push(`SUMMARY:${s.subjectName} (${s.sessionType}${s.batch ? ` · ${s.batch}` : ''})`);
    lines.push(`LOCATION:${s.room} — Maulana Azad College`);
    lines.push(`DESCRIPTION:Faculty: ${s.substituteFacultyName || s.facultyName} | ${s.programme} Sem ${s.semester} Div ${s.division}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileLabel}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
