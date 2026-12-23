import { create } from 'zustand';
import type {
  ApplicationRecord,
  AssessmentAttempt,
  AssessmentRecord,
  AssignmentRecord,
  AssignmentSubmission,
  AttendanceRecord,
  AttendanceStatus,
  AuthSession,
  DemoUser,
  ErpDatabase,
  ErpSettings,
  FacultyRecord,
  InternshipDiaryEntry,
  InternshipRecord,
  LabIssueRecord,
  LostFoundItem,
  NoticeCategory,
  NoticeRecord,
  NotificationItem,
  ProjectRecord,
  StaffLeaveRecord,
  StudentRecord,
  StudyMaterial,
  SupportTicket,
  TimetableSlot,
  ToastMessage,
  UserRole,
} from '@/types/erp';
import { createSeedDatabase } from '@/mocks/seedData';
import { clearDatabase, clearSession, loadDatabase, loadSession, saveDatabase, saveSession } from '@/services/storage';
import { makeId, makeReferenceId, todayIso } from '@/utils/format';

interface ErpState {
  db: ErpDatabase;
  session: AuthSession | null;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  toasts: ToastMessage[];

  // Toast helpers
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Layout helpers
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;

  // Auth
  login: (email: string, password: string, rememberMe: boolean) => { ok: true; user: DemoUser } | { ok: false; error: string };
  logout: () => void;
  resetDemoData: () => void;

  // Student Profile
  updateStudentContact: (studentId: string, data: Pick<StudentRecord, 'phone' | 'parentPhone' | 'address' | 'city'>) => void;

  // Staff / HOD Student & Faculty Management
  addStudent: (student: Omit<StudentRecord, 'id'>) => void;
  updateStudent: (studentId: string, patch: Partial<StudentRecord>) => void;
  addFaculty: (faculty: Omit<FacultyRecord, 'id'>) => void;
  updateFaculty: (facultyId: string, patch: Partial<FacultyRecord>) => void;
  updateSubjectFaculty: (subjectId: string, facultyId: string, labFacultyId?: string) => void;
  toggleAcademicStructureActive: (id: string) => void;

  // Attendance (interconnected Staff -> Student -> HOD)
  markAttendance: (payload: {
    date: string;
    subjectId: string;
    sessionType: 'Theory' | 'Practical';
    facultyId: string;
    programme: 'BCA' | 'BCS';
    semester: 1 | 2 | 3 | 4 | 5 | 6;
    division: 'A' | 'B';
    batch?: 'P1' | 'P2' | 'P3';
    topicCovered: string;
    entries: Record<string, AttendanceStatus>;
  }) => void;
  updateAttendanceEntry: (recordId: string, studentId: string, status: AttendanceStatus) => void;

  // Timetable
  addTimetableSlot: (slot: Omit<TimetableSlot, 'id'>) => void;
  updateTimetableSlot: (slotId: string, patch: Partial<TimetableSlot>) => void;
  deleteTimetableSlot: (slotId: string) => void;

  // Study Materials
  addMaterial: (material: Omit<StudyMaterial, 'id' | 'downloads' | 'uploadedAt'>) => void;
  deleteMaterial: (materialId: string) => void;
  incrementMaterialDownload: (materialId: string) => void;

  // Assignments & Submissions (interconnected Staff -> Student -> Staff -> Student)
  createAssignment: (assignment: Omit<AssignmentRecord, 'id' | 'createdAt'>) => void;
  updateAssignment: (id: string, patch: Partial<AssignmentRecord>) => void;
  submitAssignment: (submission: Omit<AssignmentSubmission, 'id' | 'submittedAt' | 'attempt'>) => void;
  evaluateSubmission: (submissionId: string, marks: number, feedback: string, evaluatorId: string) => void;

  // LLE Assessments
  createAssessment: (assessment: Omit<AssessmentRecord, 'id' | 'createdAt'>) => void;
  submitAssessmentAttempt: (payload: {
    assessmentId: string;
    studentId: string;
    answers: Record<string, string | number>;
    startedAt: string;
  }) => AssessmentAttempt;
  evaluateAssessmentAttempt: (attemptId: string, shortAnswerScore: number, feedback: string, evaluatorId: string) => void;

  // Applications (Student -> Staff/HOD -> Student)
  submitApplication: (payload: Omit<ApplicationRecord, 'id' | 'referenceId' | 'status' | 'submittedAt'>) => ApplicationRecord;
  reviewApplication: (id: string, status: ApplicationRecord['status'], reviewerId: string, remarks: string) => void;

  // Lab Issues (Student -> Staff -> HOD)
  reportLabIssue: (payload: Omit<LabIssueRecord, 'id' | 'referenceId' | 'status' | 'reportedAt' | 'updatedAt'>) => LabIssueRecord;
  updateLabIssueStatus: (issueId: string, status: LabIssueRecord['status'], resolutionNote?: string) => void;

  // Final-Year Projects (Student -> HOD -> Staff -> Student)
  registerOrUpdateProject: (payload: Omit<ProjectRecord, 'id' | 'submittedAt' | 'status' | 'feedback' | 'documents'> & { id?: string }) => ProjectRecord;
  approveProjectAndAssignGuide: (projectId: string, status: ProjectRecord['status'], guideFacultyId: string | undefined, hodRemarks: string) => void;
  addProjectFeedback: (projectId: string, authorId: string, authorName: string, comment: string) => void;
  updateProjectProgress: (projectId: string, progressPercent: number, milestoneId?: string, milestoneStatus?: 'Pending' | 'In Progress' | 'Completed') => void;
  addProjectDocument: (projectId: string, label: string, fileName: string, fileSize: string) => void;

  // Internships & OJT
  registerInternship: (payload: Omit<InternshipRecord, 'id' | 'diaryEntries' | 'status'>) => void;
  addInternshipDiary: (internshipId: string, entry: Omit<InternshipDiaryEntry, 'id' | 'submittedAt'>) => void;
  updateInternshipCert: (internshipId: string, fileName: string) => void;
  verifyInternship: (internshipId: string, status: InternshipRecord['status'], verifierId: string, remarks: string) => void;

  // Notices & Notifications (HOD/Staff -> Students & Staff)
  publishNotice: (notice: Omit<NoticeRecord, 'id' | 'publishedAt'>) => void;
  deleteNotice: (noticeId: string) => void;
  markNotificationRead: (notificationId: string, userId: string) => void;
  markAllNotificationsRead: (userId: string) => void;

  // Staff Leaves (Staff -> HOD)
  submitStaffLeave: (payload: Omit<StaffLeaveRecord, 'id' | 'referenceId' | 'status' | 'submittedAt'>) => void;
  reviewStaffLeave: (id: string, status: 'Approved' | 'Rejected', hodRemarks: string) => void;

  // Events, Lost & Found, Support
  toggleEventRegistration: (eventId: string, participantId: string) => void;
  postLostFound: (item: Omit<LostFoundItem, 'id' | 'status'>) => void;
  updateLostFoundStatus: (id: string, status: LostFoundItem['status']) => void;
  submitSupportTicket: (ticket: Omit<SupportTicket, 'id' | 'referenceId' | 'status' | 'createdAt'>) => void;

  // Settings
  updateSettings: (patch: Partial<ErpSettings>) => void;
}

const initialDb = loadDatabase(createSeedDatabase());
const initialSession = loadSession();

function persist(next: ErpDatabase): ErpDatabase {
  saveDatabase(next);
  return next;
}

function pushNotification(
  db: ErpDatabase,
  payload: {
    title: string;
    message: string;
    category: NoticeCategory;
    targetRoles: UserRole[];
    targetUserId?: string;
    linkTo?: string;
  },
): NotificationItem[] {
  const item: NotificationItem = {
    id: makeId('notif'),
    createdAt: new Date().toISOString(),
    readBy: [],
    ...payload,
  };
  return [item, ...db.notifications].slice(0, 60);
}

export const useErpStore = create<ErpState>((set, get) => ({
  db: initialDb,
  session: initialSession,
  sidebarCollapsed: false,
  mobileNavOpen: false,
  toasts: [],

  pushToast: (toast) => {
    const id = makeId('toast');
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3800);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),

  login: (email, password, rememberMe) => {
    const normalized = email.trim().toLowerCase();
    const user = get().db.users.find(
      (u) => u.email.toLowerCase() === normalized && u.password === password,
    );
    if (!user) {
      return { ok: false, error: 'Invalid email or password. Use one of the demo accounts below.' };
    }
    const session: AuthSession = {
      userId: user.id,
      role: user.role,
      rememberMe,
      loggedInAt: new Date().toISOString(),
    };
    saveSession(session);
    set({ session });
    return { ok: true, user };
  },

  logout: () => {
    clearSession();
    set({ session: null, mobileNavOpen: false });
  },

  resetDemoData: () => {
    clearDatabase();
    clearSession();
    const fresh = createSeedDatabase();
    saveDatabase(fresh);
    set({ db: fresh, session: null, mobileNavOpen: false });
  },

  updateStudentContact: (studentId, data) =>
    set((s) => ({
      db: persist({
        ...s.db,
        students: s.db.students.map((st) => (st.id === studentId ? { ...st, ...data } : st)),
      }),
    })),

  addStudent: (student) =>
    set((s) => ({
      db: persist({
        ...s.db,
        students: [{ ...student, id: makeId('s') }, ...s.db.students],
      }),
    })),

  updateStudent: (studentId, patch) =>
    set((s) => ({
      db: persist({
        ...s.db,
        students: s.db.students.map((st) => (st.id === studentId ? { ...st, ...patch } : st)),
      }),
    })),

  addFaculty: (faculty) =>
    set((s) => ({
      db: persist({
        ...s.db,
        faculty: [...s.db.faculty, { ...faculty, id: makeId('f') }],
      }),
    })),

  updateFaculty: (facultyId, patch) =>
    set((s) => ({
      db: persist({
        ...s.db,
        faculty: s.db.faculty.map((f) => (f.id === facultyId ? { ...f, ...patch } : f)),
      }),
    })),

  updateSubjectFaculty: (subjectId, facultyId, labFacultyId) =>
    set((s) => ({
      db: persist({
        ...s.db,
        subjects: s.db.subjects.map((sub) =>
          sub.id === subjectId ? { ...sub, facultyId, labFacultyId: labFacultyId ?? sub.labFacultyId } : sub,
        ),
      }),
    })),

  toggleAcademicStructureActive: (id) =>
    set((s) => ({
      db: persist({
        ...s.db,
        academicStructures: s.db.academicStructures.map((a) =>
          a.id === id ? { ...a, active: !a.active } : a,
        ),
      }),
    })),

  markAttendance: (payload) =>
    set((s) => {
      const existingIdx = s.db.attendanceRecords.findIndex(
        (r) =>
          r.date === payload.date &&
          r.subjectId === payload.subjectId &&
          r.sessionType === payload.sessionType &&
          r.division === payload.division &&
          (r.batch ?? '') === (payload.batch ?? ''),
      );
      let nextRecords: AttendanceRecord[];
      if (existingIdx >= 0) {
        nextRecords = [...s.db.attendanceRecords];
        nextRecords[existingIdx] = {
          ...nextRecords[existingIdx],
          ...payload,
          markedAt: new Date().toISOString(),
        };
      } else {
        const record: AttendanceRecord = {
          id: makeId('att'),
          ...payload,
          markedAt: new Date().toISOString(),
        };
        nextRecords = [record, ...s.db.attendanceRecords];
      }
      const subject = s.db.subjects.find((sub) => sub.id === payload.subjectId);
      const nextNotifs = pushNotification(s.db, {
        title: 'Attendance updated',
        message: `${subject?.code ?? 'Subject'} (${payload.sessionType}) attendance recorded for ${payload.date}.`,
        category: 'Attendance',
        targetRoles: ['student', 'hod'],
        linkTo: '/student/attendance',
      });
      return {
        db: persist({
          ...s.db,
          attendanceRecords: nextRecords,
          notifications: nextNotifs,
        }),
      };
    }),

  updateAttendanceEntry: (recordId, studentId, status) =>
    set((s) => ({
      db: persist({
        ...s.db,
        attendanceRecords: s.db.attendanceRecords.map((r) =>
          r.id === recordId ? { ...r, entries: { ...r.entries, [studentId]: status } } : r,
        ),
      }),
    })),

  addTimetableSlot: (slot) =>
    set((s) => ({
      db: persist({
        ...s.db,
        timetable: [...s.db.timetable, { ...slot, id: makeId('tt') }],
      }),
    })),

  updateTimetableSlot: (slotId, patch) =>
    set((s) => ({
      db: persist({
        ...s.db,
        timetable: s.db.timetable.map((t) => (t.id === slotId ? { ...t, ...patch } : t)),
      }),
    })),

  deleteTimetableSlot: (slotId) =>
    set((s) => ({
      db: persist({
        ...s.db,
        timetable: s.db.timetable.filter((t) => t.id !== slotId),
      }),
    })),

  addMaterial: (material) =>
    set((s) => {
      const created: StudyMaterial = {
        ...material,
        id: makeId('mat'),
        uploadedAt: todayIso(),
        downloads: 0,
      };
      return {
        db: persist({
          ...s.db,
          materials: [created, ...s.db.materials],
          notifications: pushNotification(s.db, {
            title: 'New study material uploaded',
            message: `${created.title} (${created.category}) is now available.`,
            category: 'Academic',
            targetRoles: ['student'],
            linkTo: '/student/materials',
          }),
        }),
      };
    }),

  deleteMaterial: (materialId) =>
    set((s) => ({
      db: persist({
        ...s.db,
        materials: s.db.materials.filter((m) => m.id !== materialId),
      }),
    })),

  incrementMaterialDownload: (materialId) =>
    set((s) => ({
      db: persist({
        ...s.db,
        materials: s.db.materials.map((m) =>
          m.id === materialId ? { ...m, downloads: m.downloads + 1 } : m,
        ),
      }),
    })),

  createAssignment: (assignment) =>
    set((s) => {
      const created: AssignmentRecord = {
        ...assignment,
        id: makeId('asg'),
        createdAt: todayIso(),
      };
      const subject = s.db.subjects.find((sub) => sub.id === created.subjectId);
      return {
        db: persist({
          ...s.db,
          assignments: [created, ...s.db.assignments],
          notifications:
            created.status === 'Published'
              ? pushNotification(s.db, {
                  title: 'New assignment published',
                  message: `${created.title} (${subject?.code ?? ''}) due ${created.dueDate}.`,
                  category: 'Assignment',
                  targetRoles: ['student'],
                  linkTo: '/student/assignments',
                })
              : s.db.notifications,
        }),
      };
    }),

  updateAssignment: (id, patch) =>
    set((s) => ({
      db: persist({
        ...s.db,
        assignments: s.db.assignments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      }),
    })),

  submitAssignment: (submission) =>
    set((s) => {
      const prior = s.db.submissions.filter(
        (sub) => sub.assignmentId === submission.assignmentId && sub.studentId === submission.studentId,
      );
      const created: AssignmentSubmission = {
        ...submission,
        id: makeId('subm'),
        submittedAt: new Date().toISOString(),
        attempt: prior.length + 1,
      };
      const asg = s.db.assignments.find((a) => a.id === submission.assignmentId);
      const stu = s.db.students.find((st) => st.id === submission.studentId);
      return {
        db: persist({
          ...s.db,
          submissions: [created, ...s.db.submissions],
          notifications: pushNotification(s.db, {
            title: 'Assignment submitted',
            message: `${stu?.name ?? 'Student'} submitted "${asg?.title ?? 'Assignment'}" (Attempt #${created.attempt}).`,
            category: 'Assignment',
            targetRoles: ['staff'],
            linkTo: '/staff/assignments',
          }),
        }),
      };
    }),

  evaluateSubmission: (submissionId, marks, feedback, evaluatorId) =>
    set((s) => {
      const target = s.db.submissions.find((sub) => sub.id === submissionId);
      const asg = s.db.assignments.find((a) => a.id === target?.assignmentId);
      return {
        db: persist({
          ...s.db,
          submissions: s.db.submissions.map((sub) =>
            sub.id === submissionId
              ? {
                  ...sub,
                  marks,
                  feedback,
                  evaluatedAt: new Date().toISOString(),
                  evaluatedBy: evaluatorId,
                }
              : sub,
          ),
          notifications: pushNotification(s.db, {
            title: 'Assignment evaluated',
            message: `Marks published for "${asg?.title ?? 'Assignment'}": ${marks}/${asg?.maxMarks ?? 20}.`,
            category: 'Assignment',
            targetRoles: ['student'],
            linkTo: '/student/assignments',
          }),
        }),
      };
    }),

  createAssessment: (assessment) =>
    set((s) => {
      const created: AssessmentRecord = {
        ...assessment,
        id: makeId('lle'),
        createdAt: todayIso(),
      };
      return {
        db: persist({
          ...s.db,
          assessments: [created, ...s.db.assessments],
          notifications:
            created.status === 'Published'
              ? pushNotification(s.db, {
                  title: 'New LLE Assessment published',
                  message: `${created.title} (${created.durationMinutes} min) is now open.`,
                  category: 'Academic',
                  targetRoles: ['student'],
                  linkTo: '/student/assessments',
                })
              : s.db.notifications,
        }),
      };
    }),

  submitAssessmentAttempt: ({ assessmentId, studentId, answers, startedAt }) => {
    const assessment = get().db.assessments.find((a) => a.id === assessmentId);
    let objectiveScore = 0;
    let hasShort = false;
    assessment?.questions.forEach((q) => {
      if (q.type === 'mcq' && answers[q.id] === q.correctOptionIndex) {
        objectiveScore += q.marks;
      }
      if (q.type === 'short') hasShort = true;
    });

    const attempt: AssessmentAttempt = {
      id: makeId('attm'),
      assessmentId,
      studentId,
      answers,
      startedAt,
      submittedAt: new Date().toISOString(),
      objectiveScore,
      totalScore: hasShort ? undefined : objectiveScore,
      evaluated: !hasShort,
    };

    set((s) => ({
      db: persist({
        ...s.db,
        attempts: [attempt, ...s.db.attempts],
        notifications: pushNotification(s.db, {
          title: 'LLE attempt submitted',
          message: `Student submitted "${assessment?.title ?? 'Assessment'}" (Objective: ${objectiveScore}).`,
          category: 'Academic',
          targetRoles: ['staff'],
          linkTo: '/staff/assessments',
        }),
      }),
    }));
    return attempt;
  },

  evaluateAssessmentAttempt: (attemptId, shortAnswerScore, feedback, evaluatorId) =>
    set((s) => ({
      db: persist({
        ...s.db,
        attempts: s.db.attempts.map((a) =>
          a.id === attemptId
            ? {
                ...a,
                shortAnswerScore,
                totalScore: a.objectiveScore + shortAnswerScore,
                evaluated: true,
                feedback,
                evaluatedBy: evaluatorId,
              }
            : a,
        ),
        notifications: pushNotification(s.db, {
          title: 'LLE result evaluated',
          message: 'Your short-answer responses have been evaluated with faculty feedback.',
          category: 'Academic',
          targetRoles: ['student'],
          linkTo: '/student/assessments',
        }),
      }),
    })),

  submitApplication: (payload) => {
    const created: ApplicationRecord = {
      ...payload,
      id: makeId('app'),
      referenceId: makeReferenceId('APP'),
      status: 'Pending',
      submittedAt: new Date().toISOString(),
    };
    set((s) => ({
      db: persist({
        ...s.db,
        applications: [created, ...s.db.applications],
        notifications: pushNotification(s.db, {
          title: `New ${created.type} request`,
          message: `${created.referenceId}: ${created.subject}`,
          category: 'Departmental',
          targetRoles: created.routedTo === 'hod' ? ['hod'] : ['staff', 'hod'],
          linkTo: created.routedTo === 'hod' ? '/hod/approvals' : '/staff/applications',
        }),
      }),
    }));
    return created;
  },

  reviewApplication: (id, status, reviewerId, remarks) =>
    set((s) => {
      const target = s.db.applications.find((a) => a.id === id);
      return {
        db: persist({
          ...s.db,
          applications: s.db.applications.map((a) =>
            a.id === id
              ? {
                  ...a,
                  status,
                  reviewedBy: reviewerId,
                  reviewedAt: new Date().toISOString(),
                  reviewerRemarks: remarks,
                }
              : a,
          ),
          notifications: pushNotification(s.db, {
            title: `Application ${status}`,
            message: `${target?.referenceId ?? ''} (${target?.type ?? ''}) has been marked ${status}.`,
            category: 'Departmental',
            targetRoles: ['student'],
            linkTo: '/student/applications',
          }),
        }),
      };
    }),

  reportLabIssue: (payload) => {
    const issue: LabIssueRecord = {
      ...payload,
      id: makeId('li'),
      referenceId: makeReferenceId('LAB'),
      status: 'Open',
      reportedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((s) => ({
      db: persist({
        ...s.db,
        labIssues: [issue, ...s.db.labIssues],
        labs: s.db.labs.map((lab) =>
          lab.id === payload.labId
            ? {
                ...lab,
                pcs: lab.pcs.map((pc) =>
                  pc.code === payload.pcCode ? { ...pc, status: 'Issue Reported' } : pc,
                ),
              }
            : lab,
        ),
        notifications: pushNotification(s.db, {
          title: `Lab issue reported (${payload.pcCode})`,
          message: `${payload.category} · ${payload.severity} priority: ${payload.description.slice(0, 70)}`,
          category: 'Departmental',
          targetRoles: ['staff', 'hod'],
          linkTo: '/staff/labs',
        }),
      }),
    }));
    return issue;
  },

  updateLabIssueStatus: (issueId, status, resolutionNote) =>
    set((s) => {
      const target = s.db.labIssues.find((i) => i.id === issueId);
      const nextIssues = s.db.labIssues.map((i) =>
        i.id === issueId
          ? { ...i, status, resolutionNote: resolutionNote ?? i.resolutionNote, updatedAt: new Date().toISOString() }
          : i,
      );
      const nextLabs = s.db.labs.map((lab) => {
        if (!target || lab.id !== target.labId) return lab;
        return {
          ...lab,
          pcs: lab.pcs.map((pc) =>
            pc.code === target.pcCode
              ? {
                  ...pc,
                  status: (status === 'Resolved' ? 'Operational' : 'Issue Reported') as 'Operational' | 'Issue Reported',
                }
              : pc,
          ),
        };
      });
      return {
        db: persist({
          ...s.db,
          labIssues: nextIssues,
          labs: nextLabs,
          notifications: pushNotification(s.db, {
            title: `Lab issue ${status}`,
            message: `${target?.referenceId ?? ''} (${target?.pcCode ?? ''}) status updated to ${status}.`,
            category: 'Departmental',
            targetRoles: ['student'],
            linkTo: '/student/lab',
          }),
        }),
      };
    }),

  registerOrUpdateProject: (payload) => {
    const existing = payload.id ? get().db.projects.find((p) => p.id === payload.id) : undefined;
    if (existing) {
      const updated: ProjectRecord = { ...existing, ...payload, id: existing.id };
      set((s) => ({
        db: persist({
          ...s.db,
          projects: s.db.projects.map((p) => (p.id === existing.id ? updated : p)),
        }),
      }));
      return updated;
    }
    const created: ProjectRecord = {
      ...payload,
      id: makeId('prj'),
      status: 'Pending Approval',
      submittedAt: todayIso(),
      documents: [],
      feedback: [],
    };
    set((s) => ({
      db: persist({
        ...s.db,
        projects: [created, ...s.db.projects],
        notifications: pushNotification(s.db, {
          title: 'New final-year project registered',
          message: `"${created.title}" awaits HOD approval and guide allocation.`,
          category: 'Academic',
          targetRoles: ['hod'],
          linkTo: '/hod/projects',
        }),
      }),
    }));
    return created;
  },

  approveProjectAndAssignGuide: (projectId, status, guideFacultyId, hodRemarks) =>
    set((s) => {
      const proj = s.db.projects.find((p) => p.id === projectId);
      const guide = s.db.faculty.find((f) => f.id === guideFacultyId);
      return {
        db: persist({
          ...s.db,
          projects: s.db.projects.map((p) =>
            p.id === projectId ? { ...p, status, guideFacultyId, hodRemarks } : p,
          ),
          notifications: pushNotification(s.db, {
            title: `Project ${status}`,
            message: `"${proj?.title ?? 'Project'}" — ${guide ? `Guide assigned: ${guide.name}` : hodRemarks}`,
            category: 'Academic',
            targetRoles: ['student', 'staff'],
            linkTo: '/student/project',
          }),
        }),
      };
    }),

  addProjectFeedback: (projectId, authorId, authorName, comment) =>
    set((s) => ({
      db: persist({
        ...s.db,
        projects: s.db.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                feedback: [
                  { id: makeId('pf'), authorId, authorName, createdAt: new Date().toISOString(), comment },
                  ...p.feedback,
                ],
              }
            : p,
        ),
        notifications: pushNotification(s.db, {
          title: 'New project guide feedback',
          message: `${authorName} posted feedback on your final-year project.`,
          category: 'Academic',
          targetRoles: ['student'],
          linkTo: '/student/project',
        }),
      }),
    })),

  updateProjectProgress: (projectId, progressPercent, milestoneId, milestoneStatus) =>
    set((s) => ({
      db: persist({
        ...s.db,
        projects: s.db.projects.map((p) => {
          if (p.id !== projectId) return p;
          const milestones = milestoneId && milestoneStatus
            ? p.milestones.map((m) => (m.id === milestoneId ? { ...m, status: milestoneStatus } : m))
            : p.milestones;
          return { ...p, progressPercent, milestones };
        }),
      }),
    })),

  addProjectDocument: (projectId, label, fileName, fileSize) =>
    set((s) => ({
      db: persist({
        ...s.db,
        projects: s.db.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                documents: [
                  { id: makeId('pd'), label, fileName, fileSize, uploadedAt: todayIso() },
                  ...p.documents,
                ],
              }
            : p,
        ),
      }),
    })),

  registerInternship: (payload) =>
    set((s) => ({
      db: persist({
        ...s.db,
        internships: [
          {
            ...payload,
            id: makeId('int'),
            diaryEntries: [],
            status: 'Pending Verification',
          },
          ...s.db.internships,
        ],
        notifications: pushNotification(s.db, {
          title: 'Internship submitted for verification',
          message: `${payload.companyName} — ${payload.roleTitle}`,
          category: 'Academic',
          targetRoles: ['staff', 'hod'],
          linkTo: '/staff/internships',
        }),
      }),
    })),

  addInternshipDiary: (internshipId, entry) =>
    set((s) => ({
      db: persist({
        ...s.db,
        internships: s.db.internships.map((i) =>
          i.id === internshipId
            ? {
                ...i,
                diaryEntries: [...i.diaryEntries, { ...entry, id: makeId('de'), submittedAt: todayIso() }],
              }
            : i,
        ),
      }),
    })),

  updateInternshipCert: (internshipId, fileName) =>
    set((s) => ({
      db: persist({
        ...s.db,
        internships: s.db.internships.map((i) =>
          i.id === internshipId ? { ...i, completionCertFile: fileName } : i,
        ),
      }),
    })),

  verifyInternship: (internshipId, status, verifierId, remarks) =>
    set((s) => ({
      db: persist({
        ...s.db,
        internships: s.db.internships.map((i) =>
          i.id === internshipId ? { ...i, status, verifiedBy: verifierId, remarks } : i,
        ),
        notifications: pushNotification(s.db, {
          title: `Internship ${status}`,
          message: remarks || `Your internship status is now ${status}.`,
          category: 'Academic',
          targetRoles: ['student'],
          linkTo: '/student/internship',
        }),
      }),
    })),

  publishNotice: (notice) =>
    set((s) => {
      const created: NoticeRecord = {
        ...notice,
        id: makeId('not'),
        publishedAt: new Date().toISOString(),
      };
      const targetRoles: UserRole[] =
        created.audience === 'All'
          ? ['student', 'staff', 'hod']
          : created.audience === 'Students'
            ? ['student']
            : ['staff', 'hod'];
      return {
        db: persist({
          ...s.db,
          notices: [created, ...s.db.notices],
          notifications: pushNotification(s.db, {
            title: created.title,
            message: `Published by ${created.publisherName} · ${created.category}`,
            category: created.category,
            targetRoles,
            linkTo: created.audience === 'Staff' ? '/staff/notices' : '/student/notices',
          }),
        }),
      };
    }),

  deleteNotice: (noticeId) =>
    set((s) => ({
      db: persist({
        ...s.db,
        notices: s.db.notices.filter((n) => n.id !== noticeId),
      }),
    })),

  markNotificationRead: (notificationId, userId) =>
    set((s) => ({
      db: persist({
        ...s.db,
        notifications: s.db.notifications.map((n) =>
          n.id === notificationId && !n.readBy.includes(userId)
            ? { ...n, readBy: [...n.readBy, userId] }
            : n,
        ),
      }),
    })),

  markAllNotificationsRead: (userId) =>
    set((s) => ({
      db: persist({
        ...s.db,
        notifications: s.db.notifications.map((n) =>
          n.readBy.includes(userId) ? n : { ...n, readBy: [...n.readBy, userId] },
        ),
      }),
    })),

  submitStaffLeave: (payload) =>
    set((s) => {
      const created: StaffLeaveRecord = {
        ...payload,
        id: makeId('sl'),
        referenceId: makeReferenceId('LV'),
        status: 'Pending',
        submittedAt: new Date().toISOString(),
      };
      return {
        db: persist({
          ...s.db,
          staffLeaves: [created, ...s.db.staffLeaves],
          notifications: pushNotification(s.db, {
            title: 'Faculty leave request',
            message: `${created.referenceId}: ${payload.leaveType} (${payload.fromDate})`,
            category: 'Departmental',
            targetRoles: ['hod'],
            linkTo: '/hod/approvals',
          }),
        }),
      };
    }),

  reviewStaffLeave: (id, status, hodRemarks) =>
    set((s) => ({
      db: persist({
        ...s.db,
        staffLeaves: s.db.staffLeaves.map((l) =>
          l.id === id ? { ...l, status, hodRemarks } : l,
        ),
        notifications: pushNotification(s.db, {
          title: `Leave request ${status}`,
          message: hodRemarks || `Your leave request has been ${status.toLowerCase()}.`,
          category: 'Departmental',
          targetRoles: ['staff'],
          linkTo: '/staff/leave',
        }),
      }),
    })),

  toggleEventRegistration: (eventId, participantId) =>
    set((s) => ({
      db: persist({
        ...s.db,
        events: s.db.events.map((ev) => {
          if (ev.id !== eventId) return ev;
          const exists = ev.registeredIds.includes(participantId);
          return {
            ...ev,
            registeredIds: exists
              ? ev.registeredIds.filter((id) => id !== participantId)
              : [...ev.registeredIds, participantId],
          };
        }),
      }),
    })),

  postLostFound: (item) =>
    set((s) => ({
      db: persist({
        ...s.db,
        lostFound: [{ ...item, id: makeId('lf'), status: 'Open' }, ...s.db.lostFound],
      }),
    })),

  updateLostFoundStatus: (id, status) =>
    set((s) => ({
      db: persist({
        ...s.db,
        lostFound: s.db.lostFound.map((lf) => (lf.id === id ? { ...lf, status } : lf)),
      }),
    })),

  submitSupportTicket: (ticket) =>
    set((s) => ({
      db: persist({
        ...s.db,
        supportTickets: [
          {
            ...ticket,
            id: makeId('tk'),
            referenceId: makeReferenceId('HLP'),
            status: 'Open',
            createdAt: new Date().toISOString(),
          },
          ...s.db.supportTickets,
        ],
      }),
    })),

  updateSettings: (patch) =>
    set((s) => ({
      db: persist({
        ...s.db,
        settings: { ...s.db.settings, ...patch },
      }),
    })),
}));

export function useCurrentUser(): DemoUser | undefined {
  return useErpStore((s) => s.db.users.find((u) => u.id === s.session?.userId));
}

export function useCurrentStudent(): StudentRecord | undefined {
  return useErpStore((s) => {
    const user = s.db.users.find((u) => u.id === s.session?.userId);
    if (!user?.studentId) return undefined;
    return s.db.students.find((st) => st.id === user.studentId);
  });
}

export function useCurrentFaculty(): FacultyRecord | undefined {
  return useErpStore((s) => {
    const user = s.db.users.find((u) => u.id === s.session?.userId);
    if (!user?.facultyId) return undefined;
    return s.db.faculty.find((f) => f.id === user.facultyId);
  });
}
