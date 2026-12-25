import type { Division, PracticalBatch, Programme, Semester } from '@/types/erp';

export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
export type SlotStatus = 'Scheduled' | 'Cancelled' | 'Rescheduled' | 'Extra';
export type SessionType = 'Theory' | 'Practical';

export interface TimetableSlotItem {
  id: string;
  day: DayOfWeek;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  facultyId: string;
  facultyName: string;
  substituteFacultyName?: string;
  programme: Programme;
  semester: Semester;
  division: Division;
  batch?: PracticalBatch; // undefined = Whole division (Theory)
  sessionType: SessionType;
  room: string;
  status: SlotStatus;
  onlineUrl?: string;
  note?: string;
  isPublished: boolean;
}

export interface TimetableConflict {
  severity: 'hard' | 'soft';
  code:
    | 'FACULTY_CLASH'
    | 'ROOM_CLASH'
    | 'DIV_BATCH_CLASH'
    | 'HOLIDAY_BLOCK'
    | 'ROOM_TYPE_MISMATCH'
    | 'FACULTY_OVERLOAD';
  message: string;
  conflictingSlotId?: string;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Interval overlap: A.start < B.end && B.start < A.end
 * Back-to-back slots (10:00-11:00 and 11:00-12:00) return FALSE (allowed).
 */
export function timesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const as = timeToMinutes(aStart);
  const ae = timeToMinutes(aEnd);
  const bs = timeToMinutes(bStart);
  const be = timeToMinutes(bEnd);
  return as < be && bs < ae;
}

export function detectTimetableConflicts(
  candidate: Omit<TimetableSlotItem, 'id'>,
  existingSlots: TimetableSlotItem[],
  excludeId?: string,
  facultyMaxLoad?: number,
  facultyCurrentHours?: number,
): TimetableConflict[] {
  const conflicts: TimetableConflict[] = [];

  if (timeToMinutes(candidate.endTime) <= timeToMinutes(candidate.startTime)) {
    conflicts.push({
      severity: 'hard',
      code: 'DIV_BATCH_CLASH',
      message: 'End time must be strictly after start time.',
    });
    return conflicts;
  }

  for (const s of existingSlots) {
    if (excludeId && s.id === excludeId) continue;
    if (s.status === 'Cancelled') continue;
    if (s.day !== candidate.day) continue;
    if (!timesOverlap(candidate.startTime, candidate.endTime, s.startTime, s.endTime)) continue;

    // 1. Faculty double-booking
    if (s.facultyId === candidate.facultyId) {
      conflicts.push({
        severity: 'hard',
        code: 'FACULTY_CLASH',
        message: `Faculty clash: ${candidate.facultyName} is already teaching ${s.subjectCode} (${s.programme} S${s.semester} Div ${s.division}) in ${s.room} at ${s.startTime}–${s.endTime}.`,
        conflictingSlotId: s.id,
      });
    }

    // 2. Room / Lab double-booking
    if (s.room.toLowerCase() === candidate.room.toLowerCase()) {
      conflicts.push({
        severity: 'hard',
        code: 'ROOM_CLASH',
        message: `Room clash: ${candidate.room} is already occupied by ${s.subjectCode} (${s.programme} S${s.semester} Div ${s.division}${s.batch ? ` ${s.batch}` : ''}) at ${s.startTime}–${s.endTime}.`,
        conflictingSlotId: s.id,
      });
    }

    // 3. Division vs Batch overlap (Parallel P1 + P2 + P3 allowed; whole-div NULL clashes with ALL batches!)
    const sameCohort =
      s.programme === candidate.programme &&
      s.semester === candidate.semester &&
      s.division === candidate.division;

    if (sameCohort) {
      const batchClash =
        !s.batch || !candidate.batch || s.batch === candidate.batch;
      if (batchClash) {
        conflicts.push({
          severity: 'hard',
          code: 'DIV_BATCH_CLASH',
          message:
            !s.batch || !candidate.batch
              ? `Division clash: Whole-division session overlaps ${s.batch ? `Batch ${s.batch}` : 'existing Theory'} (${s.subjectCode}, ${s.startTime}–${s.endTime}).`
              : `Batch clash: Batch ${candidate.batch} already has ${s.subjectCode} at ${s.startTime}–${s.endTime}.`,
          conflictingSlotId: s.id,
        });
      }
    }
  }

  // Soft warning: room type mismatch
  const isLabRoom = /lab/i.test(candidate.room);
  if (candidate.sessionType === 'Practical' && !isLabRoom) {
    conflicts.push({
      severity: 'soft',
      code: 'ROOM_TYPE_MISMATCH',
      message: `Soft warning: Practical session assigned to classroom "${candidate.room}". Consider a Computer Lab.`,
    });
  } else if (candidate.sessionType === 'Theory' && isLabRoom) {
    conflicts.push({
      severity: 'soft',
      code: 'ROOM_TYPE_MISMATCH',
      message: `Soft warning: Theory lecture assigned to "${candidate.room}" (scarce lab resource).`,
    });
  }

  // Soft warning: faculty load cap
  if (
    facultyMaxLoad !== undefined &&
    facultyCurrentHours !== undefined &&
    facultyCurrentHours + 1 > facultyMaxLoad
  ) {
    conflicts.push({
      severity: 'soft',
      code: 'FACULTY_OVERLOAD',
      message: `Soft warning: Assigning this slot pushes ${candidate.facultyName} above max weekly cap (${facultyMaxLoad} hrs).`,
    });
  }

  return conflicts;
}
