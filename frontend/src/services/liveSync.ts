import { endpoints, type BackendHealthDto } from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';
import { usePhase2Store } from '@/store/usePhase2Store';
import type { HolidayItem } from '@/services/phase2Types';
import type { DayOfWeek, TimetableSlotItem } from '@/utils/timetableConflicts';
import type {
  AcademicSessionRecord,
  FacultyRecord,
  NepCategory,
  PracticalBatch,
  Semester,
  StudentRecord,
  SubjectAllocation,
  SubjectRecord,
} from '@/types/erp';

const DAY_NAMES: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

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
 * Hydrates Zustand stores from live Render ASP.NET Core /api/v1/* endpoints
 * using Promise.allSettled so role-scoped endpoints never block Student/Faculty logins.
 */
export async function hydrateFromLiveApi(): Promise<{ syncedCollections: string[] }> {
  if (!endpoints.isApiMode()) return { syncedCollections: [] };

  const syncedCollections: string[] = [];
  const [
    sessionsRes,
    subjectsRes,
    facultyRes,
    studentsRes,
    allocationsRes,
    holidaysRes,
    slotsRes,
  ] = await Promise.allSettled([
    endpoints.structure.getSessions(),
    endpoints.structure.getSubjects(),
    endpoints.faculty.list(),
    endpoints.students.list(),
    endpoints.allocations.list(),
    endpoints.holidays.list(),
    endpoints.timetable.getSlots(),
  ]);

  const currentDb = useErpStore.getState().db;
  const nextDb = { ...currentDb };
  let dbChanged = false;

  if (sessionsRes.status === 'fulfilled' && Array.isArray(sessionsRes.value.data) && sessionsRes.value.data.length > 0) {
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

  if (subjectsRes.status === 'fulfilled' && Array.isArray(subjectsRes.value.data) && subjectsRes.value.data.length > 0) {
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

  if (facultyRes.status === 'fulfilled' && Array.isArray(facultyRes.value.data) && facultyRes.value.data.length > 0) {
    const mapped: FacultyRecord[] = facultyRes.value.data.map((f) => ({
      id: f.id,
      employeeId: f.employeeId,
      name: f.fullName,
      email: f.email,
      designation: f.designation,
      qualification: f.qualification || 'M.Sc. / MCA',
      specialization: f.specialization || 'Computer Science & Applications',
      maxWeeklyLoad: f.maxWeeklyLoad,
      permissionFlags: (f.permissionFlags || []) as FacultyRecord['permissionFlags'],
      status: f.status === 'OnLeave' ? 'On Leave' : 'Active',
    }));
    nextDb.faculty = mapped;
    dbChanged = true;
    syncedCollections.push('faculty');
  }

  if (studentsRes.status === 'fulfilled' && Array.isArray(studentsRes.value.data) && studentsRes.value.data.length > 0) {
    const mapped: StudentRecord[] = studentsRes.value.data.map((st) => ({
      id: st.id,
      prn: st.collegePrn,
      rollNo: st.rollNo,
      name: st.fullName,
      email: st.email,
      programme: 'BCA',
      year: 'TY',
      semester: 5,
      division: 'A',
      batch: (st.batch as StudentRecord['batch']) || 'P1',
      admissionYear: String(st.admissionYear),
      status: (st.status as StudentRecord['status']) || 'Active',
      enrolledOn: new Date().toISOString().slice(0, 10),
      sessionId: st.sessionId,
      phone: st.phone || '',
    }));
    nextDb.students = mapped;
    dbChanged = true;
    syncedCollections.push('students');
  }

  if (allocationsRes.status === 'fulfilled' && Array.isArray(allocationsRes.value.data) && allocationsRes.value.data.length > 0) {
    const mapped: SubjectAllocation[] = allocationsRes.value.data.map((a) => ({
      id: a.id,
      sessionId: a.sessionId,
      subjectId: a.subjectId,
      programme: 'BCA',
      year: 'TY',
      semester: 5,
      division: 'A',
      batch: (a.batch && a.batch !== 'ALL' ? a.batch : undefined) as PracticalBatch | undefined,
      theoryFacultyId: a.theoryFacultyId || a.labFacultyId || '',
      labFacultyId: a.labFacultyId || undefined,
      weeklyHours: a.weeklyHrs,
      isCrossDeptOverride: Boolean(a.overrideNote),
      updatedAt: new Date().toISOString(),
    }));
    nextDb.allocations = mapped;
    dbChanged = true;
    syncedCollections.push('allocations');
  }

  if (dbChanged) {
    useErpStore.setState({ db: nextDb });
  }

  const p2Patch: Partial<ReturnType<typeof usePhase2Store.getState>> = {};

  if (holidaysRes.status === 'fulfilled' && Array.isArray(holidaysRes.value.data) && holidaysRes.value.data.length > 0) {
    const mapped: HolidayItem[] = holidaysRes.value.data.map((h) => ({
      date: h.holidayDate,
      label: h.label,
      type: h.eventType,
    }));
    p2Patch.holidays = mapped;
    syncedCollections.push('holidays');
  }

  if (slotsRes.status === 'fulfilled' && Array.isArray(slotsRes.value.data) && slotsRes.value.data.length > 0) {
    const erpState = useErpStore.getState().db;
    const mapped: TimetableSlotItem[] = slotsRes.value.data.map((sl) => {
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
        status: sl.isCancelled ? 'Cancelled' : 'Scheduled',
        cancelReason: sl.cancelReason ?? undefined,
        isPublished: sl.isPublished ?? true,
      };
    });
    p2Patch.timetable = mapped;
    syncedCollections.push('timetable');
  }

  if (Object.keys(p2Patch).length > 0) {
    usePhase2Store.setState(p2Patch);
  }

  return { syncedCollections };
}
