import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Download, Edit3, Eye, Lock, Search, ShieldAlert } from 'lucide-react';
import { parseProblemDetails } from '@/services/apiClient';
import { endpoints, type BackendAttendanceEntryRowDto } from '@/services/endpoints';
import { useAuthStore } from '@/store/useAuthStore';
import { PHASE2_ROSTER, usePhase2Store } from '@/store/usePhase2Store';
import { useToastStore } from '@/store/useToastStore';
import { downloadCsvFile } from '@/services/csvHelpers';
import { formatLockCountdown, type AttendanceMark } from '@/utils/attendanceMath';
import { GlassButton, GlassCard, GlassModal, StatusPill } from '@/components/glass';
import type { AttendanceSessionRecord } from '@/services/phase2Types';

/**
 * SF-06 — Attendance History & 48h Edit Request Queue
 */
export function StaffAttendanceHistoryPage() {
  const user = useAuthStore((s) => s.user);
  const { sessions, postLockRequests, editAttendanceEntry } = usePhase2Store();
  const pushToast = useToastStore((s) => s.pushToast);

  const [search, setSearch] = useState('');
  const [apiSessions, setApiSessions] = useState<Array<{
    id: string;
    date: string;
    subjectCode: string;
    subjectName: string;
    cohortLabel: string;
    batch?: string | null;
    topicCovered: string;
    markedAt: string;
    isLocked: boolean;
    presentCount: number;
    absentCount: number;
    dutyLeaveCount: number;
  }>>([]);
  const [entriesModalSess, setEntriesModalSess] = useState<{
    id: string;
    title: string;
    cohortLabel: string;
    date: string;
  } | null>(null);
  const [entriesRows, setEntriesRows] = useState<BackendAttendanceEntryRowDto[]>([]);
  const [entriesLoading, setEntriesLoading] = useState(false);

  const [editing, setEditing] = useState<AttendanceSessionRecord | null>(null);
  const [targetStudentId, setTargetStudentId] = useState('');
  const [newStatus, setNewStatus] = useState<AttendanceMark>('Present');
  const [reason, setReason] = useState('');

  const loadApiSessions = useCallback(async () => {
    if (!endpoints.isApiMode()) return;
    try {
      const res = await endpoints.attendance.getSessions();
      const raw = Array.isArray(res.data) ? res.data : [];
      setApiSessions(
        raw.map((s: Record<string, unknown>) => ({
          id: String(s.id ?? ''),
          date: String(s.sessionDate ?? '').slice(0, 10),
          subjectCode: String(s.subjectCode ?? 'SUB'),
          subjectName: String(s.subjectName ?? 'Department Subject'),
          cohortLabel: String(s.cohortLabel ?? 'Cohort'),
          batch: s.batch ? String(s.batch) : null,
          topicCovered: String(s.topicCovered ?? ''),
          markedAt: String(s.markedAt ?? new Date().toISOString()),
          isLocked: Boolean(s.isLocked),
          presentCount: Number(s.presentCount ?? 0),
          absentCount: Number(s.absentCount ?? 0),
          dutyLeaveCount: Number(s.dutyLeaveCount ?? 0),
        })),
      );
    } catch {
      // keep empty
    }
  }, []);

  useEffect(() => {
    void loadApiSessions();
  }, [loadApiSessions]);

  const openEntriesModal = async (sess: { id: string; subjectCode: string; subjectName: string; cohortLabel: string; date: string }) => {
    setEntriesModalSess({
      id: sess.id,
      title: `${sess.subjectCode} · ${sess.subjectName}`,
      cohortLabel: sess.cohortLabel,
      date: sess.date,
    });
    setEntriesLoading(true);
    try {
      const res = await endpoints.attendance.getSessionEntries(sess.id);
      setEntriesRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      const p = parseProblemDetails(err);
      setEntriesRows([]);
      pushToast({ title: 'Could not load student list', description: p.detail, variant: 'error' });
    } finally {
      setEntriesLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((s) =>
      !q
        ? true
        : s.subjectName.toLowerCase().includes(q) ||
          s.subjectCode.toLowerCase().includes(q) ||
          s.topicCovered.toLowerCase().includes(q),
    );
  }, [sessions, search]);

  const filteredApi = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apiSessions.filter((s) =>
      !q
        ? true
        : s.subjectName.toLowerCase().includes(q) ||
          s.subjectCode.toLowerCase().includes(q) ||
          s.cohortLabel.toLowerCase().includes(q) ||
          s.topicCovered.toLowerCase().includes(q),
    );
  }, [apiSessions, search]);

  const openEditor = (sess: AttendanceSessionRecord) => {
    setEditing(sess);
    const firstStu = Object.keys(sess.entries)[0] || '';
    setTargetStudentId(firstStu);
    setNewStatus(sess.entries[firstStu] === 'Absent' ? 'Present' : 'Absent');
    setReason('');
  };

  const handleSaveEdit = () => {
    if (!editing || !targetStudentId) return;
    if (reason.trim().length < 6) {
      pushToast({
        title: 'Audit Reason Required',
        description: 'Enter a brief justification (min 6 characters).',
        variant: 'warning',
      });
      return;
    }
    const res = editAttendanceEntry(
      editing.id,
      targetStudentId,
      newStatus,
      reason.trim(),
      user?.name || 'Faculty',
    );
    setEditing(null);
    if (res.mode === 'direct') {
      pushToast({
        title: 'Attendance Updated (Audited)',
        description: 'Edited inside 48h open window. Change logged permanently.',
        variant: 'success',
      });
    } else {
      pushToast({
        title: 'Post-Lock Request Sent to HOD',
        description: 'Session passed 48h lock window. Routed automatically to HD-08 Approval Queue.',
        variant: 'warning',
      });
    }
  };

  const exportHistory = () => {
    downloadCsvFile(
      'maca_attendance_history.csv',
      ['Date', 'Subject', 'Type', 'Batch', 'Topic', 'Present', 'Absent', 'DutyLeave', 'LockState'],
      filtered.map((s) => {
        const vals = Object.values(s.entries);
        const lock = formatLockCountdown(s.markedAt, 48);
        return [
          s.date,
          `${s.subjectCode} ${s.subjectName}`,
          s.sessionType,
          s.batch || 'All',
          s.topicCovered,
          vals.filter((v) => v === 'Present').length,
          vals.filter((v) => v === 'Absent').length,
          vals.filter((v) => v === 'Duty Leave').length,
          lock.isLocked ? 'Locked' : lock.label,
        ];
      }),
    );
    pushToast({ title: 'Attendance Register Exported (CSV)', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-5 py-4">
        <img src="/images/faculty-lab.jpg" alt="Faculty Lab" className="absolute inset-0 w-full h-full object-cover opacity-22" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">
              48-Hour Lock &amp; Audit Queue
            </div>
            <h1 className="text-2xl font-bold theme-text">Attendance History &amp; Edit Requests</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Direct edits allowed inside 48 hrs with mandatory reason; post-lock edits route to HOD Approval Queue.
            </p>
          </div>
          <GlassButton variant="gold" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={exportHistory}>
            Export CSV
          </GlassButton>
        </div>
      </div>

      {/* Pending Post-Lock Requests Strip */}
      {postLockRequests.length > 0 && (
        <GlassCard variant="warn" padding="sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FCA5A5] mb-2">
            <ShieldAlert className="w-4 h-4" /> {postLockRequests.length} Post-Lock Edit Request(s) Routed to HOD
          </div>
          <div className="space-y-1.5 text-xs">
            {postLockRequests.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 theme-sub rounded-lg px-3 py-2 border theme-border">
                <span>
                  <strong>{r.studentName}</strong> · {r.subjectName} ({r.date}):{' '}
                  <span className="text-[#FCA5A5]">{r.fromStatus}</span> →{' '}
                  <span className="text-[#9EE8C6]">{r.toStatus}</span> · <em>{r.reason}</em>
                </span>
                <StatusPill tone="amber">{r.status}</StatusPill>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Search + History Table */}
      <GlassCard padding="none" className="overflow-hidden">
        <div className="p-4 border-b theme-border flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter subject, code or topic..."
              className="w-full h-9 pl-9 pr-3 rounded-xl glass-input text-xs"
            />
          </div>
          <StatusPill tone="neutral">{(endpoints.isApiMode() ? filteredApi.length : filtered.length)} Lecture(s)</StatusPill>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="theme-table-head uppercase text-[10px] tracking-wider border-b theme-border">
              <tr>
                <th className="px-4 py-3">Date, Subject &amp; Class</th>
                <th className="px-4 py-3">Topic Covered</th>
                <th className="px-4 py-3">Counts (P/A/DL)</th>
                <th className="px-4 py-3">48h Lock Window</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y theme-border">
              {endpoints.isApiMode() ? (
                filteredApi.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center theme-text-muted">
                      No attendance sessions recorded yet.
                    </td>
                  </tr>
                ) : (
                  filteredApi.map((s) => {
                    const lock = formatLockCountdown(s.markedAt, 48);
                    const locked = s.isLocked || lock.isLocked;
                    return (
                      <tr key={s.id} className="theme-table-row">
                        <td className="px-4 py-3">
                          <div className="font-semibold theme-text">{s.subjectName}</div>
                          <div className="text-[11px] font-mono theme-gold">
                            {s.date} · {s.subjectCode} · {s.cohortLabel} {s.batch ? `(${s.batch})` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3 theme-text-soft max-w-xs">{s.topicCovered || '—'}</td>
                        <td className="px-4 py-3 tabular-nums font-medium">
                          <span className="text-[#9EE8C6]">{s.presentCount}P</span> ·{' '}
                          <span className="text-[#FCA5A5]">{s.absentCount}A</span> ·{' '}
                          <span className="text-[#FCD48B]">{s.dutyLeaveCount}DL</span>
                        </td>
                        <td className="px-4 py-3">
                          {locked ? (
                            <StatusPill tone="red">
                              <Lock className="w-3 h-3" /> Locked
                            </StatusPill>
                          ) : (
                            <StatusPill tone={lock.urgent ? 'amber' : 'green'}>
                              <Clock className="w-3 h-3" /> {lock.label}
                            </StatusPill>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <GlassButton
                            variant="gold"
                            size="sm"
                            icon={<Eye className="w-3.5 h-3.5" />}
                            onClick={() => void openEntriesModal(s)}
                          >
                            Students ({s.presentCount + s.absentCount + s.dutyLeaveCount})
                          </GlassButton>
                        </td>
                      </tr>
                    );
                  })
                )
              ) : (
                filtered.map((s) => {
                const lock = formatLockCountdown(s.markedAt, 48);
                const vals = Object.values(s.entries);
                const p = vals.filter((v) => v === 'Present').length;
                const a = vals.filter((v) => v === 'Absent').length;
                const dl = vals.filter((v) => v === 'Duty Leave').length;
                return (
                  <tr key={s.id} className="theme-table-row">
                    <td className="px-4 py-3">
                      <div className="font-semibold theme-text">{s.subjectName}</div>
                      <div className="text-[11px] font-mono theme-gold">
                        {s.date} · {s.subjectCode} · {s.batch || 'All Batches'}
                      </div>
                    </td>
                    <td className="px-4 py-3 theme-text-soft max-w-xs">{s.topicCovered}</td>
                    <td className="px-4 py-3 tabular-nums font-medium">
                      <span className="text-[#9EE8C6]">{p}P</span> ·{' '}
                      <span className="text-[#FCA5A5]">{a}A</span> ·{' '}
                      <span className="text-[#FCD48B]">{dl}DL</span>
                    </td>
                    <td className="px-4 py-3">
                      {lock.isLocked ? (
                        <StatusPill tone="red">
                          <Lock className="w-3 h-3" /> Locked
                        </StatusPill>
                      ) : (
                        <StatusPill tone={lock.urgent ? 'amber' : 'green'}>
                          <Clock className="w-3 h-3" /> {lock.label}
                        </StatusPill>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <GlassButton
                        variant={lock.isLocked ? 'gold' : 'ghost'}
                        size="sm"
                        icon={lock.isLocked ? <Lock className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                        onClick={() => openEditor(s)}
                      >
                        {lock.isLocked ? 'Request Edit' : 'Edit'}
                      </GlassButton>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Per-Student Session Breakdown Modal */}
      <GlassModal
        open={Boolean(entriesModalSess)}
        onClose={() => setEntriesModalSess(null)}
        title={entriesModalSess?.title || 'Session Attendance'}
        subtitle={entriesModalSess ? `${entriesModalSess.cohortLabel} · ${entriesModalSess.date}` : ''}
        size="lg"
        footer={
          <GlassButton variant="gold" size="sm" onClick={() => setEntriesModalSess(null)}>
            Close
          </GlassButton>
        }
      >
        <div className="max-h-[60vh] overflow-y-auto text-xs">
          {entriesLoading ? (
            <div className="py-8 text-center theme-text-muted">Loading student attendance entries…</div>
          ) : entriesRows.length === 0 ? (
            <div className="py-8 text-center theme-text-muted">No student entries found for this session.</div>
          ) : (
            <table className="w-full text-left">
              <thead className="theme-table-head uppercase text-[10px] border-b theme-border">
                <tr>
                  <th className="px-3 py-2">Roll No</th>
                  <th className="px-3 py-2">Student Name</th>
                  <th className="px-3 py-2">PRN</th>
                  <th className="px-3 py-2">Batch</th>
                  <th className="px-3 py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y theme-border">
                {entriesRows.map((row) => (
                  <tr key={row.studentId} className="theme-table-row">
                    <td className="px-3 py-2 font-mono font-semibold theme-gold">{row.rollNo}</td>
                    <td className="px-3 py-2 font-medium theme-text">{row.fullName}</td>
                    <td className="px-3 py-2 font-mono text-[11px] theme-text-muted">{row.collegePrn}</td>
                    <td className="px-3 py-2 theme-text-soft">{row.batch || '—'}</td>
                    <td className="px-3 py-2 text-right">
                      <StatusPill
                        tone={row.status === 'Present' ? 'green' : row.status === 'Absent' ? 'red' : 'amber'}
                      >
                        {row.status}
                      </StatusPill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </GlassModal>

      {/* Edit / Post-Lock Escalation Modal */}
      <GlassModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={
          editing && formatLockCountdown(editing.markedAt, 48).isLocked
            ? 'Submit Post-Lock Edit Request (To HOD)'
            : 'Inline Attendance Correction (Audited)'
        }
        subtitle={editing ? `${editing.subjectName} · ${editing.date}` : ''}
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setEditing(null)}>Cancel</GlassButton>
            <GlassButton variant="primary" size="sm" onClick={handleSaveEdit}>
              {editing && formatLockCountdown(editing.markedAt, 48).isLocked ? 'Route to HOD' : 'Save Correction'}
            </GlassButton>
          </>
        }
      >
        {editing && (
          <div className="space-y-3 text-xs">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Student</label>
              <select
                value={targetStudentId}
                onChange={(e) => setTargetStudentId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl glass-input text-xs"
              >
                {Object.keys(editing.entries).map((sid) => {
                  const st = PHASE2_ROSTER.find((r) => r.id === sid);
                  return (
                    <option key={sid} value={sid}>
                      {st ? `${st.rollNo} — ${st.name}` : sid} (Current: {editing.entries[sid]})
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">New Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as AttendanceMark)}
                className="w-full h-10 px-3 rounded-xl glass-input text-xs"
              >
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
                <option value="Duty Leave">Duty Leave</option>
              </select>
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Mandatory Audit Reason</label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Explain exact reason for modifying this record..."
                className="w-full p-3 rounded-xl glass-input text-xs"
              />
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
