import { create } from 'zustand';
import { endpoints } from '@/services/endpoints';
import { hydrateFromLiveApi } from '@/services/liveSync';
import { loadMockDb, resetMockDb, saveMockDb, type MockDatabase } from '@/services/mockDb';
import type {
  AcademicYear,
  AuditLogEntry,
  CsvDryRunRow,
  Division,
  PracticalBatch,
  Programme,
  Semester,
  StudentEnrolmentHistory,
  StudentRecord,
  SubjectAllocation,
} from '@/types/erp';

interface RolloverPreviewRow {
  fromLabel: string;
  toLabel: string;
  count: number;
  action: 'Promote' | 'Graduate' | 'Hold';
}

interface ErpState {
  db: MockDatabase;
  commitStudentImport: (
    rows: CsvDryRunRow[],
    actor: { id: string; name: string; role: 'student' | 'staff' | 'hod' },
  ) => { imported: number; skipped: number; tempCredentials: { prn: string; name: string; tempPassword: string }[] };
  previewSemesterRollover: () => RolloverPreviewRow[];
  executeSemesterRollover: (
    newLabel: string,
    newTerm: 'Odd' | 'Even',
    actor: { id: string; name: string; role: 'student' | 'staff' | 'hod' },
  ) => { promoted: number; graduated: number; held: number; newSessionId: string };
  upsertAllocation: (
    payload: {
      subjectId: string;
      programme: Programme;
      year: AcademicYear;
      semester: Semester;
      division: Division;
      batch?: PracticalBatch;
      theoryFacultyId: string;
      labFacultyId?: string;
      weeklyHours: number;
      overrideNote?: string;
    },
    actor: { id: string; name: string; role: 'student' | 'staff' | 'hod' },
  ) => SubjectAllocation;
  removeAllocation: (
    allocationId: string,
    actor: { id: string; name: string; role: 'student' | 'staff' | 'hod' },
  ) => void;
  clonePreviousTermAllocations: (
    actor: { id: string; name: string; role: 'student' | 'staff' | 'hod' },
  ) => number;
  resetAllDemoData: () => void;
}

function appendAudit(db: MockDatabase, entry: Omit<AuditLogEntry, 'id' | 'createdAt' | 'ipAddress'>): void {
  db.auditLogs.unshift({
    ...entry,
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    ipAddress: '10.14.0.4',
    createdAt: new Date().toISOString(),
  });
}

function nextAcademicStep(year: AcademicYear, sem: Semester): { year: AcademicYear; sem: Semester; graduate: boolean } {
  if (sem === 1) return { year: 'FY', sem: 2, graduate: false };
  if (sem === 2) return { year: 'SY', sem: 3, graduate: false };
  if (sem === 3) return { year: 'SY', sem: 4, graduate: false };
  if (sem === 4) return { year: 'TY', sem: 5, graduate: false };
  if (sem === 5) return { year: 'TY', sem: 6, graduate: false };
  return { year, sem: 6, graduate: true };
}

export const useErpStore = create<ErpState>((set, get) => ({
  db: loadMockDb(),

  commitStudentImport: (rows, actor) => {
    const db = structuredClone(get().db);
    const activeSession = db.sessions.find((s) => s.isActive) || db.sessions[0];
    const validRows = rows.filter((r) => r.isValid && r.normalized);
    const tempCredentials: { prn: string; name: string; tempPassword: string }[] = [];

    for (const row of validRows) {
      const n = row.normalized!;
      const tempPw = `Maca@${Math.floor(1000 + Math.random() * 9000)}`;
      const newStu: StudentRecord = {
        ...n,
        id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        enrolledOn: new Date().toISOString().slice(0, 10),
        sessionId: activeSession.id,
        tempPasswordIssued: tempPw,
      };
      db.students.unshift(newStu);
      tempCredentials.push({ prn: n.prn, name: n.name, tempPassword: tempPw });
    }

    appendAudit(db, {
      actorUserId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'BULK_STUDENT_CSV_IMPORT',
      entityType: 'students',
      entityId: activeSession.id,
      reason: `Imported ${validRows.length} valid student(s); skipped ${rows.length - validRows.length} invalid row(s).`,
      beforeJson: { studentCount: get().db.students.length },
      afterJson: { studentCount: db.students.length, importedPrns: tempCredentials.map((c) => c.prn) },
    });

    saveMockDb(db);
    set({ db });
    return {
      imported: validRows.length,
      skipped: rows.length - validRows.length,
      tempCredentials,
    };
  },

  previewSemesterRollover: () => {
    const students = get().db.students;
    const buckets = new Map<string, RolloverPreviewRow>();

    for (const stu of students) {
      if (stu.status === 'Alumni') continue;
      if (stu.status === 'Detained') {
        const key = `${stu.programme} ${stu.year} Sem ${stu.semester} (Detained)`;
        const existing = buckets.get(key);
        if (existing) existing.count += 1;
        else {
          buckets.set(key, {
            fromLabel: `${stu.programme} ${stu.year} Sem ${stu.semester}`,
            toLabel: 'Hold (Same Sem)',
            count: 1,
            action: 'Hold',
          });
        }
        continue;
      }

      const next = nextAcademicStep(stu.year, stu.semester);
      const fromLabel = `${stu.programme} ${stu.year} Sem ${stu.semester}`;
      const toLabel = next.graduate ? 'Alumni (Read-Only)' : `${stu.programme} ${next.year} Sem ${next.sem}`;
      const key = `${fromLabel}->${toLabel}`;
      const existing = buckets.get(key);
      if (existing) existing.count += 1;
      else {
        buckets.set(key, {
          fromLabel,
          toLabel,
          count: 1,
          action: next.graduate ? 'Graduate' : 'Promote',
        });
      }
    }

    return Array.from(buckets.values());
  },

  executeSemesterRollover: (newLabel, newTerm, actor) => {
    const db = structuredClone(get().db);
    const oldActive = db.sessions.find((s) => s.isActive);
    const newSessionId = `sess-${newLabel.replace(/\D/g, '')}-${newTerm.toLowerCase()}-${Date.now().toString().slice(-3)}`;

    // Deactivate previous active session (history stays immutable!)
    for (const s of db.sessions) s.isActive = false;
    db.sessions.push({
      id: newSessionId,
      label: newLabel,
      term: newTerm,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 150 * 86400000).toISOString().slice(0, 10),
      isActive: true,
    });

    let promoted = 0;
    let graduated = 0;
    let held = 0;
    const now = new Date().toISOString();

    for (const stu of db.students) {
      if (stu.status === 'Alumni') continue;

      // Snapshot old enrolment before promoting
      const snapshot: StudentEnrolmentHistory = {
        id: `enr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        studentId: stu.id,
        sessionId: oldActive?.id || stu.sessionId,
        programme: stu.programme,
        year: stu.year,
        semester: stu.semester,
        division: stu.division,
        batch: stu.batch,
        rollNo: stu.rollNo,
        status: stu.status,
        promotedAt: now,
      };
      db.enrolments.unshift(snapshot);

      if (stu.status === 'Detained') {
        stu.sessionId = newSessionId;
        held += 1;
        continue;
      }

      const next = nextAcademicStep(stu.year, stu.semester);
      if (next.graduate) {
        stu.status = 'Alumni';
        stu.sessionId = newSessionId;
        graduated += 1;
      } else {
        stu.year = next.year;
        stu.semester = next.sem;
        stu.sessionId = newSessionId;
        promoted += 1;
      }
    }

    appendAudit(db, {
      actorUserId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'SEMESTER_ROLLOVER_EXECUTED',
      entityType: 'academic_sessions',
      entityId: newSessionId,
      reason: `ACID Rollover to ${newLabel} (${newTerm}): ${promoted} promoted, ${graduated} graduated, ${held} held.`,
      beforeJson: { previousSession: oldActive ? `${oldActive.label} ${oldActive.term}` : null },
      afterJson: { newSession: `${newLabel} ${newTerm}`, promoted, graduated, held },
    });

    saveMockDb(db);
    set({ db });
    return { promoted, graduated, held, newSessionId };
  },

  upsertAllocation: (payload, actor) => {
    const db = structuredClone(get().db);
    const activeSession = db.sessions.find((s) => s.isActive) || db.sessions[0];
    const existingIdx = db.allocations.findIndex(
      (a) =>
        a.sessionId === activeSession.id &&
        a.subjectId === payload.subjectId &&
        a.division === payload.division &&
        (a.batch || '') === (payload.batch || ''),
    );

    const record: SubjectAllocation = {
      id: existingIdx >= 0 ? db.allocations[existingIdx].id : `alloc-${Date.now()}`,
      sessionId: activeSession.id,
      ...payload,
      updatedAt: new Date().toISOString(),
    };

    const before = existingIdx >= 0 ? { ...db.allocations[existingIdx] } : null;
    if (existingIdx >= 0) db.allocations[existingIdx] = record;
    else db.allocations.unshift(record);

    appendAudit(db, {
      actorUserId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: existingIdx >= 0 ? 'ALLOCATION_UPDATED' : 'ALLOCATION_CREATED',
      entityType: 'subject_allocations',
      entityId: record.id,
      reason: payload.overrideNote
        ? `HOD Overload Override: ${payload.overrideNote}`
        : 'Updated subject-to-faculty allocation.',
      beforeJson: before,
      afterJson: { ...record },
    });

    saveMockDb(db);
    set({ db });

    if (endpoints.isApiMode()) {
      void endpoints.structure
        .getCohorts(payload.programme)
        .then((res) => {
          const cohort = res.data.find(
            (c) => c.year === payload.year && c.semester === payload.semester && c.division === payload.division,
          ) ?? res.data[0];
          if (!cohort) return;
          return endpoints.allocations
            .create({
              sessionId: activeSession.id,
              subjectId: payload.subjectId,
              cohortId: cohort.id,
              batch: payload.batch ?? null,
              theoryFacultyId: payload.theoryFacultyId || null,
              labFacultyId: payload.labFacultyId || null,
              weeklyHrs: payload.weeklyHours,
              overrideNote: payload.overrideNote ?? null,
            })
            .then(() => hydrateFromLiveApi());
        })
        .catch(() => undefined);
    }

    return record;
  },

  removeAllocation: (allocationId, actor) => {
    const db = structuredClone(get().db);
    const target = db.allocations.find((a) => a.id === allocationId);
    if (!target) return;
    db.allocations = db.allocations.filter((a) => a.id !== allocationId);

    if (endpoints.isApiMode()) {
      void endpoints.allocations.remove(allocationId).catch(() => undefined);
    }

    appendAudit(db, {
      actorUserId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'ALLOCATION_REMOVED',
      entityType: 'subject_allocations',
      entityId: allocationId,
      reason: 'Removed subject allocation from active session.',
      beforeJson: { ...target },
      afterJson: null,
    });

    saveMockDb(db);
    set({ db });
  },

  clonePreviousTermAllocations: (actor) => {
    const db = structuredClone(get().db);
    const activeSession = db.sessions.find((s) => s.isActive) || db.sessions[0];
    let cloned = 0;

    for (const prev of db.previousAllocations) {
      const exists = db.allocations.some(
        (a) =>
          a.sessionId === activeSession.id &&
          a.subjectId === prev.subjectId &&
          a.division === prev.division &&
          (a.batch || '') === (prev.batch || ''),
      );
      if (!exists) {
        db.allocations.push({
          ...prev,
          id: `alloc-clone-${Date.now()}-${cloned}`,
          sessionId: activeSession.id,
          updatedAt: new Date().toISOString(),
        });
        cloned += 1;
      }
    }

    if (cloned > 0) {
      appendAudit(db, {
        actorUserId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'ALLOCATIONS_CLONED_PREV_TERM',
        entityType: 'subject_allocations',
        entityId: activeSession.id,
        reason: `Cloned ${cloned} missing allocation(s) from previous academic term.`,
        beforeJson: null,
        afterJson: { clonedCount: cloned },
      });
      saveMockDb(db);
      set({ db });
    }
    return cloned;
  },

  resetAllDemoData: () => {
    const fresh = resetMockDb();
    set({ db: fresh });
  },
}));
