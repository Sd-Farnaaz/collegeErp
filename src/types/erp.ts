export type UserRole = 'student' | 'staff' | 'hod';

export type Programme = 'BCA' | 'BCS';
export type AcademicYear = 'FY' | 'SY' | 'TY';
export type Semester = 1 | 2 | 3 | 4 | 5 | 6;
export type Division = 'A' | 'B';
export type PracticalBatch = 'P1' | 'P2' | 'P3';
export type SubjectType = 'Theory' | 'Practical' | 'Both';
export type SessionType = 'Theory' | 'Practical';

export interface DemoUser {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  password: string; // Demo only — simulated client-side auth
  designation?: string;
  department: string;
  avatarInitials: string;
  // Role-linked entity id
  studentId?: string;
  facultyId?: string;
}

export interface StudentRecord {
  id: string;
  prn: string;
  rollNo: string;
  name: string;
  email: string;
  phone: string;
  parentPhone: string;
  address: string;
  city: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: string;
  programme: Programme;
  year: AcademicYear;
  semester: Semester;
  division: Division;
  batch: PracticalBatch;
  admissionYear: string;
  status: 'Active' | 'Probation' | 'Alumni';
  guardianName: string;
}

export interface FacultyRecord {
  id: string;
  employeeId: string;
  name: string;
  designation: string;
  email: string;
  phone: string;
  qualification: string;
  specialization: string;
  department: string;
  joiningDate: string;
  role: 'staff' | 'hod';
  officeRoom: string;
  maxWeeklyLoad: number;
  status: 'Active' | 'On Leave';
}

export interface SyllabusUnit {
  unitNumber: number;
  title: string;
  topics: string[];
  hours: number;
  completedHours: number;
}

export interface SubjectRecord {
  id: string;
  code: string;
  name: string;
  shortName: string;
  programme: Programme;
  year: AcademicYear;
  semester: Semester;
  credits: number;
  type: SubjectType;
  theoryHoursPerWeek: number;
  practicalHoursPerWeek: number;
  facultyId: string;
  labFacultyId?: string;
  divisions: Division[];
  syllabus: SyllabusUnit[];
  semesterHistory?: { semester: Semester; label: string; sgpa: number; credits: number; status: string }[];
}

export interface TimetableSlot {
  id: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  subjectId: string;
  facultyId: string;
  substituteFacultyId?: string;
  programme: Programme;
  semester: Semester;
  division: Division;
  batch?: PracticalBatch; // for practicals
  sessionType: SessionType;
  room: string;
  status: 'Scheduled' | 'Cancelled' | 'Rescheduled';
  rescheduledNote?: string;
  onlineLink?: string;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Duty Leave';

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  sessionType: SessionType;
  slotId?: string;
  facultyId: string;
  programme: Programme;
  semester: Semester;
  division: Division;
  batch?: PracticalBatch;
  topicCovered: string;
  entries: Record<string, AttendanceStatus>; // studentId -> status
  markedAt: string;
}

export type MaterialCategory =
  | 'Lecture Notes'
  | 'Syllabus'
  | 'Practical Manual'
  | 'Previous Year Paper'
  | 'Presentation';

export interface StudyMaterial {
  id: string;
  subjectId: string;
  unitNumber: number;
  title: string;
  category: MaterialCategory;
  fileName: string;
  fileType: 'PDF' | 'PPTX' | 'DOCX' | 'ZIP';
  fileSize: string;
  uploadedBy: string; // facultyId
  uploadedAt: string;
  description: string;
  programme: Programme;
  semester: Semester;
  downloads: number;
  previewSummary: string;
}

export type AssignmentStatus = 'Draft' | 'Published' | 'Closed';
export type StudentSubmissionState = 'Pending' | 'Submitted' | 'Overdue' | 'Evaluated';

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  submittedAt: string;
  fileName?: string;
  fileSize?: string;
  githubUrl?: string;
  note?: string;
  marks?: number;
  feedback?: string;
  evaluatedAt?: string;
  evaluatedBy?: string;
  attempt: number;
}

export interface AssignmentRecord {
  id: string;
  title: string;
  subjectId: string;
  facultyId: string;
  programme: Programme;
  semester: Semester;
  division: Division;
  type: 'Assignment' | 'Practical' | 'Lab Journal';
  description: string;
  instructions: string[];
  maxMarks: number;
  dueDate: string; // YYYY-MM-DD
  allowResubmission: boolean;
  status: AssignmentStatus;
  createdAt: string;
  attachmentName?: string;
}

export interface AssessmentQuestion {
  id: string;
  type: 'mcq' | 'short';
  prompt: string;
  marks: number;
  options?: string[];
  correctOptionIndex?: number;
  sampleAnswer?: string;
}

export interface AssessmentAttempt {
  id: string;
  assessmentId: string;
  studentId: string;
  answers: Record<string, string | number>; // questionId -> option index or text
  startedAt: string;
  submittedAt: string;
  objectiveScore: number;
  shortAnswerScore?: number;
  totalScore?: number;
  evaluated: boolean;
  feedback?: string;
  evaluatedBy?: string;
}

export interface AssessmentRecord {
  id: string;
  title: string;
  subjectId: string;
  facultyId: string;
  programme: Programme;
  semester: Semester;
  division: Division;
  durationMinutes: number;
  totalMarks: number;
  dueDate: string;
  instructions: string[];
  status: 'Draft' | 'Published' | 'Closed';
  questions: AssessmentQuestion[];
  createdAt: string;
}

export interface OnlineClassRecord {
  id: string;
  title: string;
  subjectId: string;
  facultyId: string;
  programme: Programme;
  semester: Semester;
  division: Division;
  date: string;
  startTime: string;
  endTime: string;
  platform: 'Google Meet' | 'Microsoft Teams' | 'Zoom';
  meetingUrl: string;
  status: 'Upcoming' | 'Live' | 'Recorded';
  recordingUrl?: string;
  durationLabel?: string;
  agenda: string;
}

export type ApplicationType =
  | 'Duty Leave'
  | 'Attendance Undertaking'
  | 'Attendance Correction'
  | 'Division Change'
  | 'Subject Change'
  | 'Profile Correction';

export type ApplicationStatus = 'Pending' | 'Under Review' | 'Approved' | 'Rejected';

export interface ApplicationRecord {
  id: string;
  referenceId: string;
  studentId: string;
  type: ApplicationType;
  subject: string;
  reason: string;
  targetDate?: string;
  targetSubjectId?: string;
  requestedValue?: string;
  attachmentName?: string;
  attachmentSize?: string;
  status: ApplicationStatus;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewerRemarks?: string;
  routedTo: 'staff' | 'hod';
}

export type LabPcStatus = 'Operational' | 'Issue Reported' | 'Maintenance';

export interface LabPc {
  id: string;
  code: string; // e.g., PC-01
  row: number;
  col: number;
  specs: string;
  status: LabPcStatus;
  assignedStudentId?: string;
}

export interface ComputerLab {
  id: string;
  name: string;
  room: string;
  building: string;
  capacity: number;
  batches: PracticalBatch[];
  inChargeFacultyId: string;
  softwareStack: string[];
  pcs: LabPc[];
}

export interface LabIssueRecord {
  id: string;
  referenceId: string;
  labId: string;
  pcCode: string;
  reportedBy: string; // studentId or facultyId
  reporterRole: UserRole;
  reporterName: string;
  category: 'Hardware' | 'Software' | 'Network' | 'Peripherals';
  severity: 'Low' | 'Medium' | 'High';
  description: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  reportedAt: string;
  resolutionNote?: string;
  updatedAt: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  notes?: string;
}

export interface ProjectFeedback {
  id: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  comment: string;
}

export interface ProjectRecord {
  id: string;
  title: string;
  abstract: string;
  programme: Programme;
  semester: Semester;
  domain: string;
  techStack: string[];
  teamMemberIds: string[];
  leaderId: string;
  guideFacultyId?: string;
  githubUrl: string;
  status: 'Pending Approval' | 'Approved' | 'Revision Requested';
  progressPercent: number;
  milestones: ProjectMilestone[];
  documents: { id: string; label: string; fileName: string; fileSize: string; uploadedAt: string }[];
  feedback: ProjectFeedback[];
  submittedAt: string;
  hodRemarks?: string;
}

export interface InternshipDiaryEntry {
  id: string;
  weekNumber: number;
  weekRange: string;
  summary: string;
  hoursLogged: number;
  submittedAt: string;
}

export interface InternshipRecord {
  id: string;
  studentId: string;
  companyName: string;
  companyLocation: string;
  roleTitle: string;
  mentorName: string;
  mentorEmail: string;
  startDate: string;
  endDate: string;
  mode: 'On-site' | 'Hybrid' | 'Remote';
  stipend?: string;
  offerLetterFile?: string;
  completionCertFile?: string;
  diaryEntries: InternshipDiaryEntry[];
  status: 'Pending Verification' | 'Verified' | 'Revision Needed';
  verifiedBy?: string;
  remarks?: string;
}

export type NoticeCategory =
  | 'Departmental'
  | 'Academic'
  | 'Attendance'
  | 'Timetable'
  | 'Assignment'
  | 'Event';

export interface NoticeRecord {
  id: string;
  title: string;
  content: string;
  category: NoticeCategory;
  audience: 'All' | 'Students' | 'Staff';
  programmeFilter: 'All' | Programme;
  pinned: boolean;
  publishedBy: string; // facultyId
  publisherName: string;
  publishedAt: string;
  expiresAt?: string;
  attachmentName?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: NoticeCategory;
  targetRoles: UserRole[];
  targetUserId?: string;
  createdAt: string;
  linkTo?: string;
  readBy: string[]; // userId[]
}

export interface StaffLeaveRecord {
  id: string;
  referenceId: string;
  facultyId: string;
  leaveType: 'Casual Leave' | 'Medical Leave' | 'Academic Duty' | 'On-Duty (University)';
  fromDate: string;
  toDate: string;
  reason: string;
  proxyFacultyId: string;
  proxySlotsNote: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  submittedAt: string;
  hodRemarks?: string;
}

export interface EventRecord {
  id: string;
  title: string;
  category: 'Workshop' | 'Seminar' | 'Hackathon' | 'Alumni Talk' | 'Cultural';
  date: string;
  time: string;
  venue: string;
  organizer: string;
  description: string;
  seatsTotal: number;
  registeredIds: string[];
  imageKey?: 'lab' | 'collab' | 'campus';
}

export interface LostFoundItem {
  id: string;
  type: 'Lost' | 'Found';
  title: string;
  location: string;
  date: string;
  description: string;
  contactName: string;
  contactDetail: string;
  status: 'Open' | 'Claimed' | 'Returned';
  postedBy: string;
}

export interface SupportTicket {
  id: string;
  referenceId: string;
  userId: string;
  userName: string;
  role: UserRole;
  category: 'Academic Portal' | 'Attendance' | 'Lab Access' | 'Profile & Account' | 'General';
  subject: string;
  description: string;
  status: 'Open' | 'In Review' | 'Resolved';
  createdAt: string;
  response?: string;
}

export interface AcademicStructureItem {
  id: string;
  programme: Programme;
  year: AcademicYear;
  semester: Semester;
  divisions: Division[];
  batches: PracticalBatch[];
  intakeCapacity: number;
  enrolledCount: number;
  classCoordinatorId: string;
  active: boolean;
}

export interface ErpSettings {
  attendanceThreshold: number; // default 75
  academicSession: string;
  currentTerm: string;
  departmentName: string;
  collegeName: string;
  city: string;
  allowStudentLabReports: boolean;
  allowLateSubmissions: boolean;
  autoNotifyShortage: boolean;
}

export interface ErpDatabase {
  version: number;
  settings: ErpSettings;
  users: DemoUser[];
  students: StudentRecord[];
  faculty: FacultyRecord[];
  subjects: SubjectRecord[];
  academicStructures: AcademicStructureItem[];
  timetable: TimetableSlot[];
  attendanceRecords: AttendanceRecord[];
  materials: StudyMaterial[];
  assignments: AssignmentRecord[];
  submissions: AssignmentSubmission[];
  assessments: AssessmentRecord[];
  attempts: AssessmentAttempt[];
  onlineClasses: OnlineClassRecord[];
  applications: ApplicationRecord[];
  labs: ComputerLab[];
  labIssues: LabIssueRecord[];
  projects: ProjectRecord[];
  internships: InternshipRecord[];
  notices: NoticeRecord[];
  notifications: NotificationItem[];
  staffLeaves: StaffLeaveRecord[];
  events: EventRecord[];
  lostFound: LostFoundItem[];
  supportTickets: SupportTicket[];
}

export interface AuthSession {
  userId: string;
  role: UserRole;
  rememberMe: boolean;
  loggedInAt: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'warning' | 'info';
}
