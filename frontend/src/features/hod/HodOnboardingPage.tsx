import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useErpStore } from '@/store/useErpStore';
import { usePhase2Store } from '@/store/usePhase2Store';
import { useToastStore } from '@/store/useToastStore';
import { endpoints, type BackendCohortDto } from '@/services/endpoints';
import { hydrateFromLiveApi } from '@/services/liveSync';
import {
  downloadCsvFile,
  downloadErrorCsv,
  parseAndValidateStudentCsv,
} from '@/services/csvHelpers';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  GlassModal,
  KpiTile,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import type { CsvDryRunRow, PermissionFlag } from '@/types/erp';

type TabKey = 'faculty' | 'import' | 'roster' | 'structure' | 'rollover';

const FLAG_OPTIONS: { flag: PermissionFlag; label: string }[] = [
  { flag: 'is_class_coordinator', label: 'Class Coordinator' },
  { flag: 'is_lab_incharge', label: 'Lab Incharge' },
  { flag: 'is_project_coord', label: 'Project Coordinator' },
  { flag: 'is_event_coord', label: 'Event / DL Coordinator' },
];

export function HodOnboardingPage() {
  const user = useAuthStore((s) => s.user);
  const { db, commitStudentImport, previewSemesterRollover, executeSemesterRollover } = useErpStore();
  const holidays = usePhase2Store((s) => s.holidays);
  const pushToast = useToastStore((s) => s.pushToast);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<TabKey>('faculty');
  const [cohorts, setCohorts] = useState<BackendCohortDto[]>([]);
  const [busy, setBusy] = useState(false);

  // Add Teacher Form
  const [facForm, setFacForm] = useState({
    employeeId: '',
    fullName: '',
    email: '',
    designation: 'Assistant Professor',
    qualification: 'MCA / M.Sc. (CS)',
    specialization: 'Computer Science & Applications',
    officeRoom: 'CS-101',
    joiningDate: '2024-07-01',
    maxWeeklyLoad: 16,
    phone: '',
    permissionFlags: [] as PermissionFlag[],
  });

  // Add Single Student Form
  const [stuForm, setStuForm] = useState({
    collegePrn: '',
    universityPrn: '',
    rollNo: '',
    fullName: '',
    email: '',
    cohortId: '',
    batch: 'P1',
    dob: '2005-06-15',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    admissionYear: '2026',
    phone: '',
    city: 'Chhatrapati Sambhajinagar',
    guardianName: '',
    parentPhone: '',
    fundingType: 'Self',
  });

  // Add Subject Form
  const [subForm, setSubForm] = useState({
    code: '',
    name: '',
    shortName: '',
    programmeCode: 'BCA' as 'BCA' | 'BCS',
    year: 'TY' as 'FY' | 'SY' | 'TY',
    semester: 5,
    credits: 4,
    subjectType: 'Theory' as 'Theory' | 'Practical' | 'Both',
    nepCategory: 'Major',
    theoryHrsPerWeek: 4,
    practicalHrsPerWeek: 0,
  });

  // Add Holiday Form
  const [holForm, setHolForm] = useState({
    holidayDate: '2026-12-25',
    label: '',
    eventType: 'Holiday' as 'Holiday' | 'Exam' | 'Event',
    blocksLectures: true,
  });

  // CSV & Roster & Rollover state
  const [dryRunRows, setDryRunRows] = useState<CsvDryRunRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [parsing, setParsing] = useState(false);
  const [searchRoster, setSearchRoster] = useState('');
  const [progFilter, setProgFilter] = useState<'ALL' | 'BCA' | 'BCS'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [rosterPageSize, setRosterPageSize] = useState<number>(10);
  const [issuedCreds, setIssuedCreds] = useState<{ prn: string; name: string; tempPassword: string }[]>([]);
  const [credsOpen, setCredsOpen] = useState(false);
  const [newLabel, setNewLabel] = useState('2026-27');
  const [newTerm, setNewTerm] = useState<'Odd' | 'Even'>('Even');
  const [confirmOpen, setConfirmOpen] = useState(false);

  // HOD-only student password reset modal (physical visit policy)
  const [resetTarget, setResetTarget] = useState<{ id: string; name: string; prn: string } | null>(null);
  const [resetPw, setResetPw] = useState('');
  const [resetReason, setResetReason] = useState('In-person College ID verified at HOD office');

  const loadCohorts = async () => {
    if (!endpoints.isApiMode()) return;
    try {
      const res = await endpoints.structure.getCohorts();
      setCohorts(res.data);
      if (res.data.length > 0 && !stuForm.cohortId) {
        setStuForm((p) => ({ ...p, cohortId: res.data[0].id }));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void hydrateFromLiveApi();
    void loadCohorts();
  }, []);

  const activeSession = db.sessions.find((s) => s.isActive) || db.sessions[0];
  const validRows = useMemo(() => dryRunRows.filter((r) => r.isValid), [dryRunRows]);
  const invalidRows = useMemo(() => dryRunRows.filter((r) => !r.isValid), [dryRunRows]);
  const rolloverPreview = useMemo(() => previewSemesterRollover(), [db.students, previewSemesterRollover]);

  const filteredStudents = useMemo(() => {
    const q = searchRoster.trim().toLowerCase();
    return db.students.filter((s) => {
      if (progFilter !== 'ALL' && s.programme !== progFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.prn.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    });
  }, [db.students, progFilter, statusFilter, searchRoster]);

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!facForm.employeeId.trim() || !facForm.fullName.trim() || !facForm.email.trim()) {
      pushToast({ title: 'Employee ID, Full Name & Email are required', variant: 'warning' });
      return;
    }
    setBusy(true);
    try {
      const res = await endpoints.faculty.create({
        ...facForm,
        employeeId: facForm.employeeId.trim(),
        fullName: facForm.fullName.trim(),
        email: facForm.email.trim().toLowerCase(),
      });
      await hydrateFromLiveApi();
      if (res.data?.temporaryPassword) {
        setIssuedCreds([
          {
            prn: res.data.profile?.employeeId || facForm.employeeId.trim(),
            name: res.data.profile?.fullName || facForm.fullName.trim(),
            tempPassword: res.data.temporaryPassword,
          },
        ]);
        setCredsOpen(true);
      }
      pushToast({ title: 'Teacher Added', description: `${facForm.fullName} is now active.`, variant: 'success' });
      setFacForm((p) => ({ ...p, employeeId: '', fullName: '', email: '', phone: '', permissionFlags: [] }));
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Failed to add teacher.';
      pushToast({ title: 'Could not add teacher', description: msg, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivateTeacher = async (id: string, name: string) => {
    setBusy(true);
    try {
      await endpoints.faculty.deactivate(id);
      await hydrateFromLiveApi();
      pushToast({ title: 'Teacher Deactivated', description: `${name} marked Relieved.`, variant: 'info' });
    } catch {
      pushToast({ title: 'Deactivate failed', variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddSingleStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stuForm.collegePrn.trim() || !stuForm.fullName.trim() || !stuForm.email.trim() || !stuForm.cohortId) {
      pushToast({ title: 'PRN, Full Name, Email & Cohort are required', variant: 'warning' });
      return;
    }
    if (!activeSession) {
      pushToast({ title: 'No active academic session found', variant: 'warning' });
      return;
    }
    setBusy(true);
    try {
      const res = await endpoints.students.create({
        ...stuForm,
        collegePrn: stuForm.collegePrn.trim().toUpperCase(),
        email: stuForm.email.trim().toLowerCase(),
        sessionId: activeSession.id,
        enrolledOn: new Date().toISOString().slice(0, 10),
        address: 'Chhatrapati Sambhajinagar',
        guardianRelation: 'Parent',
      });
      await hydrateFromLiveApi();
      if (res.data?.temporaryPassword) {
        setIssuedCreds([
          {
            prn: res.data.profile?.collegePrn || stuForm.collegePrn.trim().toUpperCase(),
            name: res.data.profile?.fullName || stuForm.fullName.trim(),
            tempPassword: res.data.temporaryPassword,
          },
        ]);
        setCredsOpen(true);
      }
      pushToast({ title: 'Student Enrolled', description: `${stuForm.fullName} (${stuForm.collegePrn}) added.`, variant: 'success' });
      setStuForm((p) => ({ ...p, collegePrn: '', universityPrn: '', rollNo: '', fullName: '', email: '', phone: '' }));
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Failed to create student.';
      pushToast({ title: 'Could not add student', description: msg, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleResetStudentPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPw.length < 8) {
      pushToast({ title: 'Password must be at least 8 characters', variant: 'warning' });
      return;
    }
    setBusy(true);
    try {
      await endpoints.students.resetPassword(resetTarget.id, {
        newPassword: resetPw,
        reason: resetReason.trim() || 'In-person College ID verified at HOD office',
      });
      pushToast({
        title: 'Student Password Updated',
        description: `Password reset for ${resetTarget.name} (${resetTarget.prn}). Logged immutably to audit trail.`,
        variant: 'success',
      });
      setResetTarget(null);
      setResetPw('');
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Could not reset password.';
      pushToast({ title: 'Reset Failed', description: msg, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteStudent = async (id: string, name: string) => {
    setBusy(true);
    try {
      await endpoints.students.remove(id);
      await hydrateFromLiveApi();
      pushToast({ title: 'Student Removed', description: `${name} deactivated from department records.`, variant: 'info' });
    } catch {
      pushToast({ title: 'Could not remove student', variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSubject = async (id: string, code: string) => {
    setBusy(true);
    try {
      await endpoints.structure.deleteSubject(id);
      await hydrateFromLiveApi();
      pushToast({ title: 'Subject Deleted', description: `${code} removed.`, variant: 'info' });
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Subject may have active allocations.';
      pushToast({ title: 'Could not delete subject', description: msg, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subForm.code.trim() || !subForm.name.trim()) {
      pushToast({ title: 'Subject Code & Name are required', variant: 'warning' });
      return;
    }
    setBusy(true);
    try {
      await endpoints.structure.createSubject({
        ...subForm,
        code: subForm.code.trim().toUpperCase(),
        shortName: subForm.shortName.trim() || subForm.code.trim().toUpperCase(),
      });
      await hydrateFromLiveApi();
      pushToast({ title: 'Subject Created', description: `${subForm.code} added to department curriculum.`, variant: 'success' });
      setSubForm((p) => ({ ...p, code: '', name: '', shortName: '' }));
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Failed to add subject.';
      pushToast({ title: 'Subject error', description: msg, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleEnsureAllCohorts = async () => {
    setBusy(true);
    try {
      const targetMatrix: Array<{ programmeCode: 'BCA' | 'BCS'; year: 'FY' | 'SY' | 'TY'; semester: number }> = [
        { programmeCode: 'BCA', year: 'FY', semester: 1 },
        { programmeCode: 'BCA', year: 'FY', semester: 2 },
        { programmeCode: 'BCA', year: 'SY', semester: 3 },
        { programmeCode: 'BCA', year: 'SY', semester: 4 },
        { programmeCode: 'BCA', year: 'TY', semester: 5 },
        { programmeCode: 'BCA', year: 'TY', semester: 6 },
        { programmeCode: 'BCS', year: 'FY', semester: 1 },
        { programmeCode: 'BCS', year: 'FY', semester: 2 },
        { programmeCode: 'BCS', year: 'SY', semester: 3 },
        { programmeCode: 'BCS', year: 'SY', semester: 4 },
        { programmeCode: 'BCS', year: 'TY', semester: 5 },
        { programmeCode: 'BCS', year: 'TY', semester: 6 },
      ];
      let added = 0;
      for (const item of targetMatrix) {
        const exists = cohorts.some(
          (c) => c.programmeCode === item.programmeCode && c.semester === item.semester,
        );
        if (!exists) {
          await endpoints.structure.createCohort({
            ...item,
            division: 'A',
            batches: ['P1', 'P2', 'P3'],
            intakeCap: 60,
          });
          added++;
        }
      }
      await loadCohorts();
      pushToast({
        title: added > 0 ? `Added ${added} Missing Cohort(s)` : 'All 12 Cohorts (BCA & BCS Sem 1–6) Already Exist',
        variant: 'success',
      });
    } catch {
      pushToast({ title: 'Could not sync all cohorts', variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holForm.label.trim()) return;
    setBusy(true);
    try {
      await endpoints.holidays.create(holForm);
      await hydrateFromLiveApi();
      pushToast({ title: 'Holiday Added', description: holForm.label, variant: 'success' });
      setHolForm((p) => ({ ...p, label: '' }));
    } catch {
      pushToast({ title: 'Could not add holiday', variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (file: File) => {
    setParsing(true);
    setFileName(file.name);
    try {
      const text = await file.text();
      const parsed = await parseAndValidateStudentCsv(text, db.students);
      setDryRunRows(parsed);
      const validCount = parsed.filter((r) => r.isValid).length;
      pushToast({
        title: 'Dry-Run Validation Complete',
        description: `${validCount} valid row(s), ${parsed.length - validCount} invalid row(s).`,
        variant: validCount > 0 ? 'success' : 'warning',
      });
    } finally {
      setParsing(false);
    }
  };

  const handleCommitImport = async () => {
    if (!user || validRows.length === 0) return;
    if (endpoints.isApiMode() && activeSession) {
      setBusy(true);
      try {
        const defaultCohortId = cohorts[0]?.id || '';
        const payload = validRows.map((r) => ({
          collegePrn: r.normalized!.prn,
          rollNo: r.normalized!.rollNo,
          fullName: r.normalized!.name,
          email: r.normalized!.email,
          cohortId:
            cohorts.find(
              (c) =>
                c.programmeCode === r.normalized!.programme &&
                c.year === r.normalized!.year &&
                c.division === r.normalized!.division,
            )?.id || defaultCohortId,
          batch: r.normalized!.batch,
          admissionYear: r.normalized!.admissionYear,
          phone: r.normalized!.phone,
          dob: '2005-06-15',
          gender: 'Male',
        }));
        await endpoints.students.importCsv(payload, { sessionId: activeSession.id, dryRun: false });
        await hydrateFromLiveApi();
        setDryRunRows([]);
        setFileName('');
        pushToast({ title: `Imported ${payload.length} Students`, variant: 'success' });
        return;
      } catch (err) {
        const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'CSV import failed.';
        pushToast({ title: 'API CSV Import Failed', description: msg, variant: 'error' });
        return;
      } finally {
        setBusy(false);
      }
    }

    const res = commitStudentImport(dryRunRows, { id: user.id, name: user.name, role: user.role });
    setIssuedCreds(res.tempCredentials);
    setCredsOpen(true);
    setDryRunRows([]);
    setFileName('');
    pushToast({ title: `Imported ${res.imported} Student(s)`, variant: 'success' });
  };

  const handleExecuteRollover = async () => {
    if (!user) return;
    if (endpoints.isApiMode()) {
      setBusy(true);
      try {
        const yearStart = new Date().getFullYear();
        await endpoints.students.rollover({
          newSessionLabel: newLabel,
          newTerm,
          startDate: `${yearStart}-07-01`,
          endDate: `${yearStart}-12-31`,
          dryRun: false,
        });
        await hydrateFromLiveApi('hod');
        setConfirmOpen(false);
        pushToast({
          title: `Rollover to ${newLabel} (${newTerm}) Complete`,
          description: 'Cohorts promoted & new session activated.',
          variant: 'success',
        });
      } catch (err) {
        const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Rollover failed.';
        pushToast({ title: 'Rollover Failed', description: msg, variant: 'error' });
      } finally {
        setBusy(false);
      }
      return;
    }
    const res = executeSemesterRollover(newLabel, newTerm, { id: user.id, name: user.name, role: user.role });
    setConfirmOpen(false);
    pushToast({
      title: `Rollover to ${newLabel} (${newTerm}) Complete`,
      description: `${res.promoted} promoted, ${res.graduated} graduated, ${res.held} held.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionHeader
          eyebrow="Department Onboarding & Master Setup"
          title="Teachers, Students & Structure"
          subtitle="Manage real MACA faculty, enroll students (1-by-1 or CSV), and configure subjects, cohorts & holidays."
        />
        <GlassButton variant="ghost" size="sm" onClick={() => { void hydrateFromLiveApi(); void loadCohorts(); }}>
          <RefreshCw className="w-3.5 h-3.5" /> Sync Live DB
        </GlassButton>
      </div>

      {/* Live DB KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiTile label="Active Teachers" value={db.faculty.length} icon={<Users className="w-4 h-4" />} variant="gold" />
        <KpiTile label="Enrolled Students" value={db.students.length} icon={<GraduationCap className="w-4 h-4" />} />
        <KpiTile label="Subjects" value={db.subjects.length} icon={<BookOpen className="w-4 h-4" />} />
        <KpiTile label="Active Session" value={activeSession ? `${activeSession.label} ${activeSession.term}` : '—'} icon={<Calendar className="w-4 h-4" />} />
      </div>

      {/* 5 Clear Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['faculty', '1. Teachers / Faculty'],
            ['import', '2. Add Student & CSV'],
            ['roster', '3. Student Roster'],
            ['structure', '4. Subjects, Cohorts & Holidays'],
            ['rollover', '5. Semester Rollover'],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              tab === k
                ? 'btn-burgundy text-[#F7EFE6] border border-[#C7A56A]/50'
                : 'glass-subtle text-ivory-muted hover:text-ivory'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* TAB 1: TEACHERS / FACULTY */}
      {tab === 'faculty' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <GlassCard className="lg:col-span-5 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-ivory flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-gold" /> Add Department Teacher
              </h3>
              <p className="text-[11px] text-ivory-muted mt-1">
                Department staff: Khan Ansar, Amer Syed, Naseema Kausar, Khan Irfan Illahi, Tahera Afroz, Ariba Fatema.
              </p>
            </div>
            <form onSubmit={handleAddTeacher} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-gold-soft mb-1">Employee ID *</label>
                  <input
                    value={facForm.employeeId}
                    onChange={(e) => setFacForm((p) => ({ ...p, employeeId: e.target.value }))}
                    placeholder="FAC-01"
                    className="w-full px-3 py-2 rounded-xl text-xs glass-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gold-soft mb-1">Max Weekly Hrs</label>
                  <input
                    type="number"
                    min={4}
                    max={24}
                    value={facForm.maxWeeklyLoad}
                    onChange={(e) => setFacForm((p) => ({ ...p, maxWeeklyLoad: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl text-xs glass-input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-gold-soft mb-1">Full Name *</label>
                <input
                  value={facForm.fullName}
                  onChange={(e) => setFacForm((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="e.g. Khan Ansar"
                  className="w-full px-3 py-2 rounded-xl text-xs glass-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-gold-soft mb-1">Email *</label>
                  <input
                    type="email"
                    value={facForm.email}
                    onChange={(e) => setFacForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="name@maca.ac.in"
                    className="w-full px-3 py-2 rounded-xl text-xs glass-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gold-soft mb-1">Phone</label>
                  <input
                    value={facForm.phone}
                    onChange={(e) => setFacForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="98XXXXXXXX"
                    className="w-full px-3 py-2 rounded-xl text-xs glass-input"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-gold-soft mb-1">Designation</label>
                  <input
                    value={facForm.designation}
                    onChange={(e) => setFacForm((p) => ({ ...p, designation: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl text-xs glass-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gold-soft mb-1">Qualification</label>
                  <input
                    value={facForm.qualification}
                    onChange={(e) => setFacForm((p) => ({ ...p, qualification: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl text-xs glass-input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-gold-soft mb-1.5">Department Roles</label>
                <div className="flex flex-wrap gap-2">
                  {FLAG_OPTIONS.map((opt) => {
                    const checked = facForm.permissionFlags.includes(opt.flag);
                    return (
                      <label key={opt.flag} className="inline-flex items-center gap-1.5 text-[11px] text-ivory-soft cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setFacForm((p) => ({
                              ...p,
                              permissionFlags: checked
                                ? p.permissionFlags.filter((f) => f !== opt.flag)
                                : [...p.permissionFlags, opt.flag],
                            }))
                          }
                          className="accent-[#C7A56A]"
                        />
                        {opt.label}
                      </label>
                    );
                  })}
                </div>
              </div>
              <GlassButton type="submit" variant="gold" disabled={busy} className="w-full">
                <Plus className="w-4 h-4" /> {busy ? 'Saving…' : 'Save Teacher to Database'}
              </GlassButton>
            </form>
          </GlassCard>

          <GlassCard className="lg:col-span-7 p-5 space-y-3">
            <h3 className="text-sm font-bold text-ivory">Live Department Faculty ({db.faculty.length})</h3>
            {db.faculty.length === 0 ? (
              <EmptyState
                icon={<Users className="w-8 h-8" />}
                title="No Active Teachers Yet"
                description="Use the form on the left to add your real department teachers one by one."
              />
            ) : (
              <div className="space-y-2.5">
                {db.faculty.map((f) => (
                  <div key={f.id} className="rounded-xl p-3.5 glass-subtle flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono text-gold-soft">{f.employeeId}</span>
                        <span className="text-sm font-bold text-ivory">{f.name}</span>
                        <StatusPill tone="green">{f.status}</StatusPill>
                      </div>
                      <div className="text-xs text-ivory-muted mt-0.5">
                        {f.designation} · {f.email} · Max {f.maxWeeklyLoad} hrs/wk
                      </div>
                    </div>
                    <GlassButton
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleDeactivateTeacher(f.id, f.name)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-400" /> Deactivate
                    </GlassButton>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {/* TAB 2: ADD SINGLE STUDENT & BULK CSV */}
      {tab === 'import' && (
        <div className="space-y-6">
          <GlassCard className="p-5 space-y-4">
            <h3 className="text-sm font-bold text-ivory flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-gold" /> Add Single Student (1-by-1)
            </h3>
            <form onSubmit={handleAddSingleStudent} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                value={stuForm.collegePrn}
                onChange={(e) => setStuForm((p) => ({ ...p, collegePrn: e.target.value }))}
                placeholder="College PRN *"
                className="px-3 py-2 rounded-xl text-xs glass-input"
              />
              <input
                value={stuForm.rollNo}
                onChange={(e) => setStuForm((p) => ({ ...p, rollNo: e.target.value }))}
                placeholder="Roll No *"
                className="px-3 py-2 rounded-xl text-xs glass-input"
              />
              <input
                value={stuForm.fullName}
                onChange={(e) => setStuForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="Full Name *"
                className="px-3 py-2 rounded-xl text-xs glass-input"
              />
              <input
                type="email"
                value={stuForm.email}
                onChange={(e) => setStuForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="Student Email *"
                className="px-3 py-2 rounded-xl text-xs glass-input"
              />
              <select
                value={stuForm.cohortId}
                onChange={(e) => setStuForm((p) => ({ ...p, cohortId: e.target.value }))}
                className="px-3 py-2 rounded-xl text-xs glass-input"
              >
                <option value="">Select Cohort *</option>
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.programmeCode} {c.year} (Sem {c.semester})
                  </option>
                ))}
              </select>
              <select
                value={stuForm.batch}
                onChange={(e) => setStuForm((p) => ({ ...p, batch: e.target.value }))}
                className="px-3 py-2 rounded-xl text-xs glass-input"
              >
                <option value="P1">Batch P1</option>
                <option value="P2">Batch P2</option>
                <option value="P3">Batch P3</option>
              </select>
              <input
                value={stuForm.phone}
                onChange={(e) => setStuForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="Phone"
                className="px-3 py-2 rounded-xl text-xs glass-input"
              />
              <GlassButton type="submit" variant="gold" disabled={busy}>
                <Plus className="w-4 h-4" /> Add Student
              </GlassButton>
            </form>
          </GlassCard>

          <GlassCard className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-ivory flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-gold" /> Bulk Student CSV Import
                </h3>
                <p className="text-xs text-ivory-muted">Upload a CSV file for dry-run validation and live student import.</p>
              </div>
              <GlassButton
                variant="ghost"
                size="sm"
                onClick={() =>
                  downloadCsvFile(
                    'maca_student_template.csv',
                    ['prn', 'rollNo', 'name', 'email', 'phone', 'programme', 'year', 'semester', 'division', 'batch', 'admissionYear', 'status'],
                    [],
                  )
                }
              >
                <Download className="w-3.5 h-3.5" /> Download CSV Template
              </GlassButton>
            </div>

            <div className="border border-dashed border-gold/40 rounded-2xl p-6 text-center space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFileChange(f);
                }}
              />
              <Upload className="w-7 h-7 text-gold mx-auto" />
              <div className="text-xs text-ivory-soft">
                {fileName ? `Selected: ${fileName}` : 'Choose a .csv student list to validate'}
              </div>
              <div className="flex justify-center gap-2">
                <GlassButton variant="primary" size="sm" onClick={() => fileInputRef.current?.click()} disabled={parsing}>
                  {parsing ? 'Validating…' : 'Select CSV File'}
                </GlassButton>
                {validRows.length > 0 && (
                  <GlassButton variant="gold" size="sm" onClick={() => void handleCommitImport()} disabled={busy}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Commit {validRows.length} Valid Row(s)
                  </GlassButton>
                )}
                {invalidRows.length > 0 && (
                  <GlassButton variant="danger" size="sm" onClick={() => downloadErrorCsv(invalidRows)}>
                    <AlertTriangle className="w-3.5 h-3.5" /> Download {invalidRows.length} Errors
                  </GlassButton>
                )}
              </div>
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB 3: STUDENT ROSTER */}
      {tab === 'roster' && (
        <GlassCard className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-gold-soft absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchRoster}
                onChange={(e) => setSearchRoster(e.target.value)}
                placeholder="Search PRN, Roll, Name, Email…"
                className="w-full pl-9 pr-3 py-2 rounded-xl text-xs glass-input"
              />
            </div>
            <div className="flex gap-2">
              {(['ALL', 'BCA', 'BCS'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProgFilter(p)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    progFilter === p ? 'btn-burgundy text-[#F7EFE6]' : 'glass-subtle text-ivory-muted'
                  }`}
                >
                  {p}
                </button>
              ))}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl text-xs glass-input"
              >
                <option value="ALL">All Status</option>
                <option value="Active">Active</option>
                <option value="Detained">Detained</option>
              </select>
              <select
                value={rosterPageSize}
                onChange={(e) => setRosterPageSize(Number(e.target.value))}
                className="px-3 py-1.5 rounded-xl text-xs glass-input font-semibold"
                aria-label="Rows to show"
              >
                <option value={5}>Show 5</option>
                <option value={10}>Show 10</option>
                <option value={25}>Show 25</option>
                <option value={999}>Show All</option>
              </select>
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <EmptyState
              icon={<GraduationCap className="w-8 h-8" />}
              title="No Students Found"
              description="Add students from Tab 2 (Single Student or CSV Import)."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gold/20 text-gold-soft">
                    <th className="py-2 pr-3">PRN</th>
                    <th className="py-2 pr-3">Roll</th>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Cohort</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.slice(0, rosterPageSize).map((s) => (
                    <tr key={s.id} className="border-b border-white/5">
                      <td className="py-2.5 pr-3 font-mono text-gold-soft">{s.prn}</td>
                      <td className="py-2.5 pr-3">{s.rollNo}</td>
                      <td className="py-2.5 pr-3 font-semibold text-ivory">{s.name}</td>
                      <td className="py-2.5 pr-3">{s.programme} {s.year} ({s.batch})</td>
                      <td className="py-2.5 pr-3 text-ivory-muted">{s.email}</td>
                      <td className="py-2.5 pr-3"><StatusPill tone="green">{s.status}</StatusPill></td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => { setResetTarget({ id: s.id, name: s.name, prn: s.prn }); setResetPw(''); }}
                          className="p-1.5 rounded-lg hover:bg-gold/15 text-gold-soft cursor-pointer mr-1"
                          title="Reset student password (in-person HOD office verification)"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteStudent(s.id, s.name)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-400 cursor-pointer"
                          title="Delete student"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      )}

      {/* TAB 4: STRUCTURE & HOLIDAYS */}
      {tab === 'structure' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <GlassCard className="p-5 space-y-4">
            <h3 className="text-sm font-bold text-ivory">Add Subject (/api/v1/structure/subjects)</h3>
            <form onSubmit={handleAddSubject} className="grid grid-cols-2 gap-2.5">
              <input
                value={subForm.code}
                onChange={(e) => setSubForm((p) => ({ ...p, code: e.target.value }))}
                placeholder="Code (e.g. BCA-504) *"
                className="px-3 py-2 rounded-xl text-xs glass-input"
              />
              <input
                value={subForm.shortName}
                onChange={(e) => setSubForm((p) => ({ ...p, shortName: e.target.value }))}
                placeholder="Short Name"
                className="px-3 py-2 rounded-xl text-xs glass-input"
              />
              <input
                value={subForm.name}
                onChange={(e) => setSubForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Full Subject Name *"
                className="col-span-2 px-3 py-2 rounded-xl text-xs glass-input"
              />
              <select
                value={subForm.programmeCode}
                onChange={(e) => setSubForm((p) => ({ ...p, programmeCode: e.target.value as 'BCA' | 'BCS' }))}
                className="px-3 py-2 rounded-xl text-xs glass-input"
              >
                <option value="BCA">BCA</option>
                <option value="BCS">BCS</option>
              </select>
              <select
                value={subForm.year}
                onChange={(e) => setSubForm((p) => ({ ...p, year: e.target.value as 'FY' | 'SY' | 'TY' }))}
                className="px-3 py-2 rounded-xl text-xs glass-input"
              >
                <option value="FY">FY</option>
                <option value="SY">SY</option>
                <option value="TY">TY</option>
              </select>
              <input
                type="number"
                min={1}
                max={6}
                value={subForm.semester}
                onChange={(e) => setSubForm((p) => ({ ...p, semester: Number(e.target.value) }))}
                placeholder="Semester"
                className="px-3 py-2 rounded-xl text-xs glass-input"
              />
              <select
                value={subForm.subjectType}
                onChange={(e) => setSubForm((p) => ({ ...p, subjectType: e.target.value as 'Theory' | 'Practical' | 'Both' }))}
                className="px-3 py-2 rounded-xl text-xs glass-input"
              >
                <option value="Theory">Theory</option>
                <option value="Practical">Practical</option>
                <option value="Both">Both</option>
              </select>
              <GlassButton type="submit" variant="gold" disabled={busy} className="col-span-2">
                <Plus className="w-4 h-4" /> Add Subject
              </GlassButton>
            </form>

            <div className="pt-2 space-y-1.5 max-h-56 overflow-y-auto">
              {db.subjects.map((s) => (
                <div key={s.id} className="px-3 py-2 rounded-lg glass-subtle flex items-center justify-between gap-2 text-xs">
                  <span className="truncate"><strong className="text-gold-soft font-mono">{s.code}</strong> · {s.name}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusPill tone="neutral">{s.programme} Sem {s.semester}</StatusPill>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDeleteSubject(s.id, s.code)}
                      className="p-1 rounded-lg hover:bg-rose-500/15 text-rose-400 cursor-pointer"
                      title="Delete subject"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-ivory">BCA &amp; BCS Sem 1–6 &amp; Holidays</h3>
              <GlassButton variant="gold" size="sm" disabled={busy} onClick={() => void handleEnsureAllCohorts()}>
                <Plus className="w-3.5 h-3.5" /> Ensure Sem 1–6
              </GlassButton>
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {cohorts.map((c) => (
                <div key={c.id} className="px-3 py-2 rounded-lg glass-subtle flex items-center justify-between text-xs">
                  <span><strong>{c.programmeCode} {c.year}</strong> · Sem {c.semester} ({c.batches.join(', ')})</span>
                  <StatusPill tone={c.isActive ? 'green' : 'neutral'}>{c.isActive ? 'Active' : 'Inactive'}</StatusPill>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddHoliday} className="pt-2 border-t border-gold/20 grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={holForm.holidayDate}
                onChange={(e) => setHolForm((p) => ({ ...p, holidayDate: e.target.value }))}
                className="px-3 py-2 rounded-xl text-xs glass-input"
              />
              <input
                value={holForm.label}
                onChange={(e) => setHolForm((p) => ({ ...p, label: e.target.value }))}
                placeholder="Holiday / Event Name"
                className="px-3 py-2 rounded-xl text-xs glass-input"
              />
              <GlassButton type="submit" variant="primary" disabled={busy} className="col-span-2">
                <Plus className="w-4 h-4" /> Add Holiday
              </GlassButton>
            </form>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {holidays.map((h) => (
                <div key={`${h.date}-${h.label}`} className="px-3 py-2 rounded-lg glass-subtle flex items-center justify-between text-xs">
                  <span><strong className="text-gold-soft">{h.date}</strong> · {h.label}</span>
                  <StatusPill tone="gold">{h.type}</StatusPill>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB 5: SEMESTER ROLLOVER */}
      {tab === 'rollover' && (
        <GlassCard className="p-5 space-y-4">
          <h3 className="text-sm font-bold text-ivory">Semester Rollover Wizard</h3>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="New Session (e.g. 2026-27)"
              className="px-3 py-2 rounded-xl text-xs glass-input"
            />
            <select
              value={newTerm}
              onChange={(e) => setNewTerm(e.target.value as 'Odd' | 'Even')}
              className="px-3 py-2 rounded-xl text-xs glass-input"
            >
              <option value="Odd">Odd</option>
              <option value="Even">Even</option>
            </select>
            <GlassButton variant="gold" onClick={() => setConfirmOpen(true)} disabled={rolloverPreview.length === 0}>
              <ArrowRight className="w-4 h-4" /> Preview &amp; Rollover
            </GlassButton>
          </div>
          {rolloverPreview.length === 0 ? (
            <p className="text-xs text-ivory-muted">No enrolled students available for rollover preview yet.</p>
          ) : (
            <div className="space-y-2">
              {rolloverPreview.map((row) => (
                <div key={`${row.fromLabel}-${row.action}`} className="px-3 py-2 rounded-xl glass-subtle flex items-center justify-between text-xs">
                  <span>{row.fromLabel} → {row.toLabel}</span>
                  <StatusPill tone="gold">{row.count} · {row.action}</StatusPill>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* Modals */}
      <GlassModal open={credsOpen} onClose={() => setCredsOpen(false)} title="Issued Temporary Credentials">
        <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
          {issuedCreds.map((c) => (
            <div key={c.prn} className="p-2.5 rounded-xl glass-subtle flex items-center justify-between">
              <span><strong>{c.name}</strong> ({c.prn})</span>
              <span className="font-mono text-gold-soft inline-flex items-center gap-1">
                <KeyRound className="w-3 h-3" /> {c.tempPassword}
              </span>
            </div>
          ))}
        </div>
      </GlassModal>

      <GlassModal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Reset Password — ${resetTarget?.name ?? ''}`}
        subtitle={`PRN: ${resetTarget?.prn ?? ''} · Only after verifying student physically at the HOD office.`}
      >
        <form onSubmit={handleResetStudentPassword} className="space-y-3 text-xs">
          <div>
            <label className="block text-gold-soft mb-1">New Password (min 8 chars) *</label>
            <input
              type="text"
              value={resetPw}
              onChange={(e) => setResetPw(e.target.value)}
              placeholder="Enter new temporary/updated password"
              className="w-full h-10 px-3 rounded-xl glass-input font-mono"
            />
          </div>
          <div>
            <label className="block text-gold-soft mb-1">Audit Reason</label>
            <input
              type="text"
              value={resetReason}
              onChange={(e) => setResetReason(e.target.value)}
              className="w-full h-10 px-3 rounded-xl glass-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="ghost" size="sm" onClick={() => setResetTarget(null)}>Cancel</GlassButton>
            <GlassButton type="submit" variant="gold" size="sm" loading={busy}>Update Password</GlassButton>
          </div>
        </form>
      </GlassModal>

      <GlassModal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Confirm Semester Rollover">
        <div className="space-y-4 text-xs">
          <p className="text-ivory-muted">Promote active cohorts to <strong>{newLabel} ({newTerm})</strong>?</p>
          <div className="flex justify-end gap-2">
            <GlassButton variant="ghost" onClick={() => setConfirmOpen(false)}>
              <XCircle className="w-3.5 h-3.5" /> Cancel
            </GlassButton>
            <GlassButton variant="gold" onClick={handleExecuteRollover}>
              <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Rollover
            </GlassButton>
          </div>
        </div>
      </GlassModal>
    </div>
  );
}
