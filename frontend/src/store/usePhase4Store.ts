import { create } from 'zustand';
import { API_CONFIG } from '@/config/constants';
import { endpoints } from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';

export type LleQuestionType = 'MCQ' | 'MSQ' | 'TF' | 'Short' | 'Code';

export interface LleQuestion {
  id: string;
  subjectCode: string;
  unitNumber: number;
  type: LleQuestionType;
  prompt: string;
  options?: string[];
  correctAnswer?: string | number | number[];
  marks: number;
}

export interface LleAssessment {
  id: string;
  subjectCode: string;
  title: string;
  durationMinutes: number;
  totalMarks: number;
  negativeMarkPct: number;
  shuffleQuestions: boolean;
  resultsPublished: boolean;
  closeAt: string;
  questions: LleQuestion[];
}

export interface LleAttempt {
  id: string;
  assessmentId: string;
  studentId: string;
  studentName: string;
  answers: Record<string, string | number | number[]>;
  autoScore: number;
  manualScore: number;
  submittedAt: string;
  autoSubmitted: boolean;
  graded: boolean;
}

export type PcStatus = 'Operational' | 'Issue' | 'Fault';

export interface LabPc {
  id: string;
  code: string;
  row: number;
  col: number;
  specs: string;
  status: PcStatus;
  assignedTo?: string;
  issueNote?: string;
}

export interface StaffLeaveItem {
  id: string;
  facultyName: string;
  leaveType: 'Casual Leave' | 'Medical Leave' | 'Academic Duty' | 'University On-Duty';
  fromDate: string;
  toDate: string;
  affectedSlots: string[];
  proxyFacultyName: string;
  reason: string;
  proxyStatus: 'Pending' | 'Accepted' | 'Declined';
  hodStatus: 'Waiting Proxy' | 'Pending HOD' | 'Approved' | 'Rejected';
  createdAt: string;
}

export type ApprovalKind = 'Registration' | 'Student App' | 'Post-Lock Edit' | 'Staff Leave' | 'FYP Title' | 'Lab Repair';

export interface ApprovalItem {
  id: string;
  kind: ApprovalKind;
  refId: string;
  title: string;
  requester: string;
  summary: string;
  slaHours: number;
  beforeDiff?: Record<string, string>;
  afterDiff?: Record<string, string>;
  idCardPhotoDataUrl?: string | null;
  status: 'Pending' | 'Approved' | 'Rejected';
  remarks?: string;
}

const STORAGE_KEY = 'maca_erp_phase4_v1';

const INITIAL_LLE: LleAssessment[] = [
  {
    id: 'lle-1',
    subjectCode: 'BCA-301',
    title: 'LLE Unit Test: Data Structures & Java',
    durationMinutes: 20,
    totalMarks: 20,
    negativeMarkPct: 0,
    shuffleQuestions: true,
    resultsPublished: false,
    closeAt: new Date(Date.now() + 3 * 86400000).toISOString(),
    questions: [
      {
        id: 'q1',
        subjectCode: 'BCA-301',
        unitNumber: 3,
        type: 'MCQ',
        prompt: 'What is the worst-case time complexity of searching a balanced Binary Search Tree (AVL)?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctAnswer: 1,
        marks: 4,
      },
      {
        id: 'q2',
        subjectCode: 'BCA-301',
        unitNumber: 3,
        type: 'TF',
        prompt: 'Inorder traversal of a valid Binary Search Tree always produces sorted ascending output.',
        options: ['True', 'False'],
        correctAnswer: 0,
        marks: 4,
      },
      {
        id: 'q3',
        subjectCode: 'BCA-302',
        unitNumber: 3,
        type: 'MSQ',
        prompt: 'Which of the following are valid states in the Java Thread lifecycle? (Select all that apply)',
        options: ['NEW', 'RUNNABLE', 'COMPILED', 'WAITING'],
        correctAnswer: [0, 1, 3],
        marks: 4,
      },
      {
        id: 'q4',
        subjectCode: 'BCA-301',
        unitNumber: 3,
        type: 'Short',
        prompt: 'Differentiate briefly between BFS and DFS graph traversal data structures.',
        marks: 4,
      },
      {
        id: 'q5',
        subjectCode: 'BCA-302',
        unitNumber: 3,
        type: 'Code',
        prompt: 'Write a short Java snippet demonstrating a synchronized method or try-catch-finally block.',
        marks: 4,
      },
    ],
  },
];

const INITIAL_ATTEMPTS: LleAttempt[] = [
  {
    id: 'att-1',
    assessmentId: 'lle-1',
    studentId: 'r-303',
    studentName: 'Ansari Mohammed Bilal',
    answers: {
      q1: 1,
      q2: 0,
      q3: [0, 1, 3],
      q4: 'BFS uses a Queue (level-order); DFS uses a Stack or recursion.',
      q5: 'synchronized void deposit(int amt) { balance += amt; }',
    },
    autoScore: 12,
    manualScore: 0,
    submittedAt: '2026-12-24T12:20:00Z',
    autoSubmitted: false,
    graded: false,
  },
];

const INITIAL_LAB_PCS: LabPc[] = Array.from({ length: 24 }, (_, idx) => {
  const row = Math.floor(idx / 6) + 1;
  const col = (idx % 6) + 1;
  const code = `PC-${String(idx + 1).padStart(2, '0')}`;
  const status: PcStatus =
    idx === 4 || idx === 16 ? 'Issue' : idx === 11 ? 'Fault' : 'Operational';
  return {
    id: `pc-${idx + 1}`,
    code,
    row,
    col,
    specs: 'Intel i5 12th Gen · 16GB RAM · 512GB NVMe',
    status,
    assignedTo: idx === 7 ? 'usr-student-1' : undefined,
    issueNote:
      idx === 4
        ? 'Slow LAN Ethernet port reported.'
        : idx === 16
          ? 'VS Code Java extension needs update.'
          : idx === 11
            ? 'Monitor no signal — ticket #LAB-1084.'
            : undefined,
  };
});

const INITIAL_LEAVES: StaffLeaveItem[] = [
  {
    id: 'lv-1',
    facultyName: 'Naseema Kausar',
    leaveType: 'Academic Duty',
    fromDate: '2026-12-26',
    toDate: '2026-12-26',
    affectedSlots: ['Friday 10:00–12:00 · Full Stack Web Lab (Lab 1)'],
    proxyFacultyName: 'Khan Ansar',
    reason: 'External Viva Examiner Duty at Dr. BAMU.',
    proxyStatus: 'Pending',
    hodStatus: 'Waiting Proxy',
    createdAt: '2026-12-24T11:00:00Z',
  },
  {
    id: 'lv-2',
    facultyName: 'Amer Syed',
    leaveType: 'Casual Leave',
    fromDate: '2026-12-27',
    toDate: '2026-12-27',
    affectedSlots: ['Saturday 09:30–10:30 · DBMS Theory (Room 204)'],
    proxyFacultyName: 'Khan Irfan Illahi',
    reason: 'Personal family commitment.',
    proxyStatus: 'Accepted',
    hodStatus: 'Pending HOD',
    createdAt: '2026-12-23T14:30:00Z',
  },
];

const INITIAL_APPROVALS: ApprovalItem[] = [
  {
    id: 'ap-1',
    kind: 'Student App',
    refId: 'MACA/CS/26-27/DL/0042',
    title: 'Duty Leave — Inter-Collegiate Hackathon',
    requester: 'Aadil Khan (TY BCA · Div A)',
    summary: '2 days Duty Leave request with college participation letter attached.',
    slaHours: 18,
    beforeDiff: { status: 'Absent', linkedSlip: 'None' },
    afterDiff: { status: 'Duty Leave', linkedSlip: 'DL-0042 (QR Signed)' },
    status: 'Pending',
  },
  {
    id: 'ap-2',
    kind: 'Post-Lock Edit',
    refId: 'PLE-2026-09',
    title: 'Post-Lock Attendance Edit (>48h)',
    requester: 'Khan Ansar',
    summary: 'Student Roll 305 attended makeup practical; marked Absent in error.',
    slaHours: 52,
    beforeDiff: { date: '2026-12-20', status: 'Absent', locked: 'true' },
    afterDiff: { date: '2026-12-20', status: 'Present', reason: 'Verified lab log' },
    status: 'Pending',
  },
  {
    id: 'ap-3',
    kind: 'Staff Leave',
    refId: 'LV-2026-14',
    title: 'Casual Leave (Proxy Accepted)',
    requester: 'Amer Syed',
    summary: 'Proxy accepted by Khan Irfan Illahi for Saturday 09:30 slot.',
    slaHours: 12,
    beforeDiff: { faculty: 'Amer Syed', status: 'Scheduled' },
    afterDiff: { faculty: 'Ariba Fatema (Proxy)', status: 'Rescheduled' },
    status: 'Pending',
  },
  {
    id: 'ap-4',
    kind: 'FYP Title',
    refId: 'FYP-2026-08',
    title: 'Smart Library Seat Booking System',
    requester: 'Group 08 · TY BCS',
    summary: 'Synopsis submitted. Jaccard similarity: 28% (Unique — safe to approve).',
    slaHours: 29,
    status: 'Pending',
  },
  {
    id: 'ap-5',
    kind: 'Lab Repair',
    refId: 'LAB-1084',
    title: 'Lab 1 PC-12 Monitor Replacement',
    requester: 'Tahera Afroz (Lab In-Charge)',
    summary: 'Power board failure confirmed. Estimated spare display replacement.',
    slaHours: 74,
    status: 'Pending',
  },
];

interface Phase4State {
  assessments: LleAssessment[];
  attempts: LleAttempt[];
  labPcs: LabPc[];
  leaves: StaffLeaveItem[];
  approvals: ApprovalItem[];
  addLleQuestion: (assessmentId: string, q: Omit<LleQuestion, 'id'>) => void;
  bulkAddLleQuestions: (assessmentId: string, questions: Omit<LleQuestion, 'id'>[]) => void;
  createLleAssessment: (payload: {
    title: string;
    subjectCode: string;
    durationMinutes: number;
    closeAt: string;
  }) => LleAssessment;
  togglePublishLle: (assessmentId: string) => void;
  submitLleAttempt: (attempt: Omit<LleAttempt, 'id' | 'submittedAt'>) => void;
  gradeLleAttempt: (attemptId: string, manualScore: number) => void;
  reportLabIssue: (pcId: string, status: 'Issue' | 'Fault', note: string) => void;
  resolveLabPc: (pcId: string) => void;
  createLeaveRequest: (item: Omit<StaffLeaveItem, 'id' | 'createdAt' | 'proxyStatus' | 'hodStatus'>) => void;
  respondProxy: (leaveId: string, accept: boolean) => void;
  decideApproval: (id: string, decision: 'Approved' | 'Rejected', remarks: string) => void;
  bulkApproveSafe: () => number;
}

function loadSaved(): Partial<Phase4State> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<Phase4State>) : {};
  } catch {
    return {};
  }
}

function persist(s: Pick<Phase4State, 'assessments' | 'attempts' | 'labPcs' | 'leaves' | 'approvals'>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // ignore storage errors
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

export const usePhase4Store = create<Phase4State>((set, get) => ({
  assessments: isApi ? [] : saved.assessments?.length ? saved.assessments : INITIAL_LLE,
  attempts: isApi ? [] : saved.attempts?.length ? saved.attempts : INITIAL_ATTEMPTS,
  labPcs: isApi ? [] : saved.labPcs?.length ? saved.labPcs : INITIAL_LAB_PCS,
  leaves: isApi ? [] : saved.leaves?.length ? saved.leaves : INITIAL_LEAVES,
  approvals: isApi ? [] : saved.approvals?.length ? saved.approvals : INITIAL_APPROVALS,

  createLleAssessment: (payload) => {
    const created: LleAssessment = {
      id: `lle-${Date.now()}`,
      subjectCode: payload.subjectCode,
      title: payload.title,
      durationMinutes: payload.durationMinutes,
      totalMarks: 0,
      closeAt: payload.closeAt,
      resultsPublished: false,
      negativeMarkPct: 0,
      shuffleQuestions: false,
      questions: [],
    };
    const next = [created, ...get().assessments];
    set({ assessments: next });
    const s = get();
    persist({ assessments: next, attempts: s.attempts, labPcs: s.labPcs, leaves: s.leaves, approvals: s.approvals });
    if (endpoints.isApiMode()) {
      const subjects = useErpStore.getState().db.subjects;
      const sub = subjects.find((x) => x.code === payload.subjectCode) ?? subjects[0];
      if (sub) {
        void endpoints.structure
          .getCohorts()
          .then((cohRes) => {
            const coh = cohRes.data?.[0];
            if (!coh) return null;
            return endpoints.lle.createAssessment({
              subjectId: sub.id,
              cohortId: coh.id,
              title: payload.title,
              instructions: 'Complete all questions within the allotted time.',
              durationMinutes: payload.durationMinutes,
              maxMarks: 50,
              isPublished: true,
            });
          })
          .then((res) => {
            const serverId = res?.data?.id;
            if (serverId) {
              set((st) => ({
                assessments: st.assessments.map((a) => (a.id === created.id ? { ...a, id: serverId } : a)),
              }));
            }
          })
          .catch(() => undefined);
      }
    }
    return created;
  },

  bulkAddLleQuestions: (assessmentId, questions) => {
    const next = get().assessments.map((a) => {
      if (a.id !== assessmentId) return a;
      const created = questions.map((q, idx) => ({ ...q, id: `q-${Date.now()}-${idx}` }));
      const addedMarks = created.reduce((sum, q) => sum + q.marks, 0);
      return {
        ...a,
        totalMarks: a.totalMarks + addedMarks,
        questions: [...a.questions, ...created],
      };
    });
    set({ assessments: next });
    const s = get();
    persist({ assessments: next, attempts: s.attempts, labPcs: s.labPcs, leaves: s.leaves, approvals: s.approvals });
    if (endpoints.isApiMode() && /^[0-9a-f]{8}-/i.test(assessmentId)) {
      const payload = questions.map((q, i) => ({
        orderNo: i + 1,
        type: (q.type === 'Short' ? 'Short' : q.type === 'Code' ? 'Code' : 'Mcq') as 'Mcq' | 'Short' | 'Code',
        prompt: q.prompt,
        options: q.options ?? [],
        correctAnswer: String(q.correctAnswer ?? 0),
        marks: q.marks,
      }));
      void endpoints.lle.addQuestions(assessmentId, payload).catch(() => undefined);
    }
  },

  addLleQuestion: (assessmentId, q) => {
    const next = get().assessments.map((a) => {
      if (a.id !== assessmentId) return a;
      const newQ: LleQuestion = { ...q, id: `q-${Date.now()}` };
      return { ...a, totalMarks: a.totalMarks + q.marks, questions: [...a.questions, newQ] };
    });
    set({ assessments: next });
    const s = get();
    persist({ assessments: next, attempts: s.attempts, labPcs: s.labPcs, leaves: s.leaves, approvals: s.approvals });
    if (endpoints.isApiMode() && /^[0-9a-f]{8}-/i.test(assessmentId)) {
      void endpoints.lle
        .addQuestions(assessmentId, [
          {
            orderNo: 1,
            type: (q.type === 'Short' ? 'Short' : q.type === 'Code' ? 'Code' : 'Mcq') as 'Mcq' | 'Short' | 'Code',
            prompt: q.prompt,
            options: q.options ?? [],
            correctAnswer: String(q.correctAnswer ?? 0),
            marks: q.marks,
          },
        ])
        .catch(() => undefined);
    }
  },

  togglePublishLle: (assessmentId) => {
    const next = get().assessments.map((a) =>
      a.id === assessmentId ? { ...a, resultsPublished: !a.resultsPublished } : a,
    );
    set({ assessments: next });
    const s = get();
    persist({ assessments: next, attempts: s.attempts, labPcs: s.labPcs, leaves: s.leaves, approvals: s.approvals });
    if (endpoints.isApiMode() && /^[0-9a-f]{8}-/i.test(assessmentId)) {
      const target = next.find((a) => a.id === assessmentId);
      if (target) {
        void endpoints.lle
          .publishAssessment(assessmentId, { isPublished: true, resultsPublished: target.resultsPublished })
          .catch(() => undefined);
      }
    }
  },

  submitLleAttempt: (attempt) => {
    const created: LleAttempt = {
      ...attempt,
      id: `att-${Date.now()}`,
      submittedAt: new Date().toISOString(),
    };
    const next = [created, ...get().attempts];
    set({ attempts: next });
    const s = get();
    persist({ assessments: s.assessments, attempts: next, labPcs: s.labPcs, leaves: s.leaves, approvals: s.approvals });
    if (endpoints.isApiMode() && /^[0-9a-f]{8}-/i.test(attempt.assessmentId)) {
      const stringAnswers: Record<string, string> = {};
      for (const [k, v] of Object.entries(attempt.answers)) {
        stringAnswers[k] = Array.isArray(v) ? v.join(',') : String(v);
      }
      void endpoints.lle
        .submitAttempt(attempt.assessmentId, {
          startedAt: new Date().toISOString(),
          answers: stringAnswers,
          tabSwitchCount: 0,
        })
        .catch(() => undefined);
    }
  },

  gradeLleAttempt: (attemptId, manualScore) => {
    const next = get().attempts.map((a) =>
      a.id === attemptId ? { ...a, manualScore, graded: true } : a,
    );
    set({ attempts: next });
    const s = get();
    persist({ assessments: s.assessments, attempts: next, labPcs: s.labPcs, leaves: s.leaves, approvals: s.approvals });
    if (endpoints.isApiMode() && /^[0-9a-f]{8}-/i.test(attemptId)) {
      void endpoints.lle.gradeAttempt(attemptId, { manualScore }).catch(() => undefined);
    }
  },

  reportLabIssue: (pcId, status, note) => {
    const next = get().labPcs.map((pc) => (pc.id === pcId ? { ...pc, status, issueNote: note } : pc));
    set({ labPcs: next });
    const s = get();
    persist({ assessments: s.assessments, attempts: s.attempts, labPcs: next, leaves: s.leaves, approvals: s.approvals });
    if (endpoints.isApiMode() && /^[0-9a-f]{8}-/i.test(pcId)) {
      void endpoints.labs.reportFault(pcId, note).catch(() => undefined);
    }
  },

  resolveLabPc: (pcId) => {
    const next = get().labPcs.map((pc) =>
      pc.id === pcId ? { ...pc, status: 'Operational' as PcStatus, issueNote: undefined } : pc,
    );
    set({ labPcs: next });
    const s = get();
    persist({ assessments: s.assessments, attempts: s.attempts, labPcs: next, leaves: s.leaves, approvals: s.approvals });
    if (endpoints.isApiMode() && /^[0-9a-f]{8}-/i.test(pcId)) {
      void endpoints.labs
        .resolveFault(pcId, { resolutionNote: 'Resolved by Lab Incharge', newStatus: 'Working' })
        .catch(() => undefined);
    }
  },

  createLeaveRequest: (item) => {
    const created: StaffLeaveItem = {
      ...item,
      id: `lv-${Date.now()}`,
      proxyStatus: 'Pending',
      hodStatus: 'Waiting Proxy',
      createdAt: new Date().toISOString(),
    };
    const next = [created, ...get().leaves];
    set({ leaves: next });
    const s = get();
    persist({ assessments: s.assessments, attempts: s.attempts, labPcs: s.labPcs, leaves: next, approvals: s.approvals });
    if (endpoints.isApiMode()) {
      const leaveType = item.leaveType.includes('Medical')
        ? 'Medical'
        : item.leaveType.includes('Duty')
          ? 'Duty'
          : item.leaveType.includes('Earned')
            ? 'Earned'
            : 'Casual';
      void endpoints.leaves
        .create({
          leaveType,
          fromDate: item.fromDate,
          toDate: item.toDate,
          reason: item.reason,
        })
        .catch(() => undefined);
    }
  },

  respondProxy: (leaveId, accept) => {
    if (endpoints.isApiMode() && /^[0-9a-f]{8}-/i.test(leaveId)) {
      void endpoints.leaves.proxyRespond(leaveId, accept).catch(() => undefined);
    }
    const state = get();
    const target = state.leaves.find((l) => l.id === leaveId);
    const nextLeaves = state.leaves.map((l) =>
      l.id === leaveId
        ? {
            ...l,
            proxyStatus: (accept ? 'Accepted' : 'Declined') as StaffLeaveItem['proxyStatus'],
            hodStatus: (accept ? 'Pending HOD' : 'Waiting Proxy') as StaffLeaveItem['hodStatus'],
          }
        : l,
    );
    let nextApprovals = state.approvals;
    if (accept && target) {
      nextApprovals = [
        {
          id: `ap-lv-${Date.now()}`,
          kind: 'Staff Leave',
          refId: `LV-${target.id.toUpperCase()}`,
          title: `${target.leaveType} (Proxy Accepted)`,
          requester: target.facultyName,
          summary: `Proxy accepted by ${target.proxyFacultyName}: ${target.affectedSlots.join(', ')}`,
          slaHours: 1,
          status: 'Pending',
        },
        ...state.approvals,
      ];
    }
    set({ leaves: nextLeaves, approvals: nextApprovals });
    persist({ assessments: state.assessments, attempts: state.attempts, labPcs: state.labPcs, leaves: nextLeaves, approvals: nextApprovals });
  },

  decideApproval: (id, decision, remarks) => {
    const next = get().approvals.map((a) => (a.id === id ? { ...a, status: decision, remarks } : a));
    set({ approvals: next });
    const s = get();
    persist({ assessments: s.assessments, attempts: s.attempts, labPcs: s.labPcs, leaves: s.leaves, approvals: next });
  },

  bulkApproveSafe: () => {
    let count = 0;
    const next = get().approvals.map((a) => {
      if (a.status === 'Pending' && a.kind !== 'Post-Lock Edit' && a.kind !== 'Lab Repair' && a.kind !== 'Registration') {
        count += 1;
        return { ...a, status: 'Approved' as const, remarks: 'Bulk approved by HOD.' };
      }
      return a;
    });
    set({ approvals: next });
    const s = get();
    persist({ assessments: s.assessments, attempts: s.attempts, labPcs: s.labPcs, leaves: s.leaves, approvals: next });
    return count;
  },
}));
