import { useEffect, useMemo, useState } from 'react';
import {
  Database,
  Download,
  FileSpreadsheet,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { endpoints } from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';
import { usePhase2Store } from '@/store/usePhase2Store';
import { usePhase3Store } from '@/store/usePhase3Store';
import { useToastStore } from '@/store/useToastStore';
import { downloadCsvFile } from '@/services/csvHelpers';
import { COLLEGE_INFO } from '@/config/constants';
import { GlassButton, GlassCard, KpiTile, StatusPill } from '@/components/glass';

/**
 * HD-11 — Strictly Read-Only Audit Logs Viewer & NAAC/IQAC Export Center
 */
export function HodAuditCenterPage() {
  const { db } = useErpStore();
  const phase2 = usePhase2Store();
  const phase3 = usePhase3Store();
  const pushToast = useToastStore((s) => s.pushToast);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'hod' | 'staff' | 'student'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'DATA' | 'AUTH'>('DATA');

  useEffect(() => {
    if (!endpoints.isApiMode()) return;
    void endpoints.governance
      .listAuditLogs({ page: 1, pageSize: 50 })
      .then((res) => {
        const rows = Array.isArray(res.data) ? res.data : (res.data as { items?: unknown[] })?.items ?? [];
        if (Array.isArray(rows) && rows.length > 0) {
          useErpStore.setState((s) => ({
            db: {
              ...s.db,
              auditLogs: rows.map((r: Record<string, unknown>) => ({
                id: String(r.id),
                actorUserId: String(r.actorUserId ?? ''),
                actorName: String(r.actorName ?? r.actorRole ?? 'System'),
                actorRole: (String(r.actorRole ?? 'hod').toLowerCase() as 'student' | 'staff' | 'hod'),
                action: String(r.action ?? 'ACTION'),
                entityType: String(r.entityType ?? 'system'),
                entityId: String(r.entityId ?? ''),
                reason: String(r.reason ?? ''),
                beforeJson: (r.beforeJson as Record<string, unknown> | null) ?? null,
                afterJson: (r.afterJson as Record<string, unknown> | null) ?? null,
                ipAddress: String(r.ipAddress ?? '—'),
                createdAt: String(r.createdAt ?? new Date().toISOString()),
              })),
            },
          }));
        }
      })
      .catch(() => undefined);
  }, []);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.auditLogs.filter((log) => {
      if (roleFilter !== 'ALL' && log.actorRole !== roleFilter) return false;
      const isAuthEvent = log.action.startsWith('AUTH_');
      if (categoryFilter === 'DATA' && isAuthEvent) return false;
      if (categoryFilter === 'AUTH' && !isAuthEvent) return false;
      if (!q) return true;
      return (
        log.action.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q) ||
        log.entityType.toLowerCase().includes(q) ||
        log.reason.toLowerCase().includes(q)
      );
    });
  }, [db.auditLogs, search, roleFilter, categoryFilter]);

  const exportAuditCsv = () => {
    downloadCsvFile(
      'maca_immutable_audit_logs.csv',
      ['Timestamp', 'Actor', 'Role', 'Action', 'Entity', 'Reason', 'IP'],
      filteredLogs.map((l) => [l.createdAt, l.actorName, l.actorRole, l.action, l.entityType, l.reason, l.ipAddress]),
    );
    pushToast({ title: 'Audit Ledger Exported (CSV)', variant: 'success' });
  };

  const exportNaacJsonPack = async () => {
    let pack: unknown = {
      generatedAt: new Date().toISOString(),
      institution: COLLEGE_INFO.fullName,
      department: COLLEGE_INFO.departmentName,
      campus: COLLEGE_INFO.campus,
      summary: {
        students: db.students.length,
        faculty: db.faculty.length,
        allocations: db.allocations.length,
        timetableSlots: phase2.timetable.length,
        attendanceSessions: phase2.sessions.length,
        teachingPlanUnits: phase3.teachingPlan.length,
        assignments: phase3.assignments.length,
        auditEntries: db.auditLogs.length,
      },
      auditLogs: db.auditLogs,
    };
    if (endpoints.isApiMode()) {
      try {
        const res = await endpoints.governance.exportNaac();
        if (res.data) pack = res.data;
      } catch {
        // fallback to hydrated state snapshot
      }
    }
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'MACA_NAAC_IQAC_Dossier_2026-27.json';
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'NAAC / IQAC Dossier Downloaded',
      description: 'Includes complete departmental snapshot & immutable audit index.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img src="/images/hod-campus.jpg" alt="Heritage Campus" className="absolute inset-0 w-full h-full object-cover opacity-26" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">
              Immutable Audit Ledger
            </div>
            <h1 className="text-2xl font-bold theme-text">Audit Logs &amp; NAAC Dossier Center</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Strictly read-only (no update/delete exists even for HOD) with before/after JSON diffs &amp; 1-click NAAC exports.
            </p>
          </div>
          <GlassButton variant="gold" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={exportNaacJsonPack}>
            Export NAAC Pack
          </GlassButton>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile value={db.auditLogs.length} label="Immutable Audit Events" hint="Tamper-proof append-only log" icon={<Lock className="w-4 h-4" />} variant="gold" />
        <KpiTile value={db.students.length} label="Students Indexed" hint="BCA & BCS cohorts" icon={<Database className="w-4 h-4" />} />
        <KpiTile value={phase2.sessions.length} label="Locked Lecture Logs" hint="Ready for Criterion II" icon={<FileSpreadsheet className="w-4 h-4" />} />
        <KpiTile value="3-2-1" label="Backup Policy" hint="Daily encrypted cloud backup" icon={<ShieldCheck className="w-4 h-4" />} />
      </div>

      {/* NAAC Export Cards + Dept Feature Flags */}
      <div className="grid lg:grid-cols-12 gap-4">
        <GlassCard className="lg:col-span-7 space-y-3">
          <h2 className="text-sm font-semibold theme-text">One-Click NAAC / Departmental Reports</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { label: 'Audit Logs CSV', desc: `${filteredLogs.length} events w/ IPs`, onClick: exportAuditCsv },
              {
                label: 'Faculty Workload Matrix',
                desc: `${db.allocations.length} active allocations`,
                onClick: () => {
                  downloadCsvFile(
                    'maca_naac_workload.csv',
                    ['Subject', 'Cohort', 'Div', 'WeeklyHrs'],
                    db.allocations.map((a) => [a.subjectId, `${a.programme} S${a.semester}`, a.division, a.weeklyHours]),
                  );
                  pushToast({ title: 'Workload CSV exported', variant: 'success' });
                },
              },
              {
                label: 'Syllabus Pace Report',
                desc: `${phase3.teachingPlan.length} tracked units`,
                onClick: () => {
                  downloadCsvFile(
                    'maca_naac_syllabus_pace.csv',
                    ['Subject', 'Unit', 'Planned', 'Completed'],
                    phase3.teachingPlan.map((u) => [u.subjectCode, u.unitNumber, u.plannedHours, u.completedHours]),
                  );
                  pushToast({ title: 'Syllabus Pace CSV exported', variant: 'success' });
                },
              },
              { label: 'Full NAAC JSON Dossier', desc: 'Complete dept archive', onClick: exportNaacJsonPack },
            ].map((rep) => (
              <button
                key={rep.label}
                onClick={rep.onClick}
                className="text-left rounded-xl theme-sub border theme-border hover:border-gold/55 p-3.5 flex items-center justify-between gap-2 transition cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold theme-text">{rep.label}</div>
                  <div className="text-[10.5px] theme-text-muted mt-0.5">{rep.desc}</div>
                </div>
                <Download className="w-4 h-4 theme-gold shrink-0" />
              </button>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-5 space-y-3">
          <h2 className="text-sm font-semibold theme-text">Live Department Coverage</h2>
          {[
            { label: 'Active Faculty Members', value: `${db.faculty.length} Faculty` },
            { label: 'Configured Subjects', value: `${db.subjects.length} Subjects` },
            { label: 'Active Subject Allocations', value: `${db.allocations.length} Allocations` },
            { label: 'Academic Sessions', value: `${db.sessions.length} Sessions` },
          ].map((item) => (
            <div key={item.label} className="rounded-xl theme-sub border theme-border p-3 flex items-center justify-between gap-3 text-xs">
              <span className="theme-text font-medium">{item.label}</span>
              <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-gold/15 border border-gold/35 text-gold">
                {item.value}
              </span>
            </div>
          ))}
        </GlassCard>
      </div>

      {/* Strictly Read-Only Audit Logs Feed */}
      <GlassCard padding="none" className="overflow-hidden">
        <div className="p-4 border-b theme-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search action, actor, entity, reason..."
              className="w-full h-9 pl-9 pr-3 rounded-xl glass-input text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | 'DATA' | 'AUTH')}
              className="h-9 px-3 rounded-xl glass-input text-xs"
            >
              <option value="DATA">Academic &amp; Data Changes</option>
              <option value="ALL">All Events</option>
              <option value="AUTH">Login &amp; Security Events</option>
            </select>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'ALL' | 'hod' | 'staff' | 'student')}
              className="h-9 px-3 rounded-xl glass-input text-xs"
            >
              <option value="ALL">All Roles</option>
              <option value="hod">HOD Only</option>
              <option value="staff">Staff Only</option>
              <option value="student">Student Only</option>
            </select>
            <StatusPill tone="red">
              <Lock className="w-3 h-3" /> Read-Only
            </StatusPill>
          </div>
        </div>

        <div className="divide-y theme-border">
          {filteredLogs.map((log) => (
            <div key={log.id} className="p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusPill tone="gold">{log.action}</StatusPill>
                  <span className="font-mono text-[10.5px] theme-text-muted">{log.entityType}</span>
                </div>
                <span className="text-[10.5px] theme-text-muted font-mono">
                  {new Date(log.createdAt).toLocaleString()} · IP {log.ipAddress}
                </span>
              </div>
              <div className="theme-text">
                <strong>{log.actorName}</strong> ({log.actorRole}) — <span className="theme-text-soft">{log.reason}</span>
              </div>
              {(log.beforeJson || log.afterJson) && (
                <div className="grid sm:grid-cols-2 gap-2.5 text-[10.5px] font-mono">
                  <div className="rounded-lg bg-status-red/12 border border-status-red/30 p-2.5">
                    <div className="text-[9px] font-sans font-bold uppercase text-[#FCA5A5] mb-1">before_json</div>
                    <pre className="whitespace-pre-wrap break-words text-[#FFD9D9]">{JSON.stringify(log.beforeJson, null, 2)}</pre>
                  </div>
                  <div className="rounded-lg bg-status-green/12 border border-status-green/30 p-2.5">
                    <div className="text-[9px] font-sans font-bold uppercase text-[#9EE8C6] mb-1">after_json</div>
                    <pre className="whitespace-pre-wrap break-words text-[#DCFCE7]">{JSON.stringify(log.afterJson, null, 2)}</pre>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
