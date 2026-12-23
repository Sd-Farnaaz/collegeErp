# MACA ERP — BCA & BCS Departmental Pilot (Frontend Prototype)

A refined, presentation-ready College ERP frontend prototype built for **Maulana Azad College of Arts, Science and Commerce, Aurangabad (Department of Computer Science & Applications)**.

This prototype validates user experience, academic workflows, module scope, and role-based access ahead of **ASP.NET Core Web API** backend development. Initially scoped to **BCA & BCS** programmes (FY, SY, TY · Semesters I–VI · Divisions A/B · Practical Batches P1–P3), with a clean modular architecture ready for additional departments.

---

## Demo Credentials

> **Security Notice:** Authentication is simulated client-side using React/Zustand and `localStorage`. It is **not** production security. In production, every request will be authenticated and authorized by ASP.NET Core Web API policies.

| Role | Email | Password | Demo Identity |
| --- | --- | --- | --- |
| **Student** | `student@demo.maca.erp` | `Demo@123` | Ayaan Shaikh (TY BCA · Sem V · Div A · Batch P1) |
| **Staff / Faculty** | `staff@demo.maca.erp` | `Demo@123` | Prof. Farhan Qureshi (Assistant Professor) |
| **HOD** | `hod@demo.maca.erp` | `Demo@123` | Dr. Naseem Siddiqui (Head of Department) |

A one-click **Quick Demo Account Selection** strip is available on the login screen.

---

## Local Setup & Commands

```bash
npm install
npm run dev       # Start local Vite dev server
npm run typecheck # Strict TypeScript verification
npm run build     # Production build check
npm run preview   # Preview built bundle locally
```

---

## Technology Stack

- **React 19 + Vite 6 + TypeScript (strict)**
- **Tailwind CSS v4** (custom `@theme` tokens implementing Forest Green `#123B35`, Secondary Green `#287667`, Accent Gold `#C5A05B`, Background Ivory `#F7F8F4`, Light Sage `#DDEBE5`)
- **Typography:** Manrope (headings) & Inter (body, tables, forms)
- **React Router DOM v7** with protected role-based route guards
- **Zustand** store persisted to `localStorage`
- **React Hook Form + Zod** for form validation
- **Recharts** for HOD departmental analytics
- **Lucide React** for consistent institutional iconography

---

## Implemented Modules

### Student Portal (`/student/*`)
- **Dashboard:** Greeting, academic cohort badges, live overall attendance, shortage alert banner, today's schedule, pending assignments, LLE quizzes, deadlines, announcements, and FYP progress.
- **My Profile:** Read-only PRN/roll/cohort details, editable contact info, and academic correction request workflow.
- **My Academics:** Semester-wise subjects, credits, theory/practical breakdown, unit-wise syllabus progress, and progression history.
- **Timetable:** Weekly grid & daily view, practical batch filter, rescheduled/cancelled indicators, substitute faculty, and online lecture links.
- **Attendance:** Mathematically consistent calculations over `attendanceRecords`, separate theory/practical percentages, calendar indicators, configurable threshold (default `75%`), shortage alerts, **attendance recovery calculator**, and correction request modal.
- **Study Materials:** Subject-wise folders, unit notes, syllabi, manuals, PYQs, search & category filters, preview modal, and simulated download counter.
- **Assignments & Practicals:** Status tabs (Pending, Overdue, Submitted, Evaluated), simulated file attachment + GitHub URL submission, history, marks, feedback, and resubmission support.
- **LLE Assessments:** Interactive mock quiz workflow with countdown timer, MCQ & short-answer questions, question navigator, auto objective scoring, and faculty-evaluated result screen.
- **Online Classes:** Upcoming external meeting links (Meet/Teams/Zoom) and recorded revision sessions.
- **Digital Applications:** Duty Leave, Attendance Undertaking, Attendance Correction, Division Change, Subject Change, and Profile Correction with reference IDs and approval history.
- **Computer Lab:** Visual row×column workstation layout, assigned PC highlight, hardware/software issue reporting, and resolution tracker.
- **Final-Year Project:** Registration/editing, tech stack, milestones, progress slider, simulated document upload, GitHub link, and faculty feedback.
- **Internship & OJT:** Company registration, offer letter selection, weekly work diary log, completion certificate attachment, and verification status.
- **Notice Board, Events & Activities, Lost & Found, Help & Support, Settings, and AI Study Assistant Preview** (predefined static demo responses only — no external AI API).

### Staff / Faculty Portal (`/staff/*`)
- Action-focused **Faculty Dashboard** prioritizing daily lectures & pending review queues.
- Assigned Subjects & Classes, Teaching Timetable, and searchable Student Directory with live attendance.
- **Lecture-wise Attendance Marking** (P / A / DL) + History & single-entry correction editor.
- Study Material upload/management, Assignment creation & evaluation, LLE Assessment creation & grading.
- Lab Issue Tracker, Project Guidance feedback, Internship Verification, Student Application review, Departmental Notices, and Leave Application with proxy faculty coverage.

### HOD Portal (`/hod/*`)
- **Governance Overview Dashboard** with programme & semester filters, compact attendance and faculty workload charts (Recharts), shortage watchlist, and pending approval queues.
- Academic Structure Matrix (BCA & BCS cohorts), Subject-to-Faculty Allocation (updates workload live), **Timetable Management with automatic faculty/room conflict detection**.
- Faculty Management, Student Management, Attendance Monitoring with threshold compliance filtering, Project Approvals & Guide Allocation, Unified Approval Queue (Student Applications + Staff Leave/Proxy), Lab Management, Department Notices, and **Excel-compatible CSV Report Exports**.
- Configurable Department Settings (including live attendance threshold update reflected across all portals).

---

## Demonstrable Interconnected Workflows

All changes persist in `localStorage` across demo account switches and page refreshes:

1. **Attendance:** Staff marks or edits lecture attendance → Student sees updated percentages, calendar & recovery math → HOD sees updated analytics, charts, shortage watchlist & CSV exports.
2. **Assignments:** Staff publishes an assignment → Student submits file/GitHub link → Staff grades with feedback → Student views Evaluated score & feedback.
3. **Digital Applications:** Student submits a request → Staff/HOD approves/rejects with remarks → Student tracks updated status & reference ID.
4. **Final-Year Project:** Student registers/updates project → HOD approves & allocates guide → Staff guide posts feedback → Student tracks milestones & feedback.
5. **Communication:** HOD/Staff publishes a notice → Relevant role Notice Board & header notification bell update immediately.
6. **Lab Tickets:** Student reports PC issue → Lab layout marks workstation red → Staff resolves ticket → Workstation turns operational again.

Use **Profile → Reset Demo Data** (or Settings → Reset All Demo Data) at any time to restore the initial fictional dataset.

---

## Project Structure & ASP.NET Core Migration Path

```
src/
  assets/          # Campus, laboratory, and collaboration imagery
  components/      # Reusable UI primitives & shared badges/brand mark
  features/        # Role-organized feature modules (student, staff, hod, shared)
  hooks/           # Reusable React hooks
  layouts/         # Authenticated collapsible sidebar + responsive topbar layout
  mocks/           # Deterministic fictional seed dataset (seedData.ts)
  pages/           # Login, Unauthorized, and 404 screens
  routes/          # Role guards, route definitions, and grouped sidebar navigation
  services/        # Simulated async API contract layer, LocalStorage, CSV export
  store/           # Zustand state store with interconnected domain actions
  styles/          # Tailwind CSS v4 @theme design tokens & base typography
  types/           # Strict TypeScript domain interfaces
  utils/           # Attendance math engine, formatting, and class helpers
```

When transitioning to **ASP.NET Core Web API**, replace the simulated calls in `src/services/mockApi.ts` with authenticated HTTP requests matching the documented `/api/v1/*` endpoints, leaving UI components and domain views intact.

---

## Explicit Scope Exclusions & Limitations

- Fictional student, faculty, and institutional records only.
- **Not included in this pilot:** admissions, fee management, scholarships, university examination results, library management, official certificate issuance, real video conferencing, real cloud file uploads, or live AI API integrations.
- Local file selections validate file size and store metadata locally to simulate uploads.
