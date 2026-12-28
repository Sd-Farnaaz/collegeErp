import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface StudentPrefs {
  pushAttendance: boolean;
  pushAssignments: boolean;
  pushNotices: boolean;
  emailDigest: boolean;
  inAppSound: boolean;
  compactView: boolean;
}

export interface StudentMaterialItem {
  id: string;
  subjectCode: string;
  subjectName: string;
  unit: string;
  category: string;
  title: string;
  fileType: 'PDF' | 'PPTX' | 'DOCX' | 'ZIP' | 'Link';
  url: string;
  uploadedBy: string;
  uploadedAt: string;
  sizeLabel: string;
  version: string;
  downloads: number;
  bookmarked?: boolean;
}

export interface StudentOnlineClassItem {
  id: string;
  subjectCode: string;
  subjectName: string;
  facultyName: string;
  platform: 'Google Meet' | 'Jitsi' | 'Teams' | 'Zoom';
  scheduledDate: string;
  startTime: string;
  endTime: string;
  meetingUrl: string;
  agenda: string;
  status: 'Upcoming' | 'Live' | 'Recorded' | 'Cancelled';
  recordingUrl?: string;
  cancelReason?: string;
}

export type StudentAppType =
  | 'Duty Leave'
  | 'Undertaking'
  | 'Attendance Correction'
  | 'Subject Change'
  | 'Profile Correction'
  | 'Lab Clearance';

export interface StudentApplicationRecord {
  id: string;
  refId: string;
  studentName: string;
  studentPrn: string;
  type: StudentAppType;
  subjectLine: string;
  details: string;
  fromDate?: string;
  toDate?: string;
  proofFileName?: string;
  submittedAt: string;
  status: 'Pending' | 'Verified' | 'Recommended' | 'Approved' | 'Rejected';
  remark?: string;
  qrHash?: string;
}

export interface StudentNoticeItem {
  id: string;
  title: string;
  category: 'Pinned' | 'Academic' | 'Attendance' | 'Timetable' | 'Assignment' | 'Exam' | 'Event';
  postedBy: string;
  postedAt: string;
  body: string;
  pinned?: boolean;
  isRead?: boolean;
  attachmentUrl?: string | null;
}

export interface StudentTicketReply {
  id: string;
  sender: string;
  role: 'student' | 'staff' | 'hod';
  message: string;
  sentAt: string;
}

export interface StudentTicketItem {
  id: string;
  refId: string;
  category: 'Portal / Login' | 'Attendance' | 'Exams & Assessments' | 'Lab / PC' | 'Scholarship / Fees' | 'Confidential Grievance';
  subject: string;
  description: string;
  confidential: boolean;
  screenshotName?: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  slaLabel: string;
  createdAt: string;
  replies: StudentTicketReply[];
}

export interface StudentFypRecord {
  id: string;
  teamCode: string;
  title: string;
  domain: string;
  members: string[];
  guideName: string;
  abstract: string;
  githubUrl?: string;
  dupeWarning?: string;
  milestones: { label: string; done: boolean; fileName?: string }[];
  feedback: { id: string; author: string; text: string; at: string }[];
}

export interface StudentOjtRecord {
  id: string;
  companyName: string;
  roleTitle: string;
  startDate: string;
  endDate: string;
  offerFileName?: string;
  offerVerified: boolean;
  certFileName?: string;
  certVerified: boolean;
  revisionRemark?: string;
  diaries: { id: string; week: number; summary: string; hours: number; reviewed: boolean }[];
}

export interface StudentEventRecord {
  id: string;
  title: string;
  category: 'Workshop' | 'Hackathon' | 'Seminar' | 'Cultural';
  date: string;
  venue: string;
  seatsTotal: number;
  seatsTaken: number;
  registered: boolean;
  feedbackSubmitted: boolean;
  certificateRef?: string;
  description: string;
}

export interface StudentLostFoundRecord {
  id: string;
  kind: 'Lost' | 'Found';
  title: string;
  location: string;
  date: string;
  description: string;
  postedBy: string;
  contactMasked: string;
  status: 'Open' | 'Claim Pending' | 'Returned';
  claimNote?: string;
  imageLabel: string;
}

interface StudentPortalState {
  prefs: StudentPrefs;
  materials: StudentMaterialItem[];
  onlineClasses: StudentOnlineClassItem[];
  applications: StudentApplicationRecord[];
  notices: StudentNoticeItem[];
  tickets: StudentTicketItem[];
  fyp: StudentFypRecord;
  ojt: StudentOjtRecord;
  events: StudentEventRecord[];
  lostFound: StudentLostFoundRecord[];
  aiFeatureEnabled: boolean;

  updatePrefs: (patch: Partial<StudentPrefs>) => void;
  toggleBookmark: (id: string) => void;
  addApplication: (item: StudentApplicationRecord) => void;
  markNoticeReadLocal: (id: string) => void;
  addTicket: (item: StudentTicketItem) => void;
  replyTicket: (id: string, reply: StudentTicketReply) => void;
  reopenTicket: (id: string) => void;
  updateFyp: (patch: Partial<StudentFypRecord>) => void;
  addOjtDiary: (week: number, summary: string, hours: number) => void;
  updateOjtDoc: (kind: 'offer' | 'cert', fileName: string) => void;
  updateOjtCompany: (patch: Pick<StudentOjtRecord, 'companyName' | 'roleTitle' | 'startDate' | 'endDate'>) => void;
  toggleEventReg: (id: string) => void;
  submitEventFeedback: (id: string) => void;
  addLostFound: (item: StudentLostFoundRecord) => void;
  claimLostFound: (id: string, note: string) => void;
  toggleAiPreview: () => void;
}

export const useStudentPortalStore = create<StudentPortalState>()(
  persist(
    (set) => ({
      prefs: {
        pushAttendance: true,
        pushAssignments: true,
        pushNotices: true,
        emailDigest: false,
        inAppSound: true,
        compactView: false,
      },
      materials: [
        {
          id: 'sm-1',
          subjectCode: 'BCA501',
          subjectName: 'Data Structures & Algorithms',
          unit: 'Unit 3 · Trees & Graphs',
          category: 'Notes',
          title: 'Binary Search Trees & AVL Rotations',
          fileType: 'PDF',
          url: 'https://www.maca.ac.in/',
          uploadedBy: 'Department Faculty',
          uploadedAt: '22 Dec 2026',
          sizeLabel: '2.4 MB',
          version: 'v2',
          downloads: 64,
          bookmarked: true,
        },
        {
          id: 'sm-2',
          subjectCode: 'BCA502',
          subjectName: 'Web Technology (Full Stack)',
          unit: 'Unit 4 · React & REST',
          category: 'Slides',
          title: 'React 19 Hooks & API Integration Deck',
          fileType: 'PPTX',
          url: 'https://react.dev/learn',
          uploadedBy: 'Department Faculty',
          uploadedAt: '20 Dec 2026',
          sizeLabel: '4.1 MB',
          version: 'v1',
          downloads: 52,
        },
        {
          id: 'sm-3',
          subjectCode: 'BCA503',
          subjectName: 'Database Management Systems',
          unit: 'Unit 2 · Normalization',
          category: 'Lab Sheet',
          title: 'SQL Joins & BCNF Practice Sheet',
          fileType: 'DOCX',
          url: 'https://www.postgresql.org/docs/',
          uploadedBy: 'Department Faculty',
          uploadedAt: '18 Dec 2026',
          sizeLabel: '1.1 MB',
          version: 'v1',
          downloads: 49,
        },
      ],
      onlineClasses: [
        {
          id: 'soc-1',
          subjectCode: 'BCA502',
          subjectName: 'Web Technology (Full Stack)',
          facultyName: 'Department Faculty',
          platform: 'Google Meet',
          scheduledDate: '2026-12-28',
          startTime: '11:30',
          endTime: '12:30',
          meetingUrl: 'https://meet.google.com/maca-web-class',
          agenda: 'JWT rotation & Axios interceptors live demo',
          status: 'Upcoming',
        },
        {
          id: 'soc-2',
          subjectCode: 'BCA501',
          subjectName: 'Data Structures & Algorithms',
          facultyName: 'Department Faculty',
          platform: 'Jitsi',
          scheduledDate: '2026-12-26',
          startTime: '15:00',
          endTime: '16:00',
          meetingUrl: 'https://meet.jit.si/maca-dsa-live',
          agenda: 'Live doubt-clearing session on shortest path algorithms',
          status: 'Live',
        },
        {
          id: 'soc-3',
          subjectCode: 'BCA503',
          subjectName: 'Database Management Systems',
          facultyName: 'Department Faculty',
          platform: 'Teams',
          scheduledDate: '2026-12-20',
          startTime: '15:00',
          endTime: '16:00',
          meetingUrl: 'https://teams.microsoft.com/',
          agenda: 'ACID transactions, locking & PostgreSQL MVCC',
          status: 'Recorded',
          recordingUrl: 'https://www.youtube.com/watch?v=example',
        },
      ],
      applications: [
        {
          id: 'sa-1',
          refId: 'MACA/CS/26/DL/0042',
          studentName: 'Aadil Khan',
          studentPrn: 'MACA24BCA001',
          type: 'Duty Leave',
          subjectLine: 'State-Level Hackathon Participation',
          details: 'Represented Maulana Azad College at Dr. BAMU Tech Hackathon.',
          fromDate: '2026-12-22',
          toDate: '2026-12-23',
          proofFileName: 'hackathon_invite_letter.pdf',
          submittedAt: '21 Dec 2026, 04:10 PM',
          status: 'Approved',
          remark: 'Invite letter verified. Duty leave granted.',
          qrHash: '9f86d081884c7d659a2feaa0c55ad015',
        },
      ],
      notices: [
        {
          id: 'sn-1',
          title: 'Final-Year Project Synopsis Deadline Extended',
          category: 'Pinned',
          postedBy: 'Dr. Syed Abeduddin (HOD)',
          postedAt: '24 Dec 2026',
          body: 'All TY groups must upload their final synopsis PDF and GitHub repository URL before 05 January 2027.',
          pinned: true,
          isRead: false,
        },
        {
          id: 'sn-2',
          title: 'Minimum 75% Attendance Reminder',
          category: 'Attendance',
          postedBy: 'Academic Coordinator',
          postedAt: '22 Dec 2026',
          body: 'Students below 75% overall attendance should submit valid Duty Leave or undertaking applications digitally.',
          isRead: false,
        },
      ],
      tickets: [
        {
          id: 'stk-1',
          refId: 'MACA/CS/26/SUP/0104',
          category: 'Attendance',
          subject: 'Practical batch timetable mismatch',
          description: 'Please verify my assigned practical batch P2 mapping.',
          confidential: false,
          status: 'In Progress',
          slaLabel: 'SLA: 24h left',
          createdAt: '24 Dec 2026, 02:15 PM',
          replies: [
            {
              id: 'sr-1',
              sender: 'Lab Coordinator',
              role: 'staff',
              message: 'Checking your enrolment record now — will update shortly.',
              sentAt: '24 Dec 2026, 05:00 PM',
            },
          ],
        },
      ],
      fyp: {
        id: 'fyp-self',
        teamCode: 'FYP-26-07',
        title: 'Maulana Azad College Paperless ERP Portal',
        domain: 'Full-Stack Web & EdTech',
        members: ['Aahiya (Frontend)', 'Rumana (Frontend Core)', 'Farnaaz (Backend & DB)'],
        guideName: 'Dr. Syed Abeduddin',
        abstract: 'Unified departmental ERP covering attendance tracking, conflict-free timetables, assessments, QR slips, and NAAC exports.',
        githubUrl: 'https://github.com/Sd-Farnaaz/collegeErp',
        milestones: [
          { label: 'Team Formation & Title Approval', done: true, fileName: 'team_approval.pdf' },
          { label: 'SRS & Database ER Diagram', done: true, fileName: 'MACA_SRS_v2.pdf' },
          { label: 'Core Module Implementation', done: false },
          { label: 'Final Viva & Blackbook Submission', done: false },
        ],
        feedback: [
          { id: 'fb-1', author: 'Dr. Syed Abeduddin', text: 'ER schema is well normalized. Keep mobile layouts responsive.', at: '20 Dec 2026' },
        ],
      },
      ojt: {
        id: 'ojt-self',
        companyName: 'Aurangabad Tech Solutions Pvt. Ltd.',
        roleTitle: 'Frontend Developer Intern',
        startDate: '2026-11-01',
        endDate: '2026-12-31',
        offerFileName: 'offer_letter_signed.pdf',
        offerVerified: true,
        certVerified: false,
        diaries: [
          { id: 'od-1', week: 1, summary: 'Set up React + TypeScript workspace and built responsive layout.', hours: 20, reviewed: true },
          { id: 'od-2', week: 2, summary: 'Implemented Zod form validation and API integration.', hours: 22, reviewed: false },
        ],
      },
      events: [
        {
          id: 'ev-1',
          title: 'Full-Stack React & .NET Bootcamp 2027',
          category: 'Workshop',
          date: '10 Jan 2027 · 10:00 AM',
          venue: 'Seminar Hall A, Science Wing',
          seatsTotal: 120,
          seatsTaken: 86,
          registered: true,
          feedbackSubmitted: false,
          certificateRef: 'MACA/CS/27/CERT/0112',
          description: 'Hands-on department workshop covering API integration, PostgreSQL indexing, and clean UI design.',
        },
        {
          id: 'ev-2',
          title: 'Azad CodeSprint — Annual Hackathon',
          category: 'Hackathon',
          date: '24 Jan 2027 · 09:00 AM',
          venue: 'Computer Labs 1–3',
          seatsTotal: 90,
          seatsTaken: 64,
          registered: false,
          feedbackSubmitted: false,
          description: '8-hour team coding challenge focused on smart campus and civic-tech solutions.',
        },
      ],
      lostFound: [
        {
          id: 'lf-1',
          kind: 'Found',
          title: 'Blue Casio Scientific Calculator',
          location: 'Computer Lab 2 (Row 3)',
          date: '24 Dec 2026',
          description: 'Found near PC-11 after morning practical. Describe cover sticker to claim.',
          postedBy: 'Lab Attendant',
          contactMasked: '+91 ••••• ••104',
          status: 'Open',
          imageLabel: 'Calculator Photo Placeholder',
        },
        {
          id: 'lf-2',
          kind: 'Lost',
          title: 'MACA Student ID Card Holder',
          location: 'Main Campus Gate',
          date: '23 Dec 2026',
          description: 'Black lanyard with maroon card sleeve lost near parking area.',
          postedBy: 'BCS Student',
          contactMasked: '+91 ••••• ••882',
          status: 'Open',
          imageLabel: 'ID Holder Reference',
        },
      ],
      aiFeatureEnabled: true,

      updatePrefs: (patch) => set((s) => ({ prefs: { ...s.prefs, ...patch } })),
      toggleBookmark: (id) =>
        set((s) => ({
          materials: s.materials.map((m) => (m.id === id ? { ...m, bookmarked: !m.bookmarked } : m)),
        })),
      addApplication: (item) => set((s) => ({ applications: [item, ...s.applications] })),
      markNoticeReadLocal: (id) =>
        set((s) => ({
          notices: s.notices.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
        })),
      addTicket: (item) => set((s) => ({ tickets: [item, ...s.tickets] })),
      replyTicket: (id, reply) =>
        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === id ? { ...t, replies: [...t.replies, reply], status: 'In Progress' } : t,
          ),
        })),
      reopenTicket: (id) =>
        set((s) => ({
          tickets: s.tickets.map((t) => (t.id === id ? { ...t, status: 'Open' } : t)),
        })),
      updateFyp: (patch) => set((s) => ({ fyp: { ...s.fyp, ...patch } })),
      addOjtDiary: (week, summary, hours) =>
        set((s) => ({
          ojt: {
            ...s.ojt,
            diaries: [...s.ojt.diaries, { id: `od-${Date.now()}`, week, summary, hours, reviewed: false }],
          },
        })),
      updateOjtDoc: (kind, fileName) =>
        set((s) => ({
          ojt:
            kind === 'offer'
              ? { ...s.ojt, offerFileName: fileName, offerVerified: false }
              : { ...s.ojt, certFileName: fileName, certVerified: false },
        })),
      updateOjtCompany: (patch) => set((s) => ({ ojt: { ...s.ojt, ...patch } })),
      toggleEventReg: (id) =>
        set((s) => ({
          events: s.events.map((ev) => {
            if (ev.id !== id) return ev;
            const next = !ev.registered;
            return { ...ev, registered: next, seatsTaken: ev.seatsTaken + (next ? 1 : -1) };
          }),
        })),
      submitEventFeedback: (id) =>
        set((s) => ({
          events: s.events.map((ev) =>
            ev.id === id
              ? {
                  ...ev,
                  feedbackSubmitted: true,
                  certificateRef: ev.certificateRef ?? `MACA/CS/27/CERT/${Math.floor(1000 + Math.random() * 9000)}`,
                }
              : ev,
          ),
        })),
      addLostFound: (item) => set((s) => ({ lostFound: [item, ...s.lostFound] })),
      claimLostFound: (id, note) =>
        set((s) => ({
          lostFound: s.lostFound.map((lf) => (lf.id === id ? { ...lf, status: 'Claim Pending', claimNote: note } : lf)),
        })),
      toggleAiPreview: () => set((s) => ({ aiFeatureEnabled: !s.aiFeatureEnabled })),
    }),
    { name: 'maca-student-portal-v1' },
  ),
);
