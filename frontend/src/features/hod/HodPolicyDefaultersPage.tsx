import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Printer,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  KpiTile,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import { parseProblemDetails } from '@/services/apiClient';
import {
  endpoints,
  type BackendCohortDto,
  type BackendDeptPolicyDto,
} from '@/services/endpoints';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/utils/cn';

interface DefaulterRow {
  id: string;
  prn: string;
  name: string;
  cohortLabel: string;
  conducted: number;
  present: number;
  dutyLeave: number;
  percentage: number;
  band: 'Critical' | 'Shortage' | 'Eligible';
}

const DEFAULT_POLICY: BackendDeptPolicyDto = {
  attendanceThresholdPct: 75,
  criticalBandPct: 60,
  dlCapEnabled: true,
  dlCapPct: 15,
  lockWindowHrs: 48,
  allowUndertaking: true,
};

function normalizeDefaulter(raw: Record<string, unknown>, idx: number, threshold: number, critical: number): DefaulterRow {
  const conducted = Number(raw.conducted ?? raw.totalConducted ?? raw.totalLectures ?? 0);
  const present = Number(raw.present ?? raw.presentCount ?? 0);
  const dutyLeave = Number(raw.dutyLeave ?? raw.dlCount ?? raw.dl ?? 0);
  const computedPct =
    raw.attendancePct !== undefined
      ? Number(raw.attendancePct)
      : raw.percentage !== undefined
        ? Number(raw.percentage)
        : raw.overallPct !== undefined
          ? Number(raw.overallPct)
          : conducted > 0
            ? ((present + dutyLeave) / conducted) * 100
            : 0;
  const percentage = Number.isFinite(computedPct) ? Number(computedPct.toFixed(2)) : 0;
  const band: DefaulterRow['band'] =
    percentage < critical ? 'Critical' : percentage < threshold ? 'Shortage' : 'Eligible';

  return {
    id: String(raw.studentId ?? raw.id ?? `def-${idx}`),
    prn: String(raw.collegePrn ?? raw.prn ?? '—'),
    name: String(raw.fullName ?? raw.studentName ?? raw.name ?? 'Student'),
    cohortLabel: String(
      raw.cohortLabel ??
        raw.cohort ??
        (`${raw.programmeCode ?? ''} Sem ${raw.semester ?? ''}`.trim() || '—'),
    ),
    conducted,
    present,
    dutyLeave,
    percentage,
    band,
  };
}

export function HodPolicyDefaultersPage() {
  const pushToast = useToastStore((s) => s.pushToast);

  const [policy, setPolicy] = useState<BackendDeptPolicyDto>(DEFAULT_POLICY);
  const [cohorts, setCohorts] = useState<BackendCohortDto[]>([]);
  const [rawDefaulters, setRawDefaulters] = useState<Record<string, unknown>[]>([]);

  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [saving, setSaving] = useState(false);
  const [liveConnected, setLiveConnected] = useState(false);

  const [selectedCohortId, setSelectedCohortId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [bandFilter, setBandFilter] = useState<'ALL' | 'Critical' | 'Shortage'>('ALL');
  const [pageSize, setPageSize] = useState<number>(10);
  const [policyError, setPolicyError] = useState('');

  const loadData = useCallback(async (cohortId?: string) => {
    if (!endpoints.isApiMode()) {
      setLiveConnected(false);
      return;
    }

    setLoading(true);
    try {
      const [polRes, cohRes, defRes] = await Promise.all([
        endpoints.attendance.getPolicy(),
        endpoints.structure.getCohorts(),
        endpoints.attendance.defaulters(cohortId || undefined),
      ]);
      if (polRes.data) setPolicy({ ...DEFAULT_POLICY, ...polRes.data });
      if (Array.isArray(cohRes.data)) setCohorts(cohRes.data);
      const list = Array.isArray(defRes.data)
        ? defRes.data
        : Array.isArray((defRes.data as { items?: unknown[] })?.items)
          ? (defRes.data as { items: unknown[] }).items
          : [];
      setRawDefaulters(list as Record<string, unknown>[]);
      setLiveConnected(true);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setLiveConnected(false);
      pushToast({
        title: 'Could not load policy or defaulters',
        description: problem.detail,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadData(selectedCohortId);
  }, [loadData, selectedCohortId]);

  const rows = useMemo(
    () =>
      rawDefaulters.map((item, idx) =>
        normalizeDefaulter(item, idx, policy.attendanceThresholdPct, policy.criticalBandPct),
      ),
    [rawDefaulters, policy.attendanceThresholdPct, policy.criticalBandPct],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (bandFilter !== 'ALL' && r.band !== bandFilter) return false;
      if (!q) return true;
      return `${r.name} ${r.prn} ${r.cohortLabel}`.toLowerCase().includes(q);
    });
  }, [rows, search, bandFilter]);

  const criticalCount = useMemo(() => rows.filter((r) => r.band === 'Critical').length, [rows]);
  const shortageCount = useMemo(() => rows.filter((r) => r.band === 'Shortage').length, [rows]);

  const handleSavePolicy = async () => {
    setPolicyError('');
    if (policy.attendanceThresholdPct < 50 || policy.attendanceThresholdPct > 95) {
      setPolicyError('Minimum attendance threshold must be between 50% and 95%.');
      return;
    }
    if (policy.criticalBandPct < 20 || policy.criticalBandPct >= policy.attendanceThresholdPct) {
      setPolicyError('Critical band must be lower than the minimum attendance threshold.');
      return;
    }
    if (policy.dlCapPct < 0 || policy.dlCapPct > 40) {
      setPolicyError('Duty leave cap must be between 0% and 40%.');
      return;
    }
    if (policy.lockWindowHrs < 12 || policy.lockWindowHrs > 168) {
      setPolicyError('Auto-lock window must be between 12 and 168 hours.');
      return;
    }

    setSaving(true);
    try {
      if (endpoints.isApiMode()) {
        await endpoints.attendance.updatePolicy(policy);
      }
      pushToast({
        title: 'Attendance policy saved',
        description: `Threshold ${policy.attendanceThresholdPct}% · Lock window ${policy.lockWindowHrs}h`,
        variant: 'success',
      });
    } catch (err) {
      const problem = parseProblemDetails(err);
      setPolicyError(problem.detail);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const header = 'PRN,Student Name,Cohort,Present,Duty Leave,Conducted,Percentage,Status';
    const lines = filtered.map(
      (r) => `"${r.prn}","${r.name}","${r.cohortLabel}",${r.present},${r.dutyLeave},${r.conducted},${r.percentage}%,"${r.band}"`,
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MACA-Defaulter-Report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: `Exported ${filtered.length} records to CSV`, variant: 'success' });
  };

  const handlePrintIntimation = (row: DefaulterRow) => {
    const win = window.open('', '_blank', 'width=720,height=640');
    if (!win) {
      pushToast({ title: 'Allow pop-ups to open printable intimation notice', variant: 'warning' });
      return;
    }
    win.document.write(`
      <html>
        <head>
          <title>Attendance Shortage Intimation — ${row.prn}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 36px; color: #1a1a1a; line-height: 1.6; }
            h1 { color: #641B25; font-size: 20px; margin: 0 0 4px; }
            h2 { font-size: 14px; color: #555; margin: 0 0 24px; font-weight: normal; }
            .box { border: 1px solid #C7A56A; padding: 16px; border-radius: 8px; margin: 16px 0; background: #faf6f1; }
            .sig { margin-top: 56px; display: flex; justify-content: space-between; font-size: 13px; }
          </style>
        </head>
        <body>
          <h1>Maulana Azad College of Arts, Science & Commerce</h1>
          <h2>Department of Management Science & Computer Studies (BCA & BCS) · Aurangabad</h2>
          <p><strong>Date:</strong> ${new Date().toLocaleDateString('en-IN')}</p>
          <p><strong>Subject:</strong> Official Attendance Shortage Intimation Notice</p>
          <div class="box">
            <p><strong>Student Name:</strong> ${row.name}</p>
            <p><strong>PRN:</strong> ${row.prn}</p>
            <p><strong>Cohort:</strong> ${row.cohortLabel}</p>
            <p><strong>Current Attendance:</strong> ${row.percentage}% (${row.present + row.dutyLeave}/${row.conducted} conducted lectures)</p>
            <p><strong>Required Minimum:</strong> ${policy.attendanceThresholdPct}%</p>
          </div>
          <p>This is to inform the student and parent/guardian that attendance is currently below the university-mandated minimum threshold of <strong>${policy.attendanceThresholdPct}%</strong>. Please meet the Class Coordinator and Head of Department immediately with any supporting Duty Leave documents.</p>
          <div class="sig">
            <span>Class Coordinator</span>
            <span>Head of Department</span>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Department Governance (Not Personal Attendance)"
        title="Attendance Policy & Defaulter Hub"
        subtitle="HOD does NOT mark daily lecture attendance — this page sets the department-wide rules (75% rule, 48h lock, DL cap) and lists students falling short."
        actions={
          <>
            <StatusPill tone={liveConnected ? 'green' : 'gold'}>
              {liveConnected ? 'Connected' : endpoints.isApiMode() ? 'Offline / Retrying' : 'Preview Mode'}
            </StatusPill>
            <GlassButton
              variant="ghost"
              size="sm"
              loading={loading}
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => void loadData(selectedCohortId)}
            >
              Refresh
            </GlassButton>
          </>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiTile value={`${policy.attendanceThresholdPct}%`} label="Eligibility Threshold" hint={`Critical < ${policy.criticalBandPct}%`} icon={<ShieldCheck className="w-4 h-4" />} variant="gold" />
        <KpiTile value={`${policy.lockWindowHrs}h`} label="Auto-Lock Window" hint="Direct edit lock timer" icon={<SlidersHorizontal className="w-4 h-4" />} />
        <KpiTile value={shortageCount} label="Shortage Watchlist" hint={`Between ${policy.criticalBandPct}% & ${policy.attendanceThresholdPct}%`} icon={<AlertTriangle className="w-4 h-4" />} />
        <KpiTile value={criticalCount} label="Critical (< Critical Band)" hint="Immediate action needed" icon={<AlertTriangle className="w-4 h-4" />} variant={criticalCount > 0 ? 'warn' : 'default'} />
      </div>

      {/* Policy Config Form */}
      <GlassCard className="space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 theme-gold" />
            <h2 className="text-base font-bold theme-text">Live Department Policy Rules</h2>
          </div>
          <GlassButton variant="primary" size="sm" loading={saving} icon={<Save className="w-3.5 h-3.5" />} onClick={() => void handleSavePolicy()}>
            Save Policy
          </GlassButton>
        </div>

        {policyError && (
          <div role="alert" className="rounded-xl border border-status-red/50 bg-status-red/15 px-3 py-2 text-xs text-[#FCA5A5]">
            {policyError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <label className="space-y-1.5">
            <span className="font-semibold theme-text-soft">Minimum Threshold (%)</span>
            <input
              type="number"
              min={50}
              max={95}
              value={policy.attendanceThresholdPct}
              onChange={(e) => setPolicy((p) => ({ ...p, attendanceThresholdPct: Number(e.target.value) || 75 }))}
              className="w-full h-10 px-3 rounded-xl glass-input tabular-nums"
            />
          </label>
          <label className="space-y-1.5">
            <span className="font-semibold theme-text-soft">Critical Band (%)</span>
            <input
              type="number"
              min={20}
              max={90}
              value={policy.criticalBandPct}
              onChange={(e) => setPolicy((p) => ({ ...p, criticalBandPct: Number(e.target.value) || 60 }))}
              className="w-full h-10 px-3 rounded-xl glass-input tabular-nums"
            />
          </label>
          <label className="space-y-1.5">
            <span className="font-semibold theme-text-soft">Duty Leave Cap (%)</span>
            <input
              type="number"
              min={0}
              max={40}
              disabled={!policy.dlCapEnabled}
              value={policy.dlCapPct}
              onChange={(e) => setPolicy((p) => ({ ...p, dlCapPct: Number(e.target.value) || 0 }))}
              className="w-full h-10 px-3 rounded-xl glass-input tabular-nums disabled:opacity-50"
            />
          </label>
          <label className="space-y-1.5">
            <span className="font-semibold theme-text-soft">Lock Window (Hours)</span>
            <input
              type="number"
              min={12}
              max={168}
              value={policy.lockWindowHrs}
              onChange={(e) => setPolicy((p) => ({ ...p, lockWindowHrs: Number(e.target.value) || 48 }))}
              className="w-full h-10 px-3 rounded-xl glass-input tabular-nums"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-5 pt-1 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer theme-text-soft">
            <input
              type="checkbox"
              checked={policy.dlCapEnabled}
              onChange={(e) => setPolicy((p) => ({ ...p, dlCapEnabled: e.target.checked }))}
              className="w-4 h-4 accent-[#C7A56A]"
            />
            Enforce Duty Leave Cap
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer theme-text-soft">
            <input
              type="checkbox"
              checked={policy.allowUndertaking}
              onChange={(e) => setPolicy((p) => ({ ...p, allowUndertaking: e.target.checked }))}
              className="w-4 h-4 accent-[#C7A56A]"
            />
            Allow Digital Undertaking Requests
          </label>
        </div>
      </GlassCard>

      {/* Defaulter Watchlist */}
      <GlassCard padding="none" className="overflow-hidden">
        <div className="px-5 py-4 border-b theme-border space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#FCA5A5]" />
              <h2 className="text-sm font-bold theme-text">
                Department Student Attendance List / Defaulters ({filtered.length})
              </h2>
            </div>
            <GlassButton
              variant="gold"
              size="sm"
              disabled={filtered.length === 0}
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={handleExportCsv}
            >
              Export CSV
            </GlassButton>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'Critical', 'Shortage'] as const).map((band) => (
                <button
                  key={band}
                  type="button"
                  onClick={() => setBandFilter(band)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition',
                    bandFilter === band ? 'btn-burgundy border border-gold/45' : 'theme-chip theme-text-muted',
                  )}
                >
                  {band === 'ALL' ? 'All Records' : band}
                </button>
              ))}
              <select
                value={selectedCohortId}
                onChange={(e) => setSelectedCohortId(e.target.value)}
                className="h-8 px-2.5 rounded-xl glass-input text-xs"
                aria-label="Filter by cohort"
              >
                <option value="">All Cohorts</option>
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.programmeCode} · {c.year} Sem {c.semester}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="h-9 px-2.5 rounded-xl glass-input text-xs font-semibold shrink-0"
                aria-label="Rows to display"
              >
                <option value={5}>Show 5</option>
                <option value={10}>Show 10</option>
                <option value={25}>Show 25</option>
                <option value={999}>Show All</option>
              </select>
              <div className="relative flex-1 md:w-60">
                <Search className="w-3.5 h-3.5 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search PRN or student…"
                  className="w-full h-9 pl-9 pr-3 rounded-xl glass-input text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {loading && rows.length === 0 ? (
          <div className="p-10 text-center text-xs theme-text-muted">Loading defaulter list…</div>
        ) : filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<ShieldCheck className="w-5 h-5" />}
              title="No defaulters found"
              description="No students fall below the current attendance threshold for this filter."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[720px]">
              <thead className="theme-table-head text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">PRN</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Cohort</th>
                  <th className="px-4 py-3">Attendance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Intimation</th>
                </tr>
              </thead>
              <tbody className="divide-y theme-border">
                {filtered.slice(0, pageSize).map((r) => (
                  <tr key={r.id} className="theme-table-row transition">
                    <td className="px-4 py-3 font-mono font-semibold theme-gold whitespace-nowrap">{r.prn}</td>
                    <td className="px-4 py-3 font-semibold theme-text">{r.name}</td>
                    <td className="px-4 py-3 theme-text-muted whitespace-nowrap">{r.cohortLabel}</td>
                    <td className="px-4 py-3 tabular-nums theme-text whitespace-nowrap">
                      <strong>{r.percentage}%</strong>{' '}
                      {r.conducted > 0 && (
                        <span className="theme-text-muted">({r.present + r.dutyLeave}/{r.conducted})</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill tone={r.band === 'Critical' ? 'red' : r.band === 'Shortage' ? 'amber' : 'green'}>
                        {r.band}
                      </StatusPill>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <GlassButton
                        variant={r.band === 'Critical' ? 'danger' : 'ghost'}
                        size="sm"
                        icon={<Printer className="w-3.5 h-3.5" />}
                        onClick={() => handlePrintIntimation(r)}
                      >
                        Print Notice
                      </GlassButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
