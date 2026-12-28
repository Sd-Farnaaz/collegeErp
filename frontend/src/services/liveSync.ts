import { endpoints, type BackendCohortDto, type BackendHealthDto } from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';
import { usePhase2Store } from '@/store/usePhase2Store';
import { usePhase3Store, type AssignmentItem, type PedagogyTag, type SubmissionAttempt, type SubmissionStatus, type TeachingPlanUnit } from '@/store/usePhase3Store';
import { useNotificationStore, type AppNotification } from '@/store/useNotificationStore';
import type { AttendanceSessionRecord } from '@/services/phase2Types';
import type { HolidayItem } from '@/services/phase2Types';
import type { DayOfWeek, TimetableSlotItem } from '@/utils/timetableConflicts';
import type {
  AcademicSessionRecord,
  Division,
  FacultyRecord,
  NepCategory,
  PracticalBatch,
  Programme,
  Semester,
  StudentRecord,
  SubjectAllocation,
  SubjectRecord,
} from '@/types/erp';

const DAY_NAMES: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

let cachedCohorts: BackendCohortDto[] = [];
export function getCachedCohorts(): BackendCohortDto[] {
  return cachedCohorts;
}

export async function checkBackendHealth(): Promise<{
  reachable: boolean;
  dbConnected: boolean;
  data?: BackendHealthDto;
}> {
  try {
    const res = await endpoints.health.check(true);
    return {
      reachable: res.data.status === 'ok',
      dbConnected: res.data.database === 'connected',
      data: res.data,
    };
  } catch {
    return { reachable: false, dbConnected: false };
  }
}

/**
 * Hydrates Zustand stores strictly from live Render ASP.NET Core /api/v1/* endpoints.
 */
export async function hydrateFromLiveApi(role?: 'student' | 'staff' | 'hod'): Promise<{ syncedCollections: string[] }> {
  if (!endpoints.isApiMode()) return { syncedCollections: [] };

  const syncedCollections: string[] = [];
  const [
    sessionsRes,
    cohortsRes,
    subjectsRes,
    facultyRes,
    studentsRes,
    allocationsRes,
    holidaysRes,
    slotsRes,
    mySlotsRes,
    myAttendanceRes,
    attSessionsRes,
    syllabusRes,
    assignmentsRes,
    noticesRes,
  ] = await Promise.allSettled([
    endpoints.structure.getSessions(),
    endpoints.structure.getCohorts(),
    endpoints.structure.getSubjects(),
    endpoints.faculty.list(),
    role === 'student' ? Promise.resolve({ data: [] }) : endpoints.students.list(),
    role === 'student' ? Promise.resolve({ data: [] }) : endpoints.allocations.list(),
    endpoints.holidays.list(),
    role === 'student' ? Promise.resolve({ data: [] }) : endpoints.timetable.getSlots(),
    role === 'student' || role === 'staff' ? endpoints.timetable.me() : Promise.resolve({ data: [] }),
    role === 'student' ? endpoints.attendance.me() : Promise.resolve({ data: null }),
    role === 'staff' || role === 'hod' ? endpoints.attendance.getSessions() : Promise.resolve({ data: [] }),
    endpoints.syllabus.list(),
    endpoints.assignments.list(),
    endpoints.notices.list(),
  ]);

  if (cohortsRes.status === 'fulfilled' && Array.isArray(cohortsRes.value.data)) {
    cachedCohorts = cohortsRes.value.data;
    syncedCollections.push('cohorts');
  }

  const cohortById = new Map(cachedCohorts.map((c) => [c.id, c]));

  const currentDb = useErpStore.getState().db;
  const nextDb = { ...currentDb };
  let dbChanged = false;

  if (sessionsRes.status === 'fulfilled' && Array.isArray(sessionsRes.value.data)) {
    const mapped: AcademicSessionRecord[] = sessionsRes.value.data.map((s) => ({
      id: s.id,
      label: s.sessionLabel,
      term: s.term,
      startDate: s.startDate,
      endDate: s.endDate,
      isActive: s.isActive,
    }));
    nextDb.sessions = mapped;
    dbChanged = true;
    syncedCollections.push('sessions');
  }

  if (subjectsRes.status === 'fulfilled' && Array.isArray(subjectsRes.value.data)) {
    const mapped: SubjectRecord[] = subjectsRes.value.data.map((sub) => ({
      id: sub.id,
      code: sub.code,
      name: sub.name,
      shortName: sub.shortName,
      programme: sub.programmeCode,
      year: sub.year,
      semester: sub.semester as Semester,
      credits: sub.credits,
      type: sub.subjectType,
      nepCategory: (sub.nepCategory || 'Major') as NepCategory,
      theoryHoursPerWeek: sub.theoryHrsPerWeek,
      practicalHoursPerWeek: sub.practicalHrsPerWeek,
    }));
    nextDb.subjects = mapped;
    dbChanged = true;
    syncedCollections.push('subjects');
  }

  if (facultyRes.status === 'fulfilled' && Array.isArray(facultyRes.value.data)) {
    const activeFaculty = facultyRes.value.data.filter((f) => f.status !== 'Relieved');
    const mapped: FacultyRecord[] = activeFaculty.map((f) => ({
      id: f.id,
      employeeId: f.employeeId,
      name: f.fullName,
      email: f.email,
      designation: f.designation,
      qualification: f.qualification || 'MCA / M.Sc. (CS)',
      specialization: f.specialization || 'Computer Science & Applications',
      maxWeeklyLoad: f.maxWeeklyLoad,
      permissionFlags: (f.permissionFlags || []) as FacultyRecord['permissionFlags'],
      status: f.status === 'OnLeave' ? 'On Leave' : 'Active',
    }));
    nextDb.faculty = mapped;
    dbChanged = true;
    syncedCollections.push('faculty');
  }

  if (studentsRes.status === 'fulfilled' && Array.isArray(studentsRes.value.data)) {
    const mapped: StudentRecord[] = studentsRes.value.data.map((st) => {
      const cohort = cohortById.get(st.cohortId);
      return {
        id: st.id,
        prn: st.collegePrn,
        rollNo: st.rollNo,
        name: st.fullName,
        email: st.email,
        programme: (cohort?.programmeCode ?? 'BCA') as Programme,
        year: (cohort?.year ?? 'TY') as StudentRecord['year'],
        semester: (cohort?.semester ?? 5) as Semester,
        division: (cohort?.division ?? 'A') as Division,
        batch: (st.batch as PracticalBatch) || 'P1',
        admissionYear: String(st.admissionYear),
        status: (st.status as StudentRecord['status']) || 'Active',
        enrolledOn: new Date().toISOString().slice(0, 10),
        sessionId: st.sessionId,
        phone: st.phone || '',
      };
    });
    nextDb.students = mapped;
    dbChanged = true;
    syncedCollections.push('students');
  }

  if (allocationsRes.status === 'fulfilled' && Array.isArray(allocationsRes.value.data)) {
    const mapped: SubjectAllocation[] = allocationsRes.value.data.map((a) => {
      const cohort = cohortById.get(a.cohortId);
      return {
        id: a.id,
        sessionId: a.sessionId,
        subjectId: a.subjectId,
        programme: (cohort?.programmeCode ?? 'BCA') as Programme,
        year: (cohort?.year ?? 'TY') as SubjectAllocation['year'],
        semester: (cohort?.semester ?? 5) as Semester,
        division: (cohort?.division ?? 'A') as Division,
        batch: (a.batch && a.batch !== 'ALL' ? a.batch : undefined) as PracticalBatch | undefined,
        theoryFacultyId: a.theoryFacultyId || a.labFacultyId || '',
        labFacultyId: a.labFacultyId || undefined,
        weeklyHours: a.weeklyHrs,
        isCrossDeptOverride: Boolean(a.overrideNote),
        updatedAt: new Date().toISOString(),
      };
    });
    nextDb.allocations = mapped;
    dbChanged = true;
    syncedCollections.push('allocations');
  }

  if (dbChanged) {
    useErpStore.setState({ db: nextDb });
  }

  const p2Patch: Partial<ReturnType<typeof usePhase2Store.getState>> = {};

  if (holidaysRes.status === 'fulfilled' && Array.isArray(holidaysRes.value.data)) {
    const mapped: HolidayItem[] = holidaysRes.value.data.map((h) => ({
      date: h.holidayDate,
      label: h.label,
      type: h.eventType,
    }));
    p2Patch.holidays = mapped;
    syncedCollections.push('holidays');
  }

  const rawSlots =
    mySlotsRes.status === 'fulfilled' && Array.isArray(mySlotsRes.value.data) && mySlotsRes.value.data.length > 0
      ? mySlotsRes.value.data
      : slotsRes.status === 'fulfilled' && Array.isArray(slotsRes.value.data)
        ? slotsRes.value.data
        : null;

  if (rawSlots) {
    const erpState = useErpStore.getState().db;
    const mapped: TimetableSlotItem[] = rawSlots
      .filter((sl) => sl.status !== 'Cancelled')
      .map((sl) => {
        const alloc = erpState.allocations.find((a) => a.id === sl.allocationId);
        const sub = erpState.subjects.find((s) => s.id === alloc?.subjectId);
        const facId = sl.sessionType === 'Practical' ? alloc?.labFacultyId : alloc?.theoryFacultyId;
        const fac = erpState.faculty.find((f) => f.id === facId);
        return {
          id: sl.id,
          day: DAY_NAMES[Math.max(0, Math.min(5, (sl.dayOfWeek || 1) - 1))],
          startTime: sl.startTime.slice(0, 5),
          endTime: sl.endTime.slice(0, 5),
          subjectId: alloc?.subjectId || '',
          subjectCode: sub?.code || 'SUB',
          subjectName: sub?.name || 'Scheduled Course',
          facultyId: facId || '',
          facultyName: fac?.name || 'Department Faculty',
          programme: alloc?.programme || 'BCA',
          semester: alloc?.semester || 5,
          division: alloc?.division || 'A',
          batch: (sl.batch && sl.batch !== 'ALL' ? sl.batch : undefined) as TimetableSlotItem['batch'],
          sessionType: sl.sessionType,
          room: sl.roomCode,
          status: 'Scheduled',
          isPublished: sl.status === 'Published',
        };
      });
    p2Patch.timetable = mapped;
    syncedCollections.push('timetable');
  }

  if (myAttendanceRes.status === 'fulfilled' && myAttendanceRes.value.data && typeof myAttendanceRes.value.data === 'object') {
    const data = myAttendanceRes.value.data as { subjects?: Array<{ subjectCode?: string; subjectName?: string; presentCount?: number; absentCount?: number; dutyLeaveCount?: number }> };
    if (Array.isArray(data.subjects)) {
      p2Patch.subjectHealth = data.subjects.map((sub) => ({
        code: sub.subjectCode || 'SUB',
        name: sub.subjectName || 'Subject',
        present: sub.presentCount ?? 0,
        absent: sub.absentCount ?? 0,
        dutyLeave: sub.dutyLeaveCount ?? 0,
      }));
      syncedCollections.push('myAttendance');
    }
  }

  if (attSessionsRes.status === 'fulfilled' && Array.isArray(attSessionsRes.value.data)) {
    const mappedAtt: AttendanceSessionRecord[] = attSessionsRes.value.data.map((s: Record<string, unknown>) => ({
      id: String(s.id),
      slotId: String(s.slotId ?? ''),
      date: String(s.sessionDate ?? new Date().toISOString().slice(0, 10)),
      subjectId: String(s.subjectId ?? ''),
      subjectCode: String(s.subjectCode ?? 'SUB'),
      subjectName: String(s.subjectName ?? 'Lecture'),
      facultyId: String(s.facultyId ?? ''),
      facultyName: String(s.facultyName ?? 'Faculty'),
      programme: 'BCA',
      semester: 5,
      division: 'A',
      sessionType: s.sessionType === 'Practical' ? 'Practical' : 'Theory',
      unitNumber: Number(s.unitNo ?? 1),
      topicCovered: String(s.topicCovered ?? ''),
      room: String(s.roomCode ?? 'Room'),
      entries: {},
      lockedDlStudentIds: [],
      markedAt: String(s.markedAt ?? s.createdAt ?? new Date().toISOString()),
      editHistory: [],
    }));
    p2Patch.sessions = mappedAtt;
    syncedCollections.push('attendanceSessions');
  }

  if (Object.keys(p2Patch).length > 0) {
    usePhase2Store.setState(p2Patch);
  }

  const p3Patch: Partial<ReturnType<typeof usePhase3Store.getState>> = {};

  if (syllabusRes.status === 'fulfilled' && Array.isArray(syllabusRes.value.data)) {
    const mapped: TeachingPlanUnit[] = syllabusRes.value.data.map((u) => ({
      id: u.id,
      subjectCode: u.subjectCode || 'SUB',
      subjectName: u.subjectName || 'Course Unit',
      division: 'A',
      unitNumber: u.unitNo,
      title: u.title,
      plannedHours: u.plannedHrs,
      completedHours: u.completedHrs,
      targetWeek: u.targetWeek || 'Week 1',
      pedagogy: (u.pedagogy as PedagogyTag) || 'Board',
      remarks: u.remarks || '',
    }));
    p3Patch.teachingPlan = mapped;
    syncedCollections.push('syllabus');
  }

  if (assignmentsRes.status === 'fulfilled' && Array.isArray(assignmentsRes.value.data)) {
    const mapped: AssignmentItem[] = assignmentsRes.value.data.map((a) => ({
      id: a.id,
      subjectCode: a.subjectCode || 'SUB',
      subjectName: a.subjectName || 'Course Assignment',
      cohort: 'TY BCA',
      type: a.type === 'LabJournal' ? 'Lab Journal' : a.type,
      title: a.title,
      instructions: a.instructions || '',
      maxMarks: a.maxMarks,
      dueDate: a.dueAt.slice(0, 10),
      allowLate: a.allowLate,
      latePenaltyPct: a.latePenaltyPct,
      allowResubmission: a.allowResubmission,
      rubric: [],
      createdAt: (a.createdAt || new Date().toISOString()).slice(0, 10),
    }));
    p3Patch.assignments = mapped;
    syncedCollections.push('assignments');

    if (role === 'staff' || role === 'hod') {
      const subResults = await Promise.allSettled(
        mapped.map((asg) => endpoints.assignments.listSubmissions(asg.id)),
      );
      const allSubs: SubmissionAttempt[] = [];
      subResults.forEach((sr, idx) => {
        if (sr.status === 'fulfilled' && Array.isArray(sr.value.data)) {
          sr.value.data.forEach((raw: Record<string, unknown>) => {
            allSubs.push({
              id: String(raw.id),
              assignmentId: mapped[idx].id,
              studentId: String(raw.studentId ?? ''),
              studentName: String(raw.studentName ?? 'Student'),
              rollNo: String(raw.rollNo ?? '—'),
              attemptNo: Number(raw.attemptNo ?? 1),
              isLatest: raw.isLatest !== false,
              submittedAt: String(raw.submittedAt ?? new Date().toISOString()),
              isLate: Boolean(raw.isLate),
              fileName: raw.fileKey ? String(raw.fileKey) : undefined,
              githubUrl: raw.githubUrl ? String(raw.githubUrl) : undefined,
              studentNote: raw.studentNote ? String(raw.studentNote) : undefined,
              status: (raw.status === 'Evaluated' || raw.status === 'Resubmission Req' ? raw.status : 'Submitted') as SubmissionStatus,
              rawMarks: typeof raw.rawMarks === 'number' ? raw.rawMarks : undefined,
              finalMarks: typeof raw.finalMarks === 'number' ? raw.finalMarks : undefined,
              feedback: raw.feedback ? String(raw.feedback) : undefined,
            });
          });
        }
      });
      p3Patch.submissions = allSubs;
      syncedCollections.push('submissions');
    }
  }

  if (Object.keys(p3Patch).length > 0) {
    usePhase3Store.setState(p3Patch);
  }

  if (noticesRes.status === 'fulfilled' && Array.isArray(noticesRes.value.data)) {
    const mapNoticeCategory = (cat: string): 'Academic' | 'Attendance' | 'Event' | 'Departmental' | 'Examination' => {
      if (cat === 'Academic' || cat === 'Attendance' || cat === 'Event') return cat;
      if (cat === 'Exam') return 'Examination';
      return 'Departmental';
    };
    useErpStore.setState((s) => ({
      db: {
        ...s.db,
        publicNotices: noticesRes.value.data.map((n) => ({
          id: n.id,
          title: n.title,
          category: mapNoticeCategory(n.category),
          summary: n.body,
          date: (n.createdAt || new Date().toISOString()).slice(0, 10),
          pinned: n.pinned,
        })),
      },
    }));
    const mappedNotifs: AppNotification[] = noticesRes.value.data.map((n) => {
      const defaultLink =
        role === 'student'
          ? n.category === 'Assignment'
            ? '/student/assignments'
            : n.category === 'Attendance'
              ? '/student/attendance'
              : '/student/notices'
          : role === 'hod'
            ? '/hod/notices-calendar'
            : '/staff/dashboard';
      return {
        id: n.id,
        title: n.title,
        message: n.body,
        category: n.category === 'Attendance' ? 'Attendance' : n.category === 'Assignment' ? 'Tasks' : 'Circulars',
        timeLabel: (n.createdAt || new Date().toISOString()).slice(0, 10),
        createdAt: n.createdAt || new Date().toISOString(),
        read: Boolean(n.isRead),
        linkTo: defaultLink,
        roles: ['public', 'student', 'staff', 'hod'],
      };
    });
    useNotificationStore.setState({ items: mappedNotifs });
    syncedCollections.push('notices');
  }

  return { syncedCollections };
}
