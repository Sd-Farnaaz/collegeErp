import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  RefreshCw,
  Search,
  Upload,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useErpStore } from '@/store/useErpStore';
import { useToastStore } from '@/store/useToastStore';
import {
  STUDENT_CSV_TEMPLATE,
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
import type { CsvDryRunRow } from '@/types/erp';

type TabKey = 'import' | 'rollover' | 'roster';

export function HodOnboardingPage() {
  const user = useAuthStore((s) => s.user);
  const { db, commitStudentImport, previewSemesterRollover, executeSemesterRollover } = useErpStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<TabKey>('import');
  const [dryRunRows, setDryRunRows] = useState<CsvDryRunRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [parsing, setParsing] = useState(false);
  const [searchRoster, setSearchRoster] = useState('');
  const [progFilter, setProgFilter] = useState<'ALL' | 'BCA' | 'BCS'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Issued temp credentials modal
  const [issuedCreds, setIssuedCreds] = useState<{ prn: string; name: string; tempPassword: string }[]>([]);
  const [credsOpen, setCredsOpen] = useState(false);

  // Rollover wizard state
  const [newLabel, setNewLabel] = useState('2026-27');
  const [newTerm, setNewTerm] = useState<'Odd' | 'Even'>('Even');
  const [confirmOpen, setConfirmOpen] = useState(false);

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
        description: `${validCount} valid row(s), ${parsed.length - validCount} row(s) flagged with errors.`,
        variant: validCount === parsed.length ? 'success' : 'warning',
      });
    } catch {
      pushToast({
        title: 'CSV Parse Failed',
        description: 'Ensure the file is a valid UTF-8 CSV matching the template headers.',
        variant: 'error',
      });
    } finally {
      setParsing(false);
    }
  };

  const handleLoadSampleCsv = async () => {
    setParsing(true);
    setFileName('sample_bca_bcs_onboarding.csv');
    const parsed = await parseAndValidateStudentCsv(STUDENT_CSV_TEMPLATE, db.students);
    setDryRunRows(parsed);
    setParsing(false);
    pushToast({
      title: 'Sample CSV Loaded (Dry-Run)',
      description: 'Includes 2 valid rows and 1 intentionally invalid row to demonstrate validation.',
      variant: 'info',
    });
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([STUDENT_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'maca_student_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCommitImport = () => {
    if (!user || validRows.length === 0) return;
    const res = commitStudentImport(dryRunRows, { id: user.id, name: user.name, role: user.role });
    setIssuedCreds(res.tempCredentials);
    setCredsOpen(true);
    setDryRunRows([]);
    setFileName('');
    pushToast({
      title: 'Students Imported & Audited',
      description: `Committed ${res.imported} student(s); skipped ${res.skipped} error row(s).`,
      variant: 'success',
    });
  };

  const handleExecuteRollover = () => {
    if (!user) return;
    const res = executeSemesterRollover(newLabel.trim() || '2026-27', newTerm, {
      id: user.id,
      name: user.name,
      role: user.role,
    });
    setConfirmOpen(false);
    pushToast({
      title: 'ACID Semester Rollover Complete',
      description: `${res.promoted} promoted, ${res.graduated} graduated to Alumni, ${res.held} detained/held.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        eyebrow="HD-03 · Student Lifecycle & Rollover"
        title="CSV Onboarding Dry-Run & Semester Rollover"
        subtitle={`Active Session: ${activeSession.label} (${activeSession.term} Term) — Validate student imports before commit & promote cohorts without losing history.`}
        actions={
          <GlassButton
            variant="gold"
            size="sm"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={handleDownloadTemplate}
          >
            Download CSV Template
          </GlassButton>
        }
      />

      {/* Top KPI Strip */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile
          value={db.students.filter((s) => s.status !== 'Alumni').length}
          label="Active Enrolled Students"
          hint={`${db.students.filter((s) => s.programme === 'BCA').length} BCA · ${db.students.filter((s) => s.programme === 'BCS').length} BCS`}
          icon={<Users className="w-4 h-4" />}
        />
        <KpiTile
          value={db.students.filter((s) => s.status === 'Detained').length}
          label="Held / Detained"
          hint="Excluded from auto-promotion"
          icon={<AlertTriangle className="w-4 h-4" />}
          variant="warn"
        />
        <KpiTile
          value={db.enrolments.length}
          label="Archived Enrolment Snapshots"
          hint="Historical records preserved"
          icon={<GraduationCap className="w-4 h-4" />}
          variant="gold"
        />
        <KpiTile
          value={activeSession.label}
          label="Current Active Session"
          hint={`${activeSession.term} Term · ${db.sessions.length} total records`}
          icon={<RefreshCw className="w-4 h-4" />}
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl glass-surface w-fit">
        {[
          { key: 'import' as const, label: 'CSV Dry-Run Import', icon: Upload },
          { key: 'rollover' as const, label: 'Semester Rollover Wizard', icon: RefreshCw },
          { key: 'roster' as const, label: `Master Roster (${db.students.length})`, icon: Users },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 h-9 px-4 rounded-xl text-xs font-semibold transition cursor-pointer ${
              tab === key
                ? 'btn-burgundy'
                : 'theme-text-muted hover:theme-text hover:bg-white/6'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: CSV DRY-RUN IMPORT ==================== */}
      {tab === 'import' && (
        <div className="space-y-4">
          <GlassCard className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-dashed border-gold/40">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-burgundy/60 border border-gold/40 flex items-center justify-center text-gold-bright shrink-0">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-ivory">Upload Student Onboarding CSV</h2>
                <p className="text-xs text-ivory-muted mt-0.5 max-w-xl">
                  Runs strict client-side validation (PRN uniqueness, duplicate email check, 10-digit Indian mobile, BCA/BCS, Year ↔ Semester match, Div A/B, Batch P1–P3) before writing to the database.
                </p>
                {fileName && (
                  <div className="mt-2">
                    <StatusPill tone="gold">Loaded: {fileName}</StatusPill>
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileChange(file);
                  e.target.value = '';
                }}
              />
              <GlassButton
                variant="ghost"
                size="md"
                onClick={handleLoadSampleCsv}
                loading={parsing}
              >
                Load Sample CSV
              </GlassButton>
              <GlassButton
                variant="primary"
                size="md"
                icon={<Upload className="w-4 h-4" />}
                onClick={() => fileInputRef.current?.click()}
                loading={parsing}
              >
                Choose CSV File
              </GlassButton>
            </div>
          </GlassCard>

          {dryRunRows.length === 0 ? (
            <EmptyState
              icon={<FileSpreadsheet className="w-6 h-6" />}
              title="No CSV file staged for dry-run yet"
              description="Upload a real student list CSV or click 'Load Sample CSV' to preview validation, error flagging, and temporary credential generation."
            />
          ) : (
            <GlassCard padding="none" className="overflow-hidden">
              <div className="p-4 border-b border-gold/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-burgundy-deep/35">
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusPill tone="green">
                    <CheckCircle2 className="w-3 h-3" /> {validRows.length} Valid
                  </StatusPill>
                  {invalidRows.length > 0 && (
                    <StatusPill tone="red">
                      <XCircle className="w-3 h-3" /> {invalidRows.length} Flagged Errors
                    </StatusPill>
                  )}
                  <span className="text-xs text-ivory-muted">
                    Total rows scanned: {dryRunRows.length}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {invalidRows.length > 0 && (
                    <GlassButton
                      variant="danger"
                      size="sm"
                      icon={<Download className="w-3.5 h-3.5" />}
                      onClick={() => downloadErrorCsv(dryRunRows)}
                    >
                      Download Error CSV
                    </GlassButton>
                  )}
                  <GlassButton
                    variant="success"
                    size="sm"
                    disabled={validRows.length === 0}
                    icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    onClick={handleCommitImport}
                  >
                    Commit {validRows.length} Valid Row(s)
                  </GlassButton>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/35 text-gold-soft uppercase text-[10.5px] tracking-wider border-b border-gold/20">
                    <tr>
                      <th className="px-4 py-3">Row</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">PRN / Roll</th>
                      <th className="px-4 py-3">Name &amp; Email</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Cohort</th>
                      <th className="px-4 py-3">Validation Issues</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gold/10">
                    {dryRunRows.map((r) => (
                      <tr
                        key={r.rowNumber}
                        className={r.isValid ? 'hover:bg-white/4' : 'bg-status-red/12 hover:bg-status-red/18'}
                      >
                        <td className="px-4 py-3 font-mono text-ivory-muted">#{r.rowNumber}</td>
                        <td className="px-4 py-3">
                          {r.isValid ? (
                            <StatusPill tone="green">Valid</StatusPill>
                          ) : (
                            <StatusPill tone="red">Error</StatusPill>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-mono font-semibold text-ivory">{r.raw.prn || '—'}</div>
                          <div className="text-[11px] text-ivory-muted">Roll: {r.raw.rollNo || '—'}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-ivory">{r.raw.name || '—'}</div>
                          <div className="text-[11px] text-ivory-muted">{r.raw.email || '—'}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-ivory-soft">{r.raw.phone || '—'}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {r.raw.programme} {r.raw.year} · S{r.raw.semester} · {r.raw.division}/{r.raw.batch}
                        </td>
                        <td className="px-4 py-3 max-w-xs">
                          {r.isValid ? (
                            <span className="text-[#9EE8C6] text-[11px]">Ready for onboarding</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {r.errors.map((e, i) => (
                                <span
                                  key={i}
                                  className="inline-block rounded px-1.5 py-0.5 text-[10px] bg-status-red/30 border border-status-red/50 text-[#FFD9D9]"
                                >
                                  <strong>{e.field}:</strong> {e.message}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}
        </div>
      )}

      {/* ==================== TAB 2: SEMESTER ROLLOVER WIZARD ==================== */}
      {tab === 'rollover' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <GlassCard className="lg:col-span-4 space-y-4">
            <StatusPill tone="gold">ACID Transaction Preview</StatusPill>
            <h2 className="text-base font-bold text-ivory">Configure Target Term</h2>
            <p className="text-xs text-ivory-muted leading-relaxed">
              Creates new <code className="text-gold-soft">student_enrolments</code> snapshot rows linked to the old session before advancing cohorts. Historical attendance, assignments &amp; grades remain permanently immutable.
            </p>
            <div>
              <label className="block text-xs font-medium text-ivory-soft mb-1.5">Academic Session Label</label>
              <input
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. 2026-27"
                className="w-full h-10 px-3.5 rounded-xl glass-input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ivory-soft mb-1.5">Target Term</label>
              <div className="grid grid-cols-2 gap-2">
                {(['Odd', 'Even'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setNewTerm(t)}
                    className={`h-10 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      newTerm === t
                        ? 'bg-burgundy border-gold/60 text-ivory'
                        : 'bg-white/5 border-gold/20 text-ivory-muted hover:text-ivory'
                    }`}
                  >
                    {t} Term
                  </button>
                ))}
              </div>
            </div>
            <GlassButton
              variant="gold"
              size="lg"
              className="w-full"
              disabled={rolloverPreview.length === 0}
              icon={<RefreshCw className="w-4 h-4" />}
              onClick={() => setConfirmOpen(true)}
            >
              Review &amp; Execute Rollover
            </GlassButton>
          </GlassCard>

          <GlassCard className="lg:col-span-8" padding="none">
            <div className="p-4 border-b border-gold/20 flex items-center justify-between bg-burgundy-deep/35">
              <div>
                <h2 className="text-sm font-semibold text-ivory">Dry-Run Cohort Promotion Mapping</h2>
                <p className="text-[11px] text-ivory-muted">
                  From <strong>{activeSession.label} ({activeSession.term})</strong> →{' '}
                  <strong className="text-gold-bright">{newLabel} ({newTerm})</strong>
                </p>
              </div>
              <StatusPill tone="amber">{rolloverPreview.length} cohort group(s)</StatusPill>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-black/30 text-gold-soft uppercase text-[10.5px] tracking-wider border-b border-gold/15">
                  <tr>
                    <th className="px-4 py-3">Current Cohort</th>
                    <th className="px-4 py-3"></th>
                    <th className="px-4 py-3">Target State</th>
                    <th className="px-4 py-3 text-right">Students</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gold/10">
                  {rolloverPreview.map((row) => (
                    <tr key={`${row.fromLabel}-${row.toLabel}`} className="hover:bg-white/4">
                      <td className="px-4 py-3 font-medium text-ivory">{row.fromLabel}</td>
                      <td className="px-4 py-3 text-gold"><ArrowRight className="w-4 h-4" /></td>
                      <td className="px-4 py-3 text-ivory-soft">{row.toLabel}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-ivory tabular-nums">{row.count}</td>
                      <td className="px-4 py-3 text-right">
                        <StatusPill
                          tone={
                            row.action === 'Promote'
                              ? 'green'
                              : row.action === 'Graduate'
                                ? 'gold'
                                : 'red'
                          }
                        >
                          {row.action}
                        </StatusPill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>
      )}

      {/* ==================== TAB 3: MASTER ROSTER ==================== */}
      {tab === 'roster' && (
        <GlassCard padding="none" className="overflow-hidden">
          <div className="p-4 border-b border-gold/20 flex flex-col md:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-ivory-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchRoster}
                onChange={(e) => setSearchRoster(e.target.value)}
                placeholder="Search PRN, Roll No, name, email…"
                className="w-full h-9 pl-9 pr-3 rounded-xl glass-input text-xs"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={progFilter}
                onChange={(e) => setProgFilter(e.target.value as 'ALL' | 'BCA' | 'BCS')}
                className="h-9 px-3 rounded-xl glass-input text-xs"
              >
                <option value="ALL">All Programmes</option>
                <option value="BCA">BCA Only</option>
                <option value="BCS">BCS Only</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 px-3 rounded-xl glass-input text-xs"
              >
                <option value="ALL">All Status</option>
                <option value="Active">Active</option>
                <option value="Probation">Probation</option>
                <option value="Detained">Detained</option>
                <option value="Alumni">Alumni</option>
              </select>
              <GlassButton
                variant="ghost"
                size="sm"
                icon={<Download className="w-3.5 h-3.5" />}
                onClick={() =>
                  downloadCsvFile(
                    'maca_student_roster.csv',
                    ['PRN', 'RollNo', 'Name', 'Programme', 'Year', 'Sem', 'Div', 'Batch', 'Status'],
                    filteredStudents.map((s) => [
                      s.prn, s.rollNo, s.name, s.programme, s.year, s.semester, s.division, s.batch, s.status,
                    ]),
                  )
                }
              >
                Export CSV
              </GlassButton>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-black/30 text-gold-soft uppercase text-[10.5px] tracking-wider border-b border-gold/15">
                <tr>
                  <th className="px-4 py-3">PRN</th>
                  <th className="px-4 py-3">Roll</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Cohort</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/10">
                {filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-white/4">
                    <td className="px-4 py-3 font-mono font-semibold text-gold-soft">{s.prn}</td>
                    <td className="px-4 py-3 font-mono text-ivory">{s.rollNo}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-ivory">{s.name}</div>
                      <div className="text-[11px] text-ivory-muted">{s.email}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-ivory-soft">
                      {s.programme} {s.year} · Sem {s.semester} · Div {s.division}/{s.batch}
                    </td>
                    <td className="px-4 py-3 font-mono text-ivory-muted">{s.phone}</td>
                    <td className="px-4 py-3">
                      <StatusPill
                        tone={
                          s.status === 'Active'
                            ? 'green'
                            : s.status === 'Probation'
                              ? 'amber'
                              : s.status === 'Detained'
                                ? 'red'
                                : 'gold'
                        }
                      >
                        {s.status}
                      </StatusPill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* Issued Temporary Credentials Modal */}
      <GlassModal
        open={credsOpen}
        onClose={() => setCredsOpen(false)}
        title="Temporary First-Login Credentials Issued"
        subtitle="Share securely with onboarded students. Forced password reset activates on first login."
        footer={
          <>
            <GlassButton
              variant="gold"
              size="sm"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={() =>
                downloadCsvFile(
                  'maca_temp_credentials.csv',
                  ['PRN', 'Name', 'TemporaryPassword'],
                  issuedCreds.map((c) => [c.prn, c.name, c.tempPassword]),
                )
              }
            >
              Download Credentials CSV
            </GlassButton>
            <GlassButton variant="primary" size="sm" onClick={() => setCredsOpen(false)}>
              Done
            </GlassButton>
          </>
        }
      >
        <div className="space-y-2">
          {issuedCreds.map((c) => (
            <div
              key={c.prn}
              className="rounded-xl bg-black/30 border border-gold/20 p-3 flex items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="font-semibold text-ivory">{c.name}</div>
                <div className="font-mono text-ivory-muted">{c.prn}</div>
              </div>
              <div className="flex items-center gap-1.5 font-mono font-bold text-gold-bright bg-gold/12 border border-gold/35 px-2.5 py-1 rounded-lg">
                <KeyRound className="w-3.5 h-3.5" />
                {c.tempPassword}
              </div>
            </div>
          ))}
        </div>
      </GlassModal>

      {/* Rollover Confirmation Modal */}
      <GlassModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm ACID Semester Rollover"
        subtitle={`This will archive ${activeSession.label} (${activeSession.term}) and activate ${newLabel} (${newTerm}).`}
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton variant="primary" size="sm" onClick={handleExecuteRollover}>
              Confirm &amp; Promote Cohorts
            </GlassButton>
          </>
        }
      >
        <div className="space-y-3 text-xs text-ivory-soft leading-relaxed">
          <div className="rounded-xl bg-status-amber/18 border border-status-amber/45 p-3 text-[#FCD48B] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              This action writes permanent <code className="font-mono">student_enrolments</code> history snapshots and logs an immutable audit entry. Detained students remain safely held in their current semester.
            </span>
          </div>
          <p>
            Ready to roll over <strong>{rolloverPreview.reduce((acc, r) => acc + r.count, 0)}</strong> student record(s) into <strong>{newLabel} ({newTerm})</strong>?
          </p>
        </div>
      </GlassModal>
    </div>
  );
}
