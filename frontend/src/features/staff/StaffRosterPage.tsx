import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Eye, EyeOff, RefreshCw, Search, ShieldCheck, Users } from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import { parseProblemDetails } from '@/services/apiClient';
import { endpoints, type BackendCohortDto, type BackendStudentDto } from '@/services/endpoints';
import { useAuthStore } from '@/store/useAuthStore';
import { useErpStore } from '@/store/useErpStore';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/utils/cn';

interface RosterRow {
  id: string;
  rollNo: string;
  prn: string;
  name: string;
  cohort: string;
  batch: string;
  phone: string;
  attendancePct: number;
}

export function StaffRosterPage() {
  const user = useAuthStore((s) => s.user);
  const { db } = useErpStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const isCoordinator =
    user?.role === 'hod' || Boolean(user?.permissionFlags?.includes('is_class_coordinator'));

  const [rows, setRows] = useState<RosterRow[]>([]);
  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [liveConnected, setLiveConnected] = useState(false);

  const [selectedCohort, setSelectedCohort] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [showContacts, setShowContacts] = useState(false);

  const loadRoster = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setRows(
        db.students.map((st, idx) => ({
          id: st.id,
          rollNo: st.rollNo,
          prn: st.prn,
          name: st.name,
          cohort: `${st.year} ${st.programme} · Sem ${st.semester}`,
          batch: st.batch,
          phone: st.phone || '9823000000',
          attendancePct: 62 + ((idx * 9) % 34),
        })),
      );
      setLiveConnected(false);
      return;
    }

    setLoading(true);
    try {
      const [stuRes, cohRes] = await Promise.all([
        endpoints.students.list(),
        endpoints.structure.getCohorts(),
      ]);
      const cohortMap = new Map<string, BackendCohortDto>();
      for (const c of cohRes.data ?? []) cohortMap.set(c.id, c);

      const students = Array.isArray(stuRes.data) ? stuRes.data : [];
      setRows(
        students.map((st: BackendStudentDto) => {
          const coh = cohortMap.get(st.cohortId);
          return {
            id: st.id,
            rollNo: st.rollNo,
            prn: st.collegePrn,
            name: st.fullName,
            cohort: coh ? `${coh.year} ${coh.programmeCode} · Sem ${coh.semester}` : 'Assigned Cohort',
            batch: st.batch || 'P1',
            phone: st.phone || '',
            attendancePct: 0,
          };
        }),
      );
      setLiveConnected(true);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setLiveConnected(false);
      pushToast({ title: 'Could not load student roster', description: problem.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pushToast]);

  useEffect(() => {
    void loadRoster();
  }, [loadRoster]);

  const cohorts = useMemo(() => Array.from(new Set(rows.map((r) => r.cohort))), [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (selectedCohort !== 'ALL' && r.cohort !== selectedCohort) return false;
      if (batchFilter !== 'ALL' && r.batch !== batchFilter) return false;
      if (!q) return true;
      return `${r.name} ${r.prn} ${r.rollNo} ${r.cohort}`.toLowerCase().includes(q);
    });
  }, [rows, selectedCohort, batchFilter, search]);

  const handleExportCsv = () => {
    const header = 'RollNo,PRN,StudentName,Cohort,Batch,AttendancePct';
    const lines = filtered.map(
      (r) => `"${r.rollNo}","${r.prn}","${r.name}","${r.cohort}","${r.batch}",${r.attendancePct}%`,
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MACA-Class-Roster-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: `Exported ${filtered.length} students to CSV`, variant: 'success' });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Teaching Cohorts"
        title="Assigned Classes & Student Roster"
        subtitle="Browse assigned BCA & BCS cohorts, spot attendance shortages below 75%, filter by practical batch, and export CSV."
        actions={
          <>
            <StatusPill tone={liveConnected ? 'green' : 'gold'}>
              {liveConnected ? 'Connected' : endpoints.isApiMode() ? 'Offline / Retrying' : 'Preview Mode'}
            </StatusPill>
            <GlassButton variant="ghost" size="sm" loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadRoster()}>
              Refresh
            </GlassButton>
            {isCoordinator && (
              <GlassButton
                variant="ghost"
                size="sm"
                icon={showContacts ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                onClick={() => setShowContacts((v) => !v)}
              >
                {showContacts ? 'Mask Contacts' : 'Reveal Contacts'}
              </GlassButton>
            )}
            <GlassButton variant="gold" size="sm" disabled={filtered.length === 0} icon={<Download className="w-3.5 h-3.5" />} onClick={handleExportCsv}>
              Export CSV
            </GlassButton>
          </>
        }
      />

      {/* Cohort Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setSelectedCohort('ALL')}
          className={cn(
            'text-left rounded-2xl p-4 border transition cursor-pointer',
            selectedCohort === 'ALL' ? 'glass-kpi-gold' : 'glass-surface hover:border-gold/45',
          )}
        >
          <Users className="w-4 h-4 theme-gold mb-2" />
          <div className="text-xs font-bold theme-text">All Cohorts</div>
          <div className="text-[11px] theme-text-muted">{rows.length} students</div>
        </button>
        {cohorts.map((cohort) => {
          const cohortRows = rows.filter((r) => r.cohort === cohort);
          const shortage = cohortRows.filter((r) => r.attendancePct < 75).length;
          return (
            <button
              key={cohort}
              type="button"
              onClick={() => setSelectedCohort(cohort)}
              className={cn(
                'text-left rounded-2xl p-4 border transition cursor-pointer min-w-0',
                selectedCohort === cohort ? 'glass-kpi-gold' : 'glass-surface hover:border-gold/45',
              )}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <Users className="w-4 h-4 theme-gold shrink-0" />
                {shortage > 0 && <StatusPill tone="red">{shortage} Low</StatusPill>}
              </div>
              <div className="text-xs font-bold theme-text truncate">{cohort}</div>
              <div className="text-[11px] theme-text-muted">{cohortRows.length} students</div>
            </button>
          );
        })}
      </div>

      {/* Filter & Search Bar */}
      <GlassCard className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'P1', 'P2', 'P3'] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBatchFilter(b)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition',
                batchFilter === b ? 'btn-burgundy border border-gold/45' : 'theme-chip theme-text-muted hover:theme-text',
              )}
            >
              {b === 'ALL' ? 'All Batches' : `Batch ${b}`}
            </button>
          ))}
          {isCoordinator && (
            <StatusPill tone="gold">
              <ShieldCheck className="w-3 h-3" /> Coordinator Access
            </StatusPill>
          )}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search roll no, PRN or name…"
            className="w-full h-9 pl-9 pr-3 rounded-xl glass-input text-xs"
          />
        </div>
      </GlassCard>

      {/* Roster Table */}
      {loading && rows.length === 0 ? (
        <GlassCard className="p-10 text-center text-xs theme-text-muted">Loading student roster…</GlassCard>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No students found"
          description="Try clearing your cohort, batch, or search filters."
        />
      ) : (
        <GlassCard padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="theme-table-head text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Roll</th>
                  <th className="px-4 py-3">PRN</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Cohort / Batch</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y theme-border">
                {filtered.map((r) => (
                  <tr key={r.id} className="theme-table-row transition">
                    <td className="px-4 py-3 font-semibold theme-text tabular-nums">{r.rollNo}</td>
                    <td className="px-4 py-3 font-mono theme-gold whitespace-nowrap">{r.prn}</td>
                    <td className="px-4 py-3 font-semibold theme-text">{r.name}</td>
                    <td className="px-4 py-3 theme-text-muted whitespace-nowrap">
                      {r.cohort} · <span className="theme-text">{r.batch}</span>
                    </td>
                    <td className="px-4 py-3 font-mono theme-text-soft whitespace-nowrap">
                      {!r.phone
                        ? '—'
                        : isCoordinator && showContacts
                          ? `+91 ${r.phone}`
                          : `••••••${r.phone.slice(-4)}`}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusPill tone={r.attendancePct === 0 ? 'neutral' : r.attendancePct < 75 ? 'red' : r.attendancePct < 80 ? 'amber' : 'green'}>
                        {r.attendancePct === 0 ? '0% · No Sessions' : `${r.attendancePct}% ${r.attendancePct < 75 ? 'Shortage' : 'Safe'}`}
                      </StatusPill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}
    </div>
  );
}
