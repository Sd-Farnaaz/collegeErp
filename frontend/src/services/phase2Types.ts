import type { AttendanceMark } from '@/utils/attendanceMath';
import type { Division, PracticalBatch, Programme, Semester } from '@/types/erp';

export interface AttendanceSessionRecord {
  id: string;
  slotId: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  facultyId: string;
  facultyName: string;
  programme: Programme;
  semester: Semester;
  division: Division;
  batch?: PracticalBatch;
  sessionType: 'Theory' | 'Practical';
  unitNumber: number;
  topicCovered: string;
  room: string;
  entries: Record<string, AttendanceMark>; // studentId -> status
  lockedDlStudentIds: string[]; // pre-filled from approved DL
  markedAt: string; // ISO — drives 48h auto-lock window
  isManuallyLocked?: boolean;
  editHistory: {
    editedAt: string;
    editorName: string;
    studentName: string;
    from: AttendanceMark;
    to: AttendanceMark;
    reason: string;
  }[];
}

export interface PostLockEditRequest {
  id: string;
  sessionId: string;
  subjectName: string;
  date: string;
  studentId: string;
  studentName: string;
  fromStatus: AttendanceMark;
  toStatus: AttendanceMark;
  reason: string;
  requestedBy: string;
  requestedAt: string;
  status: 'Pending HOD' | 'Approved' | 'Rejected';
}

export interface HolidayItem {
  date: string; // YYYY-MM-DD
  label: string;
  type: 'Holiday' | 'Exam' | 'Event';
}
