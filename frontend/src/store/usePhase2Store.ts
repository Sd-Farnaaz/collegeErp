import { create } from 'zustand';
import { API_CONFIG } from '@/config/constants';
import { endpoints } from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';
import { formatLockCountdown, type AttendanceMark } from '@/utils/attendanceMath';
import type { TimetableSlotItem } from '@/utils/timetableConflicts';
import type { AttendanceSessionRecord, HolidayItem, PostLockEditRequest } from '@/services/phase2Types';

export interface RosterStudent {
  id: string;
  rollNo: string;
  prn: string;
  name: string;
  programme: 'BCA' | 'BCS';
  semester: 1 | 3 | 5;
  division: 'A' | 'B';
  batch: 'P1' | 'P2' | 'P3';
  defaultDlLocked?: boolean;
}

export const PHASE2_ROSTER: RosterStudent[] = [
  { id: 'r-301', rollNo: '301', prn: 'MACA24BCA301', name: 'Sheikh Arman Ahmed', programme: 'BCA', semester: 5, division: 'A', batch: 'P1' },
  { id: 'r-302', rollNo: '302', prn: 'MACA24BCA302', name: 'Khan Zoya Fatima', programme: 'BCA', semester: 5, division: 'A', batch: 'P1' },
  { id: 'r-303', rollNo: '303', prn: 'MACA24BCA303', name: 'Ansari Mohammed Bilal', programme: 'BCA', semester: 5, division: 'A', batch: 'P1' },
  { id: 'r-304', rollNo: '304', prn: 'MACA24BCA304', name: 'Sayyad Sameer Ali', programme: 'BCA', semester: 5, division: 'A', batch: 'P1' },
  { id: 'r-305', rollNo: '305', prn: 'MACA24BCA305', name: 'Deshmukh Rohit Sanjay', programme: 'BCA', semester: 5, division: 'A', batch: 'P1' },
  { id: 'r-306', rollNo: '306', prn: 'MACA24BCA306', name: 'Shaikh Tanveer Javed', programme: 'BCA', semester: 5, division: 'A', batch: 'P1' },
  { id: 'r-307', rollNo: '307', prn: 'MACA24BCA307', name: 'Patil Sneha Vilas', programme: 'BCA', semester: 5, division: 'A', batch: 'P1', defaultDlLocked: true },
  { id: 'r-308', rollNo: '308', prn: 'MACA24BCA308', name: 'Quadri Syeda Maheen', programme: 'BCA', semester: 5, division: 'A', batch: 'P1' },
  { id: 'r-309', rollNo: '309', prn: 'MACA24BCA309', name: 'Mirza Faizan Baig', programme: 'BCA', semester: 5, division: 'A', batch: 'P1' },
  { id: 'r-310', rollNo: '310', prn: 'MACA24BCA310', name: 'Kulkarni Aditi Nitin', programme: 'BCA', semester: 5, division: 'A', batch: 'P1' },
  { id: 'r-311', rollNo: '311', prn: 'MACA24BCA311', name: 'Pathan Arbaaz Khan', programme: 'BCA', semester: 5, division: 'A', batch: 'P1' },
  { id: 'r-312', rollNo: '312', prn: 'MACA24BCA312', name: 'Qureshi Alisha Parveen', programme: 'BCA', semester: 5, division: 'A', batch: 'P2' },
];

export interface StudentSubjectHealth {
  code: string;
  name: string;
  present: number;
  absent: number;
  dutyLeave: number;
}

const INITIAL_SUBJECT_HEALTH: StudentSubjectHealth[] = [
  { code: 'BCA-301', name: 'Data Structures', present: 28, absent: 14, dutyLeave: 2 },        // 30/44 = 68.2% (SHORTAGE!)
  { code: 'BCA-302', name: 'Web Technologies', present: 41, absent: 8, dutyLeave: 3 },        // 44/52 = 84.6%
  { code: 'BCA-303', name: 'Database Management Systems (DBMS)', present: 34, absent: 14, dutyLeave: 1 }, // 35/49 = 71.4% (SHORTAGE!)
  { code: 'BCA-304', name: 'Python Programming', present: 55, absent: 7, dutyLeave: 3 },      // 58/65 = 89.2%
  { code: 'BCA-305', name: 'Computer Networks', present: 39, absent: 9, dutyLeave: 2 },       // 41/50 = 82.0%
];

const INITIAL_TIMETABLE: TimetableSlotItem[] = [
  { id: 'tt-1', day: 'Monday', startTime: '09:00', endTime: '10:00', subjectId: 'sub-bca-301', subjectCode: 'BCA-301', subjectName: 'Data Structures', facultyId: 'fac-01', facultyName: 'Prof. S. R. Deshmukh', programme: 'BCA', semester: 5, division: 'A', sessionType: 'Theory', room: 'Room 204', status: 'Scheduled', isPublished: true },
  { id: 'tt-2', day: 'Monday', startTime: '10:00', endTime: '11:00', subjectId: 'sub-bca-302', subjectCode: 'BCA-302', subjectName: 'Java Programming', facultyId: 'fac-02', facultyName: 'Dr. A. M. Qureshi', programme: 'BCA', semester: 5, division: 'A', sessionType: 'Theory', room: 'Room 204', status: 'Scheduled', isPublished: true },
  { id: 'tt-3', day: 'Monday', startTime: '11:30', endTime: '13:30', subjectId: 'sub-bca-502', subjectCode: 'BCA-502', subjectName: 'Full Stack Web Lab', facultyId: 'fac-03', facultyName: 'Prof. Tanvir Ahmed', programme: 'BCA', semester: 5, division: 'A', batch: 'P1', sessionType: 'Practical', room: 'Lab 1', status: 'Scheduled', isPublished: true },
  { id: 'tt-4', day: 'Monday', startTime: '11:30', endTime: '13:30', subjectId: 'sub-bca-301', subjectCode: 'BCA-301', subjectName: 'DSA Lab', facultyId: 'fac-01', facultyName: 'Prof. S. R. Deshmukh', programme: 'BCA', semester: 5, division: 'A', batch: 'P2', sessionType: 'Practical', room: 'Lab 2', status: 'Scheduled', isPublished: true },
  { id: 'tt-5', day: 'Monday', startTime: '11:30', endTime: '13:30', subjectId: 'sub-bcs-301', subjectCode: 'BCS-301', subjectName: 'DBMS Lab', facultyId: 'fac-05', facultyName: 'Prof. Imran Shaikh', programme: 'BCA', semester: 5, division: 'A', batch: 'P3', sessionType: 'Practical', room: 'Lab 3', status: 'Scheduled', isPublished: true },
  { id: 'tt-6', day: 'Tuesday', startTime: '10:00', endTime: '11:00', subjectId: 'sub-bca-501', subjectCode: 'BCA-501', subjectName: 'Software Engineering', facultyId: 'fac-00', facultyName: 'Dr. Syed Abeduddin', substituteFacultyName: 'Prof. Syeda Maheen', programme: 'BCA', semester: 5, division: 'A', sessionType: 'Theory', room: 'Room 402', status: 'Rescheduled', note: 'Proxy by Prof. Maheen', isPublished: true },
  { id: 'tt-7', day: 'Tuesday', startTime: '11:30', endTime: '12:30', subjectId: 'sub-bcs-501', subjectCode: 'BCS-501', subjectName: 'Python & Data Science', facultyId: 'fac-04', facultyName: 'Prof. Syeda Maheen', programme: 'BCS', semester: 5, division: 'A', sessionType: 'Theory', room: 'Room 301', status: 'Scheduled', onlineUrl: 'https://meet.google.com/maca-bcs-python', isPublished: true },
  { id: 'tt-8', day: 'Wednesday', startTime: '09:00', endTime: '10:00', subjectId: 'sub-bca-302', subjectCode: 'BCA-302', subjectName: 'Java Programming', facultyId: 'fac-01', facultyName: 'Prof. S. R. Deshmukh', programme: 'BCA', semester: 5, division: 'A', sessionType: 'Theory', room: 'Room 402', status: 'Scheduled', isPublished: true },
  { id: 'tt-9', day: 'Wednesday', startTime: '10:00', endTime: '11:00', subjectId: 'sub-bcs-502', subjectCode: 'BCS-502', subjectName: 'Computer Networks', facultyId: 'fac-05', facultyName: 'Prof. Imran Shaikh', programme: 'BCA', semester: 5, division: 'A', sessionType: 'Theory', room: 'Room 204', status: 'Cancelled', note: 'Excluded from attendance denominator', isPublished: true },
  { id: 'tt-10', day: 'Thursday', startTime: '10:00', endTime: '11:00', subjectId: 'sub-bca-301', subjectCode: 'BCA-301', subjectName: 'Data Structures', facultyId: 'fac-01', facultyName: 'Prof. S. R. Deshmukh', programme: 'BCA', semester: 5, division: 'A', sessionType: 'Theory', room: 'Room 204', status: 'Extra', note: 'Makeup remedial session', isPublished: true },
  { id: 'tt-11', day: 'Friday', startTime: '10:00', endTime: '12:00', subjectId: 'sub-bca-502', subjectCode: 'BCA-502', subjectName: 'Full Stack Web Lab', facultyId: 'fac-03', facultyName: 'Prof. Tanvir Ahmed', programme: 'BCA', semester: 5, division: 'A', batch: 'P2', sessionType: 'Practical', room: 'Lab 1', status: 'Scheduled', isPublished: true },
  { id: 'tt-12', day: 'Saturday', startTime: '09:30', endTime: '10:30', subjectId: 'sub-bca-501', subjectCode: 'BCA-501', subjectName: 'Software Engineering', facultyId: 'fac-00', facultyName: 'Dr. Syed Abeduddin', programme: 'BCA', semester: 5, division: 'A', sessionType: 'Theory', room: 'Seminar Hall', status: 'Scheduled', onlineUrl: 'https://meet.google.com/maca-se-sem', isPublished: true },
];

const INITIAL_HOLIDAYS: HolidayItem[] = [
  { date: '2026-12-25', label: 'Christmas Holiday', type: 'Holiday' },
  { date: '2026-12-20', label: 'Annual Tech Symposium', type: 'Event' },
  { date: '2027-01-26', label: 'Republic Day', type: 'Holiday' },
];

const nowMs = Date.now();

const INITIAL_SESSIONS: AttendanceSessionRecord[] = [
  {
    id: 'att-sess-1',
    slotId: 'tt-8',
    date: '2026-12-24',
    subjectId: 'sub-bca-302',
    subjectCode: 'BCA-302',
    subjectName: 'Java Programming',
    facultyId: 'fac-01',
    facultyName: 'Prof. S. R. Deshmukh',
    programme: 'BCA',
    semester: 5,
    division: 'A',
    batch: 'P1',
    sessionType: 'Theory',
    unitNumber: 3,
    topicCovered: 'Multithreading & Exception Handling',
    room: 'Room 402',
    entries: {
      'r-301': 'Present', 'r-302': 'Present', 'r-303': 'Present', 'r-304': 'Absent',
      'r-305': 'Present', 'r-306': 'Present', 'r-307': 'Duty Leave', 'r-308': 'Present',
      'r-309': 'Present', 'r-310': 'Present', 'r-311': 'Absent',
    },
    lockedDlStudentIds: ['r-307'],
    // 42.5 hours ago => urgent (<6h left before 48h lock!)
    markedAt: new Date(nowMs - 42.5 * 3600 * 1000).toISOString(),
    editHistory: [],
  },
  {
    id: 'att-sess-2',
    slotId: 'tt-1',
    date: '2026-12-23',
    subjectId: 'sub-bca-301',
    subjectCode: 'BCA-301',
    subjectName: 'Data Structures & Algorithms',
    facultyId: 'fac-01',
    facultyName: 'Prof. S. R. Deshmukh',
    programme: 'BCA',
    semester: 5,
    division: 'A',
    sessionType: 'Theory',
    unitNumber: 3,
    topicCovered: 'Graph Traversal — BFS & DFS',
    room: 'Lab 3',
    entries: {
      'r-301': 'Present', 'r-302': 'Present', 'r-303': 'Absent', 'r-304': 'Present',
      'r-305': 'Present', 'r-306': 'Present', 'r-307': 'Present', 'r-308': 'Present',
      'r-309': 'Present', 'r-310': 'Absent', 'r-311': 'Present',
    },
    lockedDlStudentIds: [],
    // 18 hours ago => open edit window (~30h remaining)
    markedAt: new Date(nowMs - 18 * 3600 * 1000).toISOString(),
    editHistory: [],
  },
  {
    id: 'att-sess-3',
    slotId: 'tt-6',
    date: '2026-12-20',
    subjectId: 'sub-bca-501',
    subjectCode: 'BCA-501',
    subjectName: 'Software Engineering',
    facultyId: 'fac-00',
    facultyName: 'Dr. Syed Abeduddin',
    programme: 'BCA',
    semester: 5,
    division: 'A',
    sessionType: 'Theory',
    unitNumber: 2,
    topicCovered: 'SRS Documentation & Use Cases',
    room: 'Room 402',
    entries: {
      'r-301': 'Present', 'r-302': 'Present', 'r-303': 'Present', 'r-304': 'Present',
      'r-305': 'Absent', 'r-306': 'Present', 'r-307': 'Present', 'r-308': 'Present',
      'r-309': 'Present', 'r-310': 'Present', 'r-311': 'Present',
    },
    lockedDlStudentIds: [],
    // 96 hours ago => LOCKED! Post-lock edits route to HOD!
    markedAt: new Date(nowMs - 96 * 3600 * 1000).toISOString(),
    editHistory: [],
  },
];

// December 2026 realistic student calendar heatmap (matching Showcase Sheet 6!)
export const DECEMBER_2026_HEATMAP: Record<number, 'P' | 'A' | 'DL' | 'H' | null> = {
  1: 'P', 2: 'P', 3: 'P', 4: 'A', 5: null, 6: null,
  7: 'P', 8: 'P', 9: 'P', 10: 'P', 11: 'A', 12: 'DL', 13: null,
  14: 'A', 15: 'P', 16: 'P', 17: 'P', 18: 'P', 19: null, 20: null,
  21: 'P', 22: 'P', 23: 'P', 24: 'A', 25: 'H', 26: null, 27: null,
  28: 'P', 29: 'DL', 30: 'P', 31: null,
};

const STORAGE_KEY = 'maca_erp_phase2_v1';

interface Phase2State {
  timetable: TimetableSlotItem[];
  sessions: AttendanceSessionRecord[];
  holidays: HolidayItem[];
  subjectHealth: StudentSubjectHealth[];
  postLockRequests: PostLockEditRequest[];
  addTimetableSlot: (slot: Omit<TimetableSlotItem, 'id'>) => TimetableSlotItem;
  deleteTimetableSlot: (id: string) => void;
  publishAllTimetable: () => number;
  submitAttendanceSession: (record: Omit<AttendanceSessionRecord, 'id' | 'markedAt' | 'editHistory'>) => AttendanceSessionRecord;
  editAttendanceEntry: (
    sessionId: string,
    studentId: string,
    newStatus: AttendanceMark,
    reason: string,
    editorName: string,
  ) => { mode: 'direct' | 'post_lock_request' };
}

function loadSaved(): Partial<Phase2State> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<Phase2State>;
  } catch {
    return {};
  }
}

function persistState(s: Pick<Phase2State, 'timetable' | 'sessions' | 'holidays' | 'subjectHealth' | 'postLockRequests'>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // ignore storage limits
  }
}

const isApi = API_CONFIG.mode === 'api';
if (isApi) {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
const saved = isApi ? {} : loadSaved();

const DAY_INDEX: Record<TimetableSlotItem['day'], number> = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

function toApiAttendanceStatus(mark: AttendanceMark): 'Present' | 'Absent' | 'DutyLeave' | 'Excused' {
  return mark === 'Duty Leave' ? 'DutyLeave' : mark;
}

export const usePhase2Store = create<Phase2State>((set, get) => ({
  timetable: isApi ? [] : saved.timetable && saved.timetable.length ? saved.timetable : INITIAL_TIMETABLE,
  sessions: isApi ? [] : saved.sessions && saved.sessions.length ? saved.sessions : INITIAL_SESSIONS,
  holidays: isApi ? [] : saved.holidays && saved.holidays.length ? saved.holidays : INITIAL_HOLIDAYS,
  subjectHealth: isApi ? [] : saved.subjectHealth && saved.subjectHealth.length ? saved.subjectHealth : INITIAL_SUBJECT_HEALTH,
  postLockRequests: saved.postLockRequests || [],

  addTimetableSlot: (slot) => {
    const created: TimetableSlotItem = {
      ...slot,
      id: `tt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    const next = [...get().timetable, created];
    set({ timetable: next });
    const s = get();
    persistState({
      timetable: next,
      sessions: s.sessions,
      holidays: s.holidays,
      subjectHealth: s.subjectHealth,
      postLockRequests: s.postLockRequests,
    });

    if (endpoints.isApiMode()) {
      const erp = useErpStore.getState().db;
      const activeSession = erp.sessions.find((x) => x.isActive) || erp.sessions[0];
      const matchingAlloc = erp.allocations.find((a) => a.subjectId === slot.subjectId);
      if (activeSession && matchingAlloc) {
        void endpoints.timetable
          .createSlot({
            sessionId: activeSession.id,
            allocationId: matchingAlloc.id,
            dayOfWeek: DAY_INDEX[slot.day] ?? 1,
            startTime: slot.startTime.length === 5 ? `${slot.startTime}:00` : slot.startTime,
            endTime: slot.endTime.length === 5 ? `${slot.endTime}:00` : slot.endTime,
            roomCode: slot.room,
            sessionType: slot.sessionType,
            batch: slot.batch ?? null,
            effectiveFrom: activeSession.startDate,
            effectiveTo: activeSession.endDate,
            onlineUrl: slot.onlineUrl ?? null,
            confirmSoftWarnings: true,
          })
          .catch(() => undefined);
      }
    }

    return created;
  },

  deleteTimetableSlot: (id) => {
    const next = get().timetable.filter((t) => t.id !== id);
    set({ timetable: next });
    const s = get();
    persistState({
      timetable: next,
      sessions: s.sessions,
      holidays: s.holidays,
      subjectHealth: s.subjectHealth,
      postLockRequests: s.postLockRequests,
    });
    if (endpoints.isApiMode()) {
      void endpoints.timetable.cancelSlot(id, 'Removed from HOD Timetable Builder').catch(() => undefined);
    }
  },

  publishAllTimetable: () => {
    const drafts = get().timetable.filter((t) => !t.isPublished).length;
    const next = get().timetable.map((t) => ({ ...t, isPublished: true }));
    set({ timetable: next });
    const s = get();
    persistState({
      timetable: next,
      sessions: s.sessions,
      holidays: s.holidays,
      subjectHealth: s.subjectHealth,
      postLockRequests: s.postLockRequests,
    });
    if (endpoints.isApiMode()) {
      const erp = useErpStore.getState().db;
      const activeSession = erp.sessions.find((x) => x.isActive) || erp.sessions[0];
      void endpoints.timetable.publish(activeSession?.id).catch(() => undefined);
    }
    return drafts;
  },

  submitAttendanceSession: (record) => {
    const created: AttendanceSessionRecord = {
      ...record,
      id: `att-sess-${Date.now()}`,
      markedAt: new Date().toISOString(),
      editHistory: [],
    };
    const next = [created, ...get().sessions];
    set({ sessions: next });
    const s = get();
    persistState({
      timetable: s.timetable,
      sessions: next,
      holidays: s.holidays,
      subjectHealth: s.subjectHealth,
      postLockRequests: s.postLockRequests,
    });
    if (endpoints.isApiMode()) {
      void endpoints.attendance
        .markSession({
          slotId: record.slotId,
          sessionDate: record.date,
          source: 'Regular',
          unitNo: record.unitNumber,
          topicCovered: record.topicCovered,
          entries: Object.entries(record.entries).map(([studentId, mark]) => ({
            studentId,
            status: toApiAttendanceStatus(mark),
          })),
        })
        .catch(() => undefined);
    }
    return created;
  },

  editAttendanceEntry: (sessionId, studentId, newStatus, reason, editorName) => {
    const state = get();
    const target = state.sessions.find((s) => s.id === sessionId);
    if (!target) return { mode: 'direct' };

    const lock = formatLockCountdown(target.markedAt, 48);
    const oldStatus = target.entries[studentId] || 'Present';
    const stuName = PHASE2_ROSTER.find((r) => r.id === studentId)?.name || studentId;

    if (lock.isLocked || target.isManuallyLocked) {
      const req: PostLockEditRequest = {
        id: `ple-${Date.now()}`,
        sessionId,
        subjectName: target.subjectName,
        date: target.date,
        studentId,
        studentName: stuName,
        fromStatus: oldStatus,
        toStatus: newStatus,
        reason,
        requestedBy: editorName,
        requestedAt: new Date().toISOString(),
        status: 'Pending HOD',
      };
      const nextReqs = [req, ...state.postLockRequests];
      set({ postLockRequests: nextReqs });
      persistState({
        timetable: state.timetable,
        sessions: state.sessions,
        holidays: state.holidays,
        subjectHealth: state.subjectHealth,
        postLockRequests: nextReqs,
      });
      if (endpoints.isApiMode()) {
        void endpoints.attendance
          .createEditRequest(sessionId, {
            studentId,
            newStatus: toApiAttendanceStatus(newStatus),
            reason,
          })
          .catch(() => undefined);
      }
      return { mode: 'post_lock_request' };
    }

    const nextSessions = state.sessions.map((s) => {
      if (s.id !== sessionId) return s;
      return {
        ...s,
        entries: { ...s.entries, [studentId]: newStatus },
        editHistory: [
          {
            editedAt: new Date().toISOString(),
            editorName,
            studentName: stuName,
            from: oldStatus,
            to: newStatus,
            reason,
          },
          ...s.editHistory,
        ],
      };
    });
    set({ sessions: nextSessions });
    persistState({
      timetable: state.timetable,
      sessions: nextSessions,
      holidays: state.holidays,
      subjectHealth: state.subjectHealth,
      postLockRequests: state.postLockRequests,
    });
    if (endpoints.isApiMode()) {
      void endpoints.attendance
        .editEntry(sessionId, {
          studentId,
          newStatus: toApiAttendanceStatus(newStatus),
          reason,
        })
        .catch(() => undefined);
    }
    return { mode: 'direct' };
  },
}));
