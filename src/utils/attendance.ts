import type { AttendanceRecord, AttendanceStatus, SubjectRecord, StudentRecord } from '@/types/erp';

export interface AttendanceStats {
  total: number;
  present: number;
  absent: number;
  dutyLeave: number;
  attended: number; // present + dutyLeave
  percentage: number;
}

export interface SubjectAttendanceSummary extends AttendanceStats {
  subject: SubjectRecord;
  theory: AttendanceStats;
  practical: AttendanceStats;
  isShortage: boolean;
  classesNeededForThreshold: number;
  classesCanMiss: number;
}

export interface StudentAttendanceSummary extends AttendanceStats {
  studentId: string;
  bySubject: SubjectAttendanceSummary[];
  shortageSubjects: SubjectAttendanceSummary[];
  theoryOverall: AttendanceStats;
  practicalOverall: AttendanceStats;
}

function emptyStats(): AttendanceStats {
  return { total: 0, present: 0, absent: 0, dutyLeave: 0, attended: 0, percentage: 100 };
}

function finalizeStats(stats: Omit<AttendanceStats, 'attended' | 'percentage'>): AttendanceStats {
  const attended = stats.present + stats.dutyLeave;
  const percentage = stats.total === 0 ? 100 : (attended / stats.total) * 100;
  return {
    ...stats,
    attended,
    percentage,
  };
}

export function calculateClassesNeeded(attended: number, total: number, thresholdPercent: number): number {
  if (total === 0) return 0;
  const current = (attended / total) * 100;
  if (current >= thresholdPercent) return 0;
  const t = thresholdPercent / 100;
  if (t >= 1) return Infinity;
  // (attended + x) / (total + x) >= t  =>  x >= (t*total - attended) / (1 - t)
  return Math.max(0, Math.ceil((t * total - attended) / (1 - t)));
}

export function calculateClassesCanMiss(attended: number, total: number, thresholdPercent: number): number {
  if (total === 0) return 0;
  const t = thresholdPercent / 100;
  if (t <= 0) return total;
  // attended / (total + x) >= t  =>  x <= attended/t - total
  return Math.max(0, Math.floor(attended / t - total));
}

function accumulate(records: AttendanceRecord[], studentId: string): AttendanceStats {
  let present = 0;
  let absent = 0;
  let dutyLeave = 0;
  let total = 0;

  for (const rec of records) {
    const status = rec.entries[studentId];
    if (!status) continue;
    total += 1;
    if (status === 'Present') present += 1;
    else if (status === 'Duty Leave') dutyLeave += 1;
    else absent += 1;
  }

  return finalizeStats({ total, present, absent, dutyLeave });
}

export function getStudentAttendanceSummary(
  student: StudentRecord,
  subjects: SubjectRecord[],
  records: AttendanceRecord[],
  thresholdPercent = 75,
): StudentAttendanceSummary {
  const relevantSubjects = subjects.filter(
    (s) => s.programme === student.programme && s.semester === student.semester,
  );

  const studentRecords = records.filter((r) => Boolean(r.entries[student.id]));

  const bySubject: SubjectAttendanceSummary[] = relevantSubjects.map((subject) => {
    const subjRecs = studentRecords.filter((r) => r.subjectId === subject.id);
    const theoryRecs = subjRecs.filter((r) => r.sessionType === 'Theory');
    const pracRecs = subjRecs.filter((r) => r.sessionType === 'Practical');

    const total = accumulate(subjRecs, student.id);
    const theory = theoryRecs.length > 0 ? accumulate(theoryRecs, student.id) : emptyStats();
    const practical = pracRecs.length > 0 ? accumulate(pracRecs, student.id) : emptyStats();

    return {
      ...total,
      subject,
      theory,
      practical,
      isShortage: total.total > 0 && total.percentage < thresholdPercent,
      classesNeededForThreshold: calculateClassesNeeded(total.attended, total.total, thresholdPercent),
      classesCanMiss: calculateClassesCanMiss(total.attended, total.total, thresholdPercent),
    };
  });

  const overall = accumulate(studentRecords, student.id);
  const theoryOverall = accumulate(
    studentRecords.filter((r) => r.sessionType === 'Theory'),
    student.id,
  );
  const practicalOverall = accumulate(
    studentRecords.filter((r) => r.sessionType === 'Practical'),
    student.id,
  );

  return {
    ...overall,
    studentId: student.id,
    bySubject,
    shortageSubjects: bySubject.filter((s) => s.isShortage),
    theoryOverall,
    practicalOverall,
  };
}

export function getStudentDayStatus(
  studentId: string,
  date: string,
  records: AttendanceRecord[],
): AttendanceStatus[] {
  const result: AttendanceStatus[] = [];
  for (const r of records) {
    if (r.date === date && r.entries[studentId]) {
      result.push(r.entries[studentId]);
    }
  }
  return result;
}

export function getDepartmentAttendanceAverage(
  students: StudentRecord[],
  subjects: SubjectRecord[],
  records: AttendanceRecord[],
  thresholdPercent = 75,
): {
  overallPercentage: number;
  shortageCount: number;
  totalLecturesMarked: number;
  presentCount: number;
  absentCount: number;
  dutyLeaveCount: number;
} {
  let presentCount = 0;
  let absentCount = 0;
  let dutyLeaveCount = 0;
  let shortageCount = 0;

  for (const student of students) {
    const summary = getStudentAttendanceSummary(student, subjects, records, thresholdPercent);
    presentCount += summary.present;
    absentCount += summary.absent;
    dutyLeaveCount += summary.dutyLeave;
    if (summary.total > 0 && summary.percentage < thresholdPercent) {
      shortageCount += 1;
    }
  }

  const totalEntries = presentCount + absentCount + dutyLeaveCount;
  const overallPercentage =
    totalEntries === 0 ? 0 : ((presentCount + dutyLeaveCount) / totalEntries) * 100;

  return {
    overallPercentage,
    shortageCount,
    totalLecturesMarked: records.length,
    presentCount,
    absentCount,
    dutyLeaveCount,
  };
}

export function getAttendanceTone(
  percentage: number,
  threshold = 75,
): 'success' | 'warning' | 'danger' {
  if (percentage < threshold) return 'danger';
  if (percentage < threshold + 8) return 'warning';
  return 'success';
}
