import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface FacultyAdjustmentItem {
  id: string;
  kind: 'Cancelled' | 'Extra' | 'Swap';
  subject: string;
  cohort: string;
  date: string;
  slotTime: string;
  room: string;
  note: string;
  colleagueName?: string;
  createdAt: string;
}

export interface FacultyMaterialItem {
  id: string;
  subjectCode: string;
  subjectName: string;
  unit: string;
  category: 'Notes' | 'Slides' | 'Lab Sheet' | 'Reference' | 'Video Link';
  title: string;
  fileType: 'PDF' | 'PPTX' | 'DOCX' | 'ZIP' | 'Link';
  url: string;
  version: string;
  status: 'Published' | 'Draft';
  notifyCohort: boolean;
  downloads: number;
  uploadedAt: string;
}

export interface FacultyOnlineClassItem {
  id: string;
  subjectCode: string;
  subjectName: string;
  cohort: string;
  platform: 'Google Meet' | 'Jitsi' | 'Teams' | 'Zoom';
  scheduledDate: string;
  startTime: string;
  endTime: string;
  meetingUrl: string;
  agenda: string;
  recordingUrl?: string;
  status: 'Upcoming' | 'Live' | 'Recorded' | 'Cancelled';
}

export interface FacultyLabTicketItem {
  id: string;
  refId: string;
  labName: string;
  pcCode: string;
  issue: string;
  severity: 'Low' | 'Medium' | 'Critical';
  reportedBy: string;
  reportedAt: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  resolutionNote?: string;
  resolutionPhotoName?: string;
}

export interface FacultyNoDuesItem {
  id: string;
  studentName: string;
  prn: string;
  cohort: string;
  pendingDamageTickets: number;
  cleared: boolean;
  clearedAt?: string;
}

export interface FacultyFypTeamItem {
  id: string;
  teamCode: string;
  title: string;
  cohort: string;
  members: string[];
  domain: string;
  docs: string[];
  meetingsAttended: boolean[];
  feedback: { id: string; author: string; text: string; at: string }[];
  vivaScore?: { innovation: number; implementation: number; docs: number; presentation: number };
}

export interface FacultyOjtItem {
  id: string;
  studentName: string;
  prn: string;
  cohort: string;
  companyName: string;
  roleTitle: string;
  startDate: string;
  endDate: string;
  offerFile: string;
  offerVerified: boolean;
  certFile?: string;
  certVerified: boolean;
  revisionRemark?: string;
  diaries: { id: string; week: number; summary: string; hours: number; reviewed: boolean }[];
}

export interface FacultyStudentAppItem {
  id: string;
  refId: string;
  studentName: string;
  prn: string;
  cohort: string;
  type: 'Duty Leave' | 'Undertaking' | 'Attendance Correction' | 'Profile Correction' | 'Lab Clearance';
  subjectLine: string;
  details: string;
  dateRange?: string;
  proofFile?: string;
  submittedAt: string;
  status: 'Pending' | 'Verified' | 'Recommended' | 'Approved' | 'Rejected';
  remark?: string;
}

interface FacultyPortalState {
  adjustments: FacultyAdjustmentItem[];
  materials: FacultyMaterialItem[];
  onlineClasses: FacultyOnlineClassItem[];
  labTickets: FacultyLabTicketItem[];
  noDues: FacultyNoDuesItem[];
  fypTeams: FacultyFypTeamItem[];
  ojtMentees: FacultyOjtItem[];
  applications: FacultyStudentAppItem[];

  addAdjustment: (item: FacultyAdjustmentItem) => void;
  addMaterial: (item: FacultyMaterialItem) => void;
  toggleMaterialPublish: (id: string) => void;
  removeMaterial: (id: string) => void;
  addOnlineClass: (item: FacultyOnlineClassItem) => void;
  updateOnlineClass: (id: string, patch: Partial<FacultyOnlineClassItem>) => void;
  updateLabTicket: (id: string, patch: Partial<FacultyLabTicketItem>) => void;
  toggleNoDues: (id: string) => void;
  toggleFypMeeting: (teamId: string, idx: number) => void;
  addFypFeedback: (teamId: string, author: string, text: string) => void;
  saveFypViva: (teamId: string, score: NonNullable<FacultyFypTeamItem['vivaScore']>) => void;
  toggleOjtVerify: (id: string, field: 'offer' | 'cert') => void;
  toggleOjtDiary: (id: string, diaryId: string) => void;
  setOjtRemark: (id: string, remark: string) => void;
  setApplicationStatus: (id: string, status: FacultyStudentAppItem['status'], remark?: string) => void;
}

export const useFacultyPortalStore = create<FacultyPortalState>()(
  persist(
    (set) => ({
      adjustments: [
        {
          id: 'adj-1',
          kind: 'Extra',
          subject: 'Web Technology (Full Stack)',
          cohort: 'TY BCA · Sem 5',
          date: '2026-12-29',
          slotTime: '02:00 PM – 03:00 PM',
          room: 'Lab 3',
          note: 'Revision session before practical examination.',
          createdAt: '25 Dec 2026',
        },
      ],
      materials: [
        {
          id: 'fm-1',
          subjectCode: 'BCA501',
          subjectName: 'Data Structures & Algorithms',
          unit: 'Unit 3 · Trees & Graphs',
          category: 'Notes',
          title: 'Binary Search Trees & AVL Rotations',
          fileType: 'PDF',
          url: 'https://www.maca.ac.in/',
          version: 'v2',
          status: 'Published',
          notifyCohort: true,
          downloads: 64,
          uploadedAt: '22 Dec 2026',
        },
        {
          id: 'fm-2',
          subjectCode: 'BCA502',
          subjectName: 'Web Technology (Full Stack)',
          unit: 'Unit 4 · React & APIs',
          category: 'Slides',
          title: 'React 19 Hooks & REST Integration Deck',
          fileType: 'PPTX',
          url: 'https://react.dev/learn',
          version: 'v1',
          status: 'Published',
          notifyCohort: true,
          downloads: 52,
          uploadedAt: '20 Dec 2026',
        },
        {
          id: 'fm-3',
          subjectCode: 'BCA503',
          subjectName: 'Database Management Systems',
          unit: 'Unit 2 · Normalization',
          category: 'Lab Sheet',
          title: 'SQL Joins & BCNF Practical Sheet',
          fileType: 'DOCX',
          url: 'https://www.postgresql.org/docs/',
          version: 'v1',
          status: 'Draft',
          notifyCohort: false,
          downloads: 0,
          uploadedAt: '24 Dec 2026',
        },
      ],
      onlineClasses: [
        {
          id: 'foc-1',
          subjectCode: 'BCA502',
          subjectName: 'Web Technology (Full Stack)',
          cohort: 'TY BCA · Sem 5',
          platform: 'Google Meet',
          scheduledDate: '2026-12-28',
          startTime: '11:30',
          endTime: '12:30',
          meetingUrl: 'https://meet.google.com/maca-bca-live',
          agenda: 'JWT rotation & Axios interceptors live walkthrough',
          status: 'Upcoming',
        },
        {
          id: 'foc-2',
          subjectCode: 'BCA503',
          subjectName: 'Database Management Systems',
          cohort: 'TY BCA · Sem 5',
          platform: 'Teams',
          scheduledDate: '2026-12-20',
          startTime: '15:00',
          endTime: '16:00',
          meetingUrl: 'https://teams.microsoft.com/',
          agenda: 'PostgreSQL MVCC, transactions & indexing strategies',
          recordingUrl: 'https://www.youtube.com/watch?v=example',
          status: 'Recorded',
        },
      ],
      labTickets: [
        {
          id: 'lt-1',
          refId: 'LAB/L2/008',
          labName: 'Computer Lab 2',
          pcCode: 'L2-PC14',
          issue: 'Blue screen / RAM boot error',
          severity: 'Critical',
          reportedBy: 'TY BCA · Batch P2',
          reportedAt: '24 Dec 2026',
          status: 'Open',
        },
        {
          id: 'lt-2',
          refId: 'LAB/L1/005',
          labName: 'Computer Lab 1',
          pcCode: 'L1-PC07',
          issue: 'Node.js PATH missing in terminal',
          severity: 'Low',
          reportedBy: 'SY BCS · Batch P1',
          reportedAt: '21 Dec 2026',
          status: 'In Progress',
        },
      ],
      noDues: [
        { id: 'nd-1', studentName: 'Aadil Khan', prn: 'MACA24BCA001', cohort: 'TY BCA · Sem 5', pendingDamageTickets: 0, cleared: true, clearedAt: '22 Dec 2026' },
        { id: 'nd-2', studentName: 'Zoya Khan', prn: 'MACA24BCA002', cohort: 'TY BCA · Sem 5', pendingDamageTickets: 0, cleared: false },
        { id: 'nd-3', studentName: 'Farhan Siddiqui', prn: 'MACA24BCA003', cohort: 'TY BCA · Sem 5', pendingDamageTickets: 1, cleared: false },
      ],
      fypTeams: [
        {
          id: 'fyp-1',
          teamCode: 'FYP-26-07',
          title: 'Maulana Azad College Paperless ERP Portal',
          cohort: 'TY BCA · Sem 6',
          members: ['Aahiya (Frontend Std)', 'Rumana (Frontend Core)', 'Farnaaz (Backend & DB)'],
          domain: 'Full-Stack Web & EdTech',
          docs: ['Synopsis_v2.pdf', 'MACA_SRS_IEEE.pdf', 'ER_Diagram_v2.png'],
          meetingsAttended: [true, true, true, false],
          feedback: [
            { id: 'fb-1', author: 'Dr. Syed Abeduddin', text: 'Database schema is well normalized. Keep mobile layouts crisp.', at: '20 Dec 2026' },
          ],
        },
      ],
      ojtMentees: [
        {
          id: 'ojt-1',
          studentName: 'Aadil Khan',
          prn: 'MACA24BCA001',
          cohort: 'TY BCA · Sem 6',
          companyName: 'Aurangabad Tech Solutions Pvt. Ltd.',
          roleTitle: 'Frontend Developer Intern',
          startDate: '2026-11-01',
          endDate: '2026-12-31',
          offerFile: 'offer_letter_signed.pdf',
          offerVerified: true,
          certVerified: false,
          diaries: [
            { id: 'd-1', week: 1, summary: 'Set up React + TypeScript project and responsive navigation.', hours: 20, reviewed: true },
            { id: 'd-2', week: 2, summary: 'Built form validation and connected REST endpoints.', hours: 22, reviewed: false },
          ],
        },
      ],
      applications: [
        {
          id: 'app-1',
          refId: 'MACA/CS/26/DL/0042',
          studentName: 'Aadil Khan',
          prn: 'MACA24BCA001',
          cohort: 'TY BCA · Sem 5',
          type: 'Duty Leave',
          subjectLine: 'State-Level Hackathon Participation',
          details: 'Represented college at Dr. BAMU Tech Hackathon on 22–23 Dec 2026.',
          dateRange: '22 Dec → 23 Dec 2026',
          proofFile: 'hackathon_invite.pdf',
          submittedAt: '21 Dec 2026, 04:10 PM',
          status: 'Pending',
        },
        {
          id: 'app-2',
          refId: 'MACA/CS/26/AC/0019',
          studentName: 'Zoya Khan',
          prn: 'MACA24BCA002',
          cohort: 'TY BCA · Sem 5',
          type: 'Attendance Correction',
          subjectLine: 'Marked Absent in DBMS Lab (19 Dec)',
          details: 'Attended Batch P1 practical and signed the backup register sheet.',
          dateRange: '19 Dec 2026',
          proofFile: 'register_snapshot.jpg',
          submittedAt: '23 Dec 2026, 11:20 AM',
          status: 'Pending',
        },
      ],

      addAdjustment: (item) => set((s) => ({ adjustments: [item, ...s.adjustments] })),
      addMaterial: (item) => set((s) => ({ materials: [item, ...s.materials] })),
      toggleMaterialPublish: (id) =>
        set((s) => ({
          materials: s.materials.map((m) =>
            m.id === id ? { ...m, status: m.status === 'Published' ? 'Draft' : 'Published' } : m,
          ),
        })),
      removeMaterial: (id) => set((s) => ({ materials: s.materials.filter((m) => m.id !== id) })),
      addOnlineClass: (item) => set((s) => ({ onlineClasses: [item, ...s.onlineClasses] })),
      updateOnlineClass: (id, patch) =>
        set((s) => ({
          onlineClasses: s.onlineClasses.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),
      updateLabTicket: (id, patch) =>
        set((s) => ({
          labTickets: s.labTickets.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),
      toggleNoDues: (id) =>
        set((s) => ({
          noDues: s.noDues.map((n) =>
            n.id === id && n.pendingDamageTickets === 0
              ? { ...n, cleared: !n.cleared, clearedAt: !n.cleared ? new Date().toLocaleDateString('en-IN') : undefined }
              : n,
          ),
        })),
      toggleFypMeeting: (teamId, idx) =>
        set((s) => ({
          fypTeams: s.fypTeams.map((t) =>
            t.id === teamId
              ? { ...t, meetingsAttended: t.meetingsAttended.map((v, i) => (i === idx ? !v : v)) }
              : t,
          ),
        })),
      addFypFeedback: (teamId, author, text) =>
        set((s) => ({
          fypTeams: s.fypTeams.map((t) =>
            t.id === teamId
              ? {
                  ...t,
                  feedback: [
                    ...t.feedback,
                    { id: `fb-${Date.now()}`, author, text, at: new Date().toLocaleDateString('en-IN') },
                  ],
                }
              : t,
          ),
        })),
      saveFypViva: (teamId, score) =>
        set((s) => ({
          fypTeams: s.fypTeams.map((t) => (t.id === teamId ? { ...t, vivaScore: score } : t)),
        })),
      toggleOjtVerify: (id, field) =>
        set((s) => ({
          ojtMentees: s.ojtMentees.map((o) =>
            o.id === id
              ? field === 'offer'
                ? { ...o, offerVerified: !o.offerVerified }
                : { ...o, certVerified: !o.certVerified }
              : o,
          ),
        })),
      toggleOjtDiary: (id, diaryId) =>
        set((s) => ({
          ojtMentees: s.ojtMentees.map((o) =>
            o.id === id
              ? { ...o, diaries: o.diaries.map((d) => (d.id === diaryId ? { ...d, reviewed: !d.reviewed } : d)) }
              : o,
          ),
        })),
      setOjtRemark: (id, remark) =>
        set((s) => ({
          ojtMentees: s.ojtMentees.map((o) => (o.id === id ? { ...o, revisionRemark: remark } : o)),
        })),
      setApplicationStatus: (id, status, remark) =>
        set((s) => ({
          applications: s.applications.map((a) =>
            a.id === id ? { ...a, status, remark: remark ?? a.remark } : a,
          ),
        })),
    }),
    { name: 'maca-faculty-portal-v1' },
  ),
);
