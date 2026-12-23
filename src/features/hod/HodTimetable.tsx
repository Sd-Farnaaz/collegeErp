import { useMemo, useState } from 'react';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  Modal,
  PageHeader,
  Select,
  TableWrapper,
  Td,
  Th,
} from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useErpStore } from '@/store/useErpStore';
import { formatTime12, semesterLabel } from '@/utils/format';
import type { TimetableSlot } from '@/types/erp';

const DAYS: TimetableSlot['day'][] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function HodTimetable() {
  const db = useErpStore((s) => s.db);
  const addSlot = useErpStore((s) => s.addTimetableSlot);
  const deleteSlot = useErpStore((s) => s.deleteTimetableSlot);
  const pushToast = useErpStore((s) => s.pushToast);

  const [open, setOpen] = useState(false);
  const [day, setDay] = useState<TimetableSlot['day']>('Monday');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [subjectId, setSubjectId] = useState('sub_bca_501');
  const [facultyId, setFacultyId] = useState('f1');
  const [room, setRoom] = useState('Room 208');
  const [division, setDivision] = useState<'A' | 'B'>('A');
  const [sessionType, setSessionType] = useState<'Theory' | 'Practical'>('Theory');

  // Detect live conflicts across faculty and rooms
  const conflicts = useMemo(() => {
    const map = new Map<string, string[]>();
    const list = db.timetable.filter((s) => s.status !== 'Cancelled');
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (a.day !== b.day) continue;
        if (!overlaps(a.startTime, a.endTime, b.startTime, b.endTime)) continue;
        const reasons: string[] = [];
        if ((a.substituteFacultyId ?? a.facultyId) === (b.substituteFacultyId ?? b.facultyId)) {
          reasons.push('Faculty double-booked');
        }
        if (a.room.toLowerCase() === b.room.toLowerCase() && !a.room.toLowerCase().includes('online')) {
          reasons.push('Room/Lab clash');
        }
        if (reasons.length > 0) {
          map.set(a.id, [...(map.get(a.id) ?? []), ...reasons]);
          map.set(b.id, [...(map.get(b.id) ?? []), ...reasons]);
        }
      }
    }
    return map;
  }, [db.timetable]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const sub = db.subjects.find((s) => s.id === subjectId);
    if (!sub) return;
    addSlot({
      day,
      startTime,
      endTime,
      subjectId,
      facultyId,
      programme: sub.programme,
      semester: sub.semester,
      division,
      sessionType,
      room: room.trim(),
      status: 'Scheduled',
    });
    setOpen(false);
    pushToast({ title: 'Timetable slot added', description: 'Conflict detector re-checked schedule.', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Academics"
        title="Timetable & Conflict Management"
        subtitle="Manage department schedules with automatic faculty and classroom clash detection."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Add Timetable Slot
          </Button>
        }
      />

      {conflicts.size > 0 && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-danger-soft border border-red-200 text-xs text-danger">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            <strong>Conflict Alert:</strong> {conflicts.size} timetable slot(s) currently have faculty or room overlaps. Flagged rows appear below.
          </span>
        </div>
      )}

      <Card>
        <CardHeader
          title="Master Departmental Schedule"
          subtitle={`${db.timetable.length} scheduled sessions · ${conflicts.size} conflicts detected`}
        />
        <TableWrapper>
          <thead>
            <tr>
              <Th>Day &amp; Time</Th>
              <Th>Cohort</Th>
              <Th>Subject</Th>
              <Th>Faculty</Th>
              <Th>Room / Lab</Th>
              <Th>Status / Conflict</Th>
              <Th>Action</Th>
            </tr>
          </thead>
          <tbody>
            {db.timetable.map((slot) => {
              const sub = db.subjects.find((s) => s.id === slot.subjectId);
              const fac = db.faculty.find((f) => f.id === (slot.substituteFacultyId ?? slot.facultyId));
              const slotConflicts = conflicts.get(slot.id);
              return (
                <tr key={slot.id} className={slotConflicts ? 'bg-danger-soft/35' : ''}>
                  <Td className="whitespace-nowrap">
                    <p className="font-semibold text-xs text-ink">{slot.day}</p>
                    <p className="text-[11px] text-muted tabular-nums">
                      {formatTime12(slot.startTime)} – {formatTime12(slot.endTime)}
                    </p>
                  </Td>
                  <Td>
                    <Badge tone="sage">
                      {slot.programme} {semesterLabel(slot.semester)} · {slot.division}
                      {slot.batch ? ` (${slot.batch})` : ''}
                    </Badge>
                  </Td>
                  <Td className="text-xs font-medium text-ink">{sub?.code} · {sub?.shortName}</Td>
                  <Td className="text-xs">{fac?.name}</Td>
                  <Td className="text-xs font-mono">{slot.room}</Td>
                  <Td>
                    {slotConflicts ? (
                      <Badge tone="danger" dot>
                        {Array.from(new Set(slotConflicts)).join(', ')}
                      </Badge>
                    ) : (
                      <StatusBadge status={slot.status} />
                    )}
                  </Td>
                  <Td>
                    <button
                      type="button"
                      onClick={() => {
                        deleteSlot(slot.id);
                        pushToast({ title: 'Slot removed', variant: 'info' });
                      }}
                      aria-label="Delete slot"
                      className="p-1.5 rounded-md text-muted hover:text-danger hover:bg-danger-soft cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrapper>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Timetable Slot"
        subtitle="Try scheduling Prof. Farhan Qureshi on Monday 09:00–10:00 to demonstrate live conflict detection."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="tt-add-form">Save Slot</Button>
          </>
        }
      >
        <form id="tt-add-form" onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Day" value={day} onChange={(e) => setDay(e.target.value as TimetableSlot['day'])}>
              {DAYS.map((d) => <option key={d}>{d}</option>)}
            </Select>
            <Input label="Start Time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            <Input label="End Time" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.shortName}</option>)}
            </Select>
            <Select label="Faculty" value={facultyId} onChange={(e) => setFacultyId(e.target.value)}>
              {db.faculty.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </Select>
            <Select label="Division" value={division} onChange={(e) => setDivision(e.target.value as 'A' | 'B')}>
              <option value="A">Div A</option>
              <option value="B">Div B</option>
            </Select>
            <Select label="Session Type" value={sessionType} onChange={(e) => setSessionType(e.target.value as 'Theory' | 'Practical')}>
              <option value="Theory">Theory</option>
              <option value="Practical">Practical</option>
            </Select>
          </div>
          <Input label="Room / Lab" required value={room} onChange={(e) => setRoom(e.target.value)} />
        </form>
      </Modal>
    </div>
  );
}
