import { create } from 'zustand';
import { API_CONFIG } from '@/config/constants';
import { endpoints } from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';

export type PedagogyTag = 'Board' | 'PPT' | 'Lab' | 'Live Demo' | 'Case Study';
export type AssignmentKind = 'Assignment' | 'Practical' | 'Lab Journal';

export interface TeachingPlanUnit {
  id: string;
  subjectCode: string;
  subjectName: string;
  division: string;
  unitNumber: number;
  title: string;
  plannedHours: number;
  completedHours: number;
  targetWeek: string;
  pedagogy: PedagogyTag;
  remarks: string;
}

export interface RubricCriterion {
  id: string;
  label: string;
  maxMarks: number;
}

export interface AssignmentItem {
  id: string;
  subjectCode: string;
  subjectName: string;
  cohort: string;
  type: AssignmentKind;
  title: string;
  instructions: string;
  maxMarks: number;
  dueDate: string; // YYYY-MM-DD
  allowLate: boolean;
  latePenaltyPct: number;
  allowResubmission: boolean;
  rubric: RubricCriterion[];
  createdAt: string;
}

export type SubmissionStatus = 'Submitted' | 'Resubmission Req' | 'Evaluated';

export interface SubmissionAttempt {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  attemptNo: number;
  isLatest: boolean;
  submittedAt: string;
  isLate: boolean;
  fileName?: string;
  fileSizeKb?: number;
  githubUrl?: string;
  studentNote?: string;
  status: SubmissionStatus;
  rubricScores?: Record<string, number>; // criterionId -> score
  rawMarks?: number;
  finalMarks?: number;
  feedback?: string;
  evaluatedAt?: string;
}

const STORAGE_KEY = 'maca_erp_phase3_v1';

const INITIAL_TEACHING_PLAN: TeachingPlanUnit[] = [
  { id: 'tp-1', subjectCode: 'BCA-302', subjectName: 'Java Programming', division: 'Div A', unitNumber: 1, title: 'OOP Principles & JVM Architecture', plannedHours: 8, completedHours: 8, targetWeek: 'Wk 1–2', pedagogy: 'PPT', remarks: 'Completed on schedule' },
  { id: 'tp-2', subjectCode: 'BCA-302', subjectName: 'Java Programming', division: 'Div A', unitNumber: 2, title: 'Inheritance, Interfaces & Packages', plannedHours: 8, completedHours: 8, targetWeek: 'Wk 3–4', pedagogy: 'Live Demo', remarks: 'Hands-on code walkthrough done' },
  { id: 'tp-3', subjectCode: 'BCA-302', subjectName: 'Java Programming', division: 'Div A', unitNumber: 3, title: 'Multithreading & Exception Handling', plannedHours: 10, completedHours: 6, targetWeek: 'Wk 5–7', pedagogy: 'Board', remarks: 'Auto-syncs from SF-05 attendance' },
  { id: 'tp-4', subjectCode: 'BCA-302', subjectName: 'Java Programming', division: 'Div A', unitNumber: 4, title: 'Collections Framework & Generics', plannedHours: 8, completedHours: 2, targetWeek: 'Wk 8–9', pedagogy: 'Lab', remarks: 'Lab exercises prepared' },
  { id: 'tp-5', subjectCode: 'BCA-301', subjectName: 'Data Structures & Algorithms', division: 'Div A', unitNumber: 1, title: 'Arrays, Linked Lists & Complexity', plannedHours: 8, completedHours: 8, targetWeek: 'Wk 1–2', pedagogy: 'Board', remarks: 'Completed' },
  { id: 'tp-6', subjectCode: 'BCA-301', subjectName: 'Data Structures & Algorithms', division: 'Div A', unitNumber: 2, title: 'Stacks, Queues & Recursion', plannedHours: 8, completedHours: 7, targetWeek: 'Wk 3–4', pedagogy: 'Live Demo', remarks: '1 revision slot pending' },
  { id: 'tp-7', subjectCode: 'BCA-301', subjectName: 'Data Structures & Algorithms', division: 'Div A', unitNumber: 3, title: 'Trees, BST & Graph Traversal (BFS/DFS)', plannedHours: 10, completedHours: 5, targetWeek: 'Wk 5–7', pedagogy: 'PPT', remarks: 'In progress' },
  { id: 'tp-8', subjectCode: 'BCA-501', subjectName: 'Software Engineering', division: 'Div A', unitNumber: 2, title: 'SRS Documentation & Use Cases', plannedHours: 8, completedHours: 6, targetWeek: 'Wk 3–5', pedagogy: 'Case Study', remarks: 'Mapped to FYP synopsis' },
];

const INITIAL_ASSIGNMENTS: AssignmentItem[] = [
  {
    id: 'asg-1',
    subjectCode: 'BCA-301',
    subjectName: 'Data Structures & Algorithms',
    cohort: 'TY BCA · Div A',
    type: 'Practical',
    title: 'Lab 04: Binary Search Tree & Traversal',
    instructions: 'Implement insert, delete, inorder, preorder & postorder traversal. Submit PDF output report + GitHub repository link.',
    maxMarks: 20,
    dueDate: '2026-12-26',
    allowLate: true,
    latePenaltyPct: 10,
    allowResubmission: true,
    rubric: [
      { id: 'cr-1', label: 'Logic & Algorithm', maxMarks: 8 },
      { id: 'cr-2', label: 'Code Quality & Modularity', maxMarks: 6 },
      { id: 'cr-3', label: 'Output Report & Viva Notes', maxMarks: 6 },
    ],
    createdAt: '2026-12-18',
  },
  {
    id: 'asg-2',
    subjectCode: 'BCA-302',
    subjectName: 'Java Programming',
    cohort: 'TY BCA · Div A',
    type: 'Assignment',
    title: 'Multithreaded Producer–Consumer Simulation',
    instructions: 'Use synchronized blocks / wait-notify cleanly. Attach runnable Java files or GitHub URL.',
    maxMarks: 15,
    dueDate: '2026-12-22', // Overdue for current student!
    allowLate: true,
    latePenaltyPct: 15,
    allowResubmission: true,
    rubric: [
      { id: 'cr-4', label: 'Thread Safety', maxMarks: 7 },
      { id: 'cr-5', label: 'Error Handling', maxMarks: 4 },
      { id: 'cr-6', label: 'Documentation', maxMarks: 4 },
    ],
    createdAt: '2026-12-12',
  },
  {
    id: 'asg-3',
    subjectCode: 'BCA-502',
    subjectName: 'Full Stack Web Development',
    cohort: 'TY BCA · Div A',
    type: 'Lab Journal',
    title: 'Journal 03: React Hooks & REST API Client',
    instructions: 'Build a reusable CRUD table with search, pagination & error handling using TypeScript.',
    maxMarks: 25,
    dueDate: '2026-12-19',
    allowLate: true,
    latePenaltyPct: 10,
    allowResubmission: true,
    rubric: [
      { id: 'cr-7', label: 'UI / UX Craft', maxMarks: 10 },
      { id: 'cr-8', label: 'API Integration', maxMarks: 10 },
      { id: 'cr-9', label: 'TypeScript Hygiene', maxMarks: 5 },
    ],
    createdAt: '2026-12-08',
  },
  {
    id: 'asg-4',
    subjectCode: 'BCA-501',
    subjectName: 'Software Engineering',
    cohort: 'TY BCA · Div A',
    type: 'Assignment',
    title: 'SRS & ER Diagram Draft (FYP Module)',
    instructions: 'Submit IEEE-style SRS summary and normalized ER diagram PDF for your capstone module.',
    maxMarks: 20,
    dueDate: '2026-12-15',
    allowLate: false,
    latePenaltyPct: 0,
    allowResubmission: true,
    rubric: [
      { id: 'cr-10', label: 'Requirements Clarity', maxMarks: 8 },
      { id: 'cr-11', label: 'ER Normalization', maxMarks: 8 },
      { id: 'cr-12', label: 'Formatting', maxMarks: 4 },
    ],
    createdAt: '2026-12-01',
  },
];

const INITIAL_SUBMISSIONS: SubmissionAttempt[] = [
  // Duplicate GitHub URL example for SF-08 integrity detection!
  {
    id: 'sub-1',
    assignmentId: 'asg-1',
    studentId: 'r-303',
    studentName: 'Ansari Mohammed Bilal',
    rollNo: '303',
    attemptNo: 1,
    isLatest: true,
    submittedAt: '2026-12-24T10:15:00Z',
    isLate: false,
    fileName: 'bilal_bst_lab04.pdf',
    fileSizeKb: 420,
    githubUrl: 'https://github.com/maca-bca/bst-shared-demo',
    studentNote: 'Implemented recursive deletion cleanly.',
    status: 'Submitted',
  },
  {
    id: 'sub-2',
    assignmentId: 'asg-1',
    studentId: 'r-304',
    studentName: 'Sayyad Sameer Ali',
    rollNo: '304',
    attemptNo: 1,
    isLatest: true,
    submittedAt: '2026-12-24T11:40:00Z',
    isLate: false,
    fileName: 'sameer_bst_lab04.pdf',
    fileSizeKb: 398,
    githubUrl: 'https://github.com/maca-bca/bst-shared-demo', // DUPLICATE URL!
    studentNote: 'Added test cases in README.',
    status: 'Submitted',
  },
  // Current student (usr-student-1) has v1 resubmission requested on asg-3
  {
    id: 'sub-3',
    assignmentId: 'asg-3',
    studentId: 'usr-student-1',
    studentName: 'Aadil Khan',
    rollNo: '301',
    attemptNo: 1,
    isLatest: true,
    submittedAt: '2026-12-18T17:10:00Z',
    isLate: false,
    fileName: 'aadil_journal03_v1.zip',
    fileSizeKb: 1240,
    githubUrl: 'https://github.com/aadilkhan/maca-react-crud',
    studentNote: 'Initial hooks implementation.',
    status: 'Resubmission Req',
    feedback: 'Add empty-state handling & TypeScript error boundary, then resubmit v2.',
    evaluatedAt: '2026-12-20T09:30:00Z',
  },
  // Current student evaluated on asg-4
  {
    id: 'sub-4',
    assignmentId: 'asg-4',
    studentId: 'usr-student-1',
    studentName: 'Aadil Khan',
    rollNo: '301',
    attemptNo: 1,
    isLatest: true,
    submittedAt: '2026-12-14T15:20:00Z',
    isLate: false,
    fileName: 'aadil_srs_er_final.pdf',
    fileSizeKb: 890,
    githubUrl: 'https://github.com/aadilkhan/maca-fyp-docs',
    status: 'Evaluated',
    rubricScores: { 'cr-10': 7, 'cr-11': 8, 'cr-12': 4 },
    rawMarks: 19,
    finalMarks: 19,
    feedback: 'Clean 3NF schema and well-structured use-case diagram. Great work!',
    evaluatedAt: '2026-12-16T11:00:00Z',
  },
];

interface Phase3State {
  teachingPlan: TeachingPlanUnit[];
  assignments: AssignmentItem[];
  submissions: SubmissionAttempt[];
  incrementUnitHours: (unitId: string, delta?: number) => void;
  updateUnitPedagogy: (unitId: string, pedagogy: PedagogyTag, remarks: string) => void;
  createAssignment: (item: Omit<AssignmentItem, 'id' | 'createdAt'>) => AssignmentItem;
  submitAttempt: (payload: {
    assignmentId: string;
    studentId: string;
    studentName: string;
    rollNo: string;
    fileName?: string;
    fileSizeKb?: number;
    githubUrl?: string;
    studentNote?: string;
  }) => SubmissionAttempt;
  evaluateSubmission: (payload: {
    submissionId: string;
    rubricScores: Record<string, number>;
    feedback: string;
    requestResubmission?: boolean;
  }) => void;
}

function loadSaved(): Partial<Phase3State> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<Phase3State>;
  } catch {
    return {};
  }
}

function persist(s: Pick<Phase3State, 'teachingPlan' | 'assignments' | 'submissions'>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // ignore quota errors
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

export const usePhase3Store = create<Phase3State>((set, get) => ({
  teachingPlan: isApi ? [] : saved.teachingPlan?.length ? saved.teachingPlan : INITIAL_TEACHING_PLAN,
  assignments: isApi ? [] : saved.assignments?.length ? saved.assignments : INITIAL_ASSIGNMENTS,
  submissions: isApi ? [] : saved.submissions?.length ? saved.submissions : INITIAL_SUBMISSIONS,

  incrementUnitHours: (unitId, delta = 1) => {
    const next = get().teachingPlan.map((u) =>
      u.id === unitId
        ? { ...u, completedHours: Math.max(0, Math.min(u.plannedHours, u.completedHours + delta)) }
        : u,
    );
    set({ teachingPlan: next });
    const s = get();
    persist({ teachingPlan: next, assignments: s.assignments, submissions: s.submissions });
    if (endpoints.isApiMode()) {
      const updated = next.find((u) => u.id === unitId);
      if (updated) {
        void endpoints.syllabus.updateUnit(unitId, { completedHrs: updated.completedHours }).catch(() => undefined);
      }
    }
  },

  updateUnitPedagogy: (unitId, pedagogy, remarks) => {
    const next = get().teachingPlan.map((u) => (u.id === unitId ? { ...u, pedagogy, remarks } : u));
    set({ teachingPlan: next });
    const s = get();
    persist({ teachingPlan: next, assignments: s.assignments, submissions: s.submissions });
    if (endpoints.isApiMode()) {
      void endpoints.syllabus.updateUnit(unitId, { pedagogy, remarks }).catch(() => undefined);
    }
  },

  createAssignment: (item) => {
    const created: AssignmentItem = {
      ...item,
      id: `asg-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next = [created, ...get().assignments];
    set({ assignments: next });
    const s = get();
    persist({ teachingPlan: s.teachingPlan, assignments: next, submissions: s.submissions });
    if (endpoints.isApiMode()) {
      const subjects = useErpStore.getState().db.subjects;
      const sub = subjects.find((x) => x.code === item.subjectCode) ?? subjects[0];
      if (sub) {
        void endpoints.assignments
          .create({
            subjectId: sub.id,
            type: item.type === 'Lab Journal' ? 'LabJournal' : item.type,
            title: item.title,
            instructions: item.instructions,
            maxMarks: item.maxMarks,
            dueAt: new Date(item.dueDate).toISOString(),
            allowLate: item.allowLate,
            latePenaltyPct: item.latePenaltyPct,
            allowResubmission: item.allowResubmission,
            rubric: JSON.stringify(item.rubric),
            status: 'Published',
          })
          .catch(() => undefined);
      }
    }
    return created;
  },

  submitAttempt: (payload) => {
    const state = get();
    const asg = state.assignments.find((a) => a.id === payload.assignmentId);
    const prior = state.submissions.filter(
      (x) => x.assignmentId === payload.assignmentId && x.studentId === payload.studentId,
    );
    const nextAttemptNo = prior.length === 0 ? 1 : Math.max(...prior.map((x) => x.attemptNo)) + 1;
    const today = new Date().toISOString().slice(0, 10);
    const isLate = Boolean(asg && today > asg.dueDate);

    // Preserve ALL prior attempts (flip isLatest = false only!)
    const updatedOld = state.submissions.map((x) =>
      x.assignmentId === payload.assignmentId && x.studentId === payload.studentId
        ? { ...x, isLatest: false }
        : x,
    );

    const created: SubmissionAttempt = {
      id: `sub-${Date.now()}`,
      assignmentId: payload.assignmentId,
      studentId: payload.studentId,
      studentName: payload.studentName,
      rollNo: payload.rollNo,
      attemptNo: nextAttemptNo,
      isLatest: true,
      submittedAt: new Date().toISOString(),
      isLate,
      fileName: payload.fileName,
      fileSizeKb: payload.fileSizeKb,
      githubUrl: payload.githubUrl?.trim() || undefined,
      studentNote: payload.studentNote?.trim() || undefined,
      status: 'Submitted',
    };

    const next = [created, ...updatedOld];
    set({ submissions: next });
    persist({ teachingPlan: state.teachingPlan, assignments: state.assignments, submissions: next });
    if (endpoints.isApiMode()) {
      void endpoints.assignments
        .submit(payload.assignmentId, {
          fileKey: payload.fileName,
          githubUrl: payload.githubUrl?.trim(),
          studentNote: payload.studentNote?.trim(),
        })
        .catch(() => undefined);
    }
    return created;
  },

  evaluateSubmission: ({ submissionId, rubricScores, feedback, requestResubmission }) => {
    const state = get();
    const next = state.submissions.map((sub) => {
      if (sub.id !== submissionId) return sub;
      const asg = state.assignments.find((a) => a.id === sub.assignmentId);
      const rawMarks = Object.values(rubricScores).reduce((a, b) => a + b, 0);
      const penaltyPct = sub.isLate && asg?.allowLate ? asg.latePenaltyPct : 0;
      const finalMarks = Math.round(rawMarks * (1 - penaltyPct / 100) * 10) / 10;
      return {
        ...sub,
        status: (requestResubmission ? 'Resubmission Req' : 'Evaluated') as SubmissionStatus,
        rubricScores,
        rawMarks,
        finalMarks,
        feedback,
        evaluatedAt: new Date().toISOString(),
      };
    });
    set({ submissions: next });
    persist({ teachingPlan: state.teachingPlan, assignments: state.assignments, submissions: next });
    if (endpoints.isApiMode()) {
      const rawMarks = Object.values(rubricScores).reduce((a, b) => a + b, 0);
      void endpoints.assignments
        .evaluate(submissionId, { rawMarks, rubricScores, feedback, requestResubmission })
        .catch(() => undefined);
    }
  },
}));
