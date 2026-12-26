import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Lock,
  Save,
  Search,
  Users,
} from 'lucide-react';
import { endpoints } from '@/services/endpoints';
import { useAuthStore } from '@/store/useAuthStore';
import { useErpStore } from '@/store/useErpStore';
import { PHASE2_ROSTER, usePhase2Store } from '@/store/usePhase2Store';
import { useToastStore } from '@/store/useToastStore';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import {
  deleteAttendanceDraft,
  getAttendanceDraft,
  saveAttendanceDraft,
} from '@/services/offlineDb';
import type { AttendanceMark } from '@/utils/attendanceMath';
import { GlassButton, GlassCard, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

/**
 * SF-05 — 35-Second Smart Lecture Attendance Marking (Matches Showcase PDF Sheet 9 strictly!)
 * Features: default-all-Present, locked approved DL pre-fill, Roll No search, Copy Previous Lecture,
 * mandatory Unit/Topic gate, AND real IndexedDB offline draft persistence!
 */
export function StaffAttendancePage() {
  const user = useAuthStore((s) => s.user);
  const dbStudents = useErpStore((s) => s.db.students);
  const { sessions, submitAttendanceSession } = usePhase2Store();
  const pushToast = useToastStore((s) => s.pushToast);
  const online = useOnlineStatus();

  const [subjectCode, setSubjectCode] = useState('BCA-302');
  const [lectureType, setLectureType] = useState<'Theory' | 'Practical'>('Theory');
  const [batch, setBatch] = useState<'P1' | 'P2' | 'ALL'>('P1');
  const [unitNumber, setUnitNumber] = useState(3);
  const [topicCovered, setTopicCovered] = useState('Unit 3: Multithreading & Exception Handling');
  const [room, setRoom] = useState('Room 402 - Main Block');
  const [search, setSearch] = useState('');
  const [quickRolls, setQuickRolls] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [filterMode, setFilterMode] = useState<'All' | AttendanceMark>('All');
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const roster = useMemo(() => {
    const source =
      dbStudents.length > 0 || endpoints.isApiMode()
        ? dbStudents.map((st) => ({
            id: st.id,
            rollNo: st.rollNo,
            prn: st.prn,
            name: st.name,
            programme: st.programme,
            semester: st.semester,
            division: st.division,
            batch: st.batch,
            defaultDlLocked: false,
          }))
        : PHASE2_ROSTER;
    return source.filter((s) => {
      if (batch !== 'ALL' && s.batch !== batch) return false;
      if (classFilter !== 'ALL') {
        const yr = s.semester <= 2 ? 'FY' : s.semester <= 4 ? 'SY' : 'TY';
        const clsKey = `${s.programme}-${yr}`;
        if (clsKey !== classFilter) return false;
      }
      return true;
    });
  }, [dbStudents, batch, classFilter]);

  const draftKey = `draft_${subjectCode}_${batch}`;

  const [entries, setEntries] = useState<Record<string, AttendanceMark>>({});

  useEffect(() => {
    setEntries((prev) => {
      const next = { ...prev };
      for (const s of roster) {
        if (!next[s.id]) {
          next[s.id] = s.defaultDlLocked ? 'Duty Leave' : 'Present';
        }
      }
      return next;
    });
  }, [roster]);

  // Load any saved IndexedDB draft when subject/batch changes
  useEffect(() => {
    let active = true;
    void getAttendanceDraft(draftKey).then((draft) => {
      if (!active || !draft) return;
      setEntries((prev) => ({ ...prev, ...draft.entries }));
      if (draft.topicCovered) setTopicCovered(draft.topicCovered);
      setUnitNumber(draft.unitNumber);
      setDraftSavedAt(new Date(draft.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    });
    return () => {
      active = false;
    };
  }, [draftKey]);

  const lockedDlIds = useMemo(
    () => roster.filter((r) => r.defaultDlLocked).map((r) => r.id),
    [roster],
  );

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let dl = 0;
    for (const s of roster) {
      const st = entries[s.id] || 'Present';
      if (st === 'Present') present += 1;
      else if (st === 'Absent') absent += 1;
      else dl += 1;
    }
    return { total: roster.length, present, absent, dl };
  }, [roster, entries]);

  const filteredRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roster.filter((s) => {
      const st = entries[s.id] || 'Present';
      if (filterMode !== 'All' && st !== filterMode) return false;
      if (!q) return true;
      return s.rollNo.includes(q) || s.name.toLowerCase().includes(q) || s.prn.toLowerCase().includes(q);
    });
  }, [roster, entries, search, filterMode]);

  const handleSetMark = (studentId: string, mark: AttendanceMark) => {
    if (lockedDlIds.includes(studentId)) {
      pushToast({
        title: 'Approved Duty Leave is Locked',
        description: 'Linked to HOD-approved slip MACA/CS/26-27/DL/0042.',
        variant: 'warning',
      });
      return;
    }
    setEntries((prev) => ({ ...prev, [studentId]: mark }));
  };

  const handleMarkAllPresent = () => {
    setEntries((prev) => {
      const next = { ...prev };
      for (const s of roster) {
        if (!lockedDlIds.includes(s.id)) next[s.id] = 'Present';
      }
      return next;
    });
    pushToast({ title: 'All unlocked students set to Present', variant: 'info' });
  };

  const handleApplyQuickRolls = () => {
    const tokens = quickRolls
      .split(/[\s,;]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const presentSet = new Set<string>();
    for (const tok of tokens) {
      const rangeMatch = tok.match(/^(\d+)-(\d+)$/);
      if (rangeMatch) {
        const a = Number(rangeMatch[1]);
        const b = Number(rangeMatch[2]);
        if (a <= b && b - a <= 200) {
          for (let i = a; i <= b; i += 1) presentSet.add(String(i));
        }
      } else {
        presentSet.add(tok.replace(/^0+/, '') || '0');
        presentSet.add(tok);
      }
    }
    let matched = 0;
    setEntries((prev) => {
      const next = { ...prev };
      for (const s of roster) {
        if (lockedDlIds.includes(s.id)) continue;
        const norm = s.rollNo.trim().replace(/^0+/, '') || '0';
        const isPresent = presentSet.has(s.rollNo.trim()) || presentSet.has(norm);
        next[s.id] = isPresent ? 'Present' : 'Absent';
        if (isPresent) matched += 1;
      }
      return next;
    });
    pushToast({
      title: `Quick Roll Applied (${matched} Present)`,
      description: `${matched} matched roll no(s) marked Present; remaining marked Absent.`,
      variant: 'success',
    });
  };

  const handleCopyLastLecture = () => {
    const prev = sessions.find((s) => s.subjectCode === subjectCode) || sessions[0];
    if (!prev) return;
    setEntries((cur) => {
      const next = { ...cur };
      for (const s of roster) {
        if (lockedDlIds.includes(s.id)) continue;
        if (prev.entries[s.id]) next[s.id] = prev.entries[s.id];
      }
      return next;
    });
    pushToast({
      title: 'Copied Previous Lecture Roll Call',
      description: `Loaded marks from ${prev.date} (${prev.topicCovered}). Review & submit!`,
      variant: 'info',
    });
  };

  const handleSaveDraft = async () => {
    const savedAt = new Date().toISOString();
    await saveAttendanceDraft({
      key: draftKey,
      slotId: subjectCode,
      date: new Date().toISOString().slice(0, 10),
      unitNumber,
      topicCovered,
      entries,
      savedAt,
      synced: false,
    });
    const label = new Date(savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setDraftSavedAt(label);
    pushToast({
      title: 'Saved to IndexedDB Offline Vault',
      description: 'Draft stays safe even if classroom Wi-Fi disconnects.',
      variant: 'success',
    });
  };

  const handleSubmit = async () => {
    if (topicCovered.trim().length < 5) {
      pushToast({
        title: 'Topic Covered is Mandatory',
        description: 'Enter the exact unit/topic taught so SF-03 Teaching Plan auto-syncs.',
        variant: 'warning',
      });
      return;
    }
    setSubmitting(true);
    const scopedEntries: Record<string, AttendanceMark> = {};
    for (const s of roster) scopedEntries[s.id] = entries[s.id] || 'Present';

    submitAttendanceSession({
      slotId: `live-${subjectCode}`,
      date: new Date().toISOString().slice(0, 10),
      subjectId: `sub-${subjectCode.toLowerCase()}`,
      subjectCode,
      subjectName:
        subjectCode === 'BCA-302'
          ? 'Java Programming'
          : subjectCode === 'BCA-301'
            ? 'Data Structures & Algorithms'
            : 'Software Engineering',
      facultyId: user?.facultyId || 'fac-01',
      facultyName: user?.name || 'Khan Ansar',
      programme: 'BCA',
      semester: 5,
      division: 'A',
      batch: batch === 'ALL' ? undefined : batch,
      sessionType: lectureType,
      unitNumber,
      topicCovered: topicCovered.trim(),
      room,
      entries: scopedEntries,
      lockedDlStudentIds: lockedDlIds,
    });
    await deleteAttendanceDraft(draftKey);
    setDraftSavedAt(null);
    setSubmitting(false);

    pushToast({
      title: 'Attendance Submitted & Synced!',
      description: `${counts.present} Present · ${counts.absent} Absent · ${counts.dl} DL — 48h edit window started.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-4">
      {/* Header Banner with crisp Faculty Lab photo */}
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-5 py-4">
        <img
          src="/images/faculty-lab.jpg"
          alt="Smart Lab"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-22"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">
              SF-05 · Fast-Tap Workflow (&lt; 35s)
            </div>
            <h1 className="text-2xl font-bold theme-text">Mark Lecture Attendance</h1>
          </div>
          <StatusPill tone={online ? 'green' : 'amber'}>
            <Database className="w-3 h-3" /> {online ? 'Live + Offline Ready' : 'Offline — Saving to IndexedDB'}
          </StatusPill>
        </div>
      </div>

      {/* Summary Pills — EXACT Showcase Sheet 9 */}
      <div className="grid sm:grid-cols-3 gap-3.5">
        <GlassCard padding="sm" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-burgundy/55 border border-gold/35 flex items-center justify-center text-gold-bright">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <div className="text-base font-bold theme-text tabular-nums">{counts.total} Students</div>
            <div className="text-[11px] theme-text-muted">Total Enrolled in Scope</div>
          </div>
        </GlassCard>

        <GlassCard padding="sm" variant="gold" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gold/20 border border-gold/45 flex items-center justify-center theme-gold">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="text-base font-bold theme-text">48h Edit Window</div>
            <div className="text-[11px] theme-text-muted">Post-lock edits → HOD Audit</div>
          </div>
        </GlassCard>

        <GlassCard padding="sm" className="flex items-center justify-between gap-2">
          <div>
            <div className="text-base font-bold theme-text">{batch === 'ALL' ? 'Whole Div A' : `Batch ${batch}`}</div>
            <div className="text-[11px] theme-text-muted">BCA 3rd Year · Div A</div>
          </div>
          <select
            value={batch}
            onChange={(e) => setBatch(e.target.value as 'P1' | 'P2' | 'ALL')}
            className="h-8 px-2.5 rounded-lg glass-input text-xs"
          >
            <option value="P1">Batch P1</option>
            <option value="P2">Batch P2</option>
            <option value="ALL">Full Div A</option>
          </select>
        </GlassCard>
      </div>

      {/* Main 2-Column Sheet 9 Layout */}
      <div className="grid lg:grid-cols-12 gap-4 items-start">
        {/* Left: Fast-Tap Student Roster */}
        <GlassCard padding="none" className="lg:col-span-8 overflow-hidden">
          <div className="p-4 border-b theme-border flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold theme-text">Fast-Tap Student Roster</h2>
              <div className="flex items-center gap-2 flex-wrap">
                <GlassButton variant="ghost" size="sm" icon={<Copy className="w-3.5 h-3.5" />} onClick={handleCopyLastLecture}>
                  Copy Last Lecture
                </GlassButton>
                <GlassButton variant="success" size="sm" icon={<CheckCircle2 className="w-3.5 h-3.5" />} onClick={handleMarkAllPresent}>
                  Mark All Present
                </GlassButton>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white/5 border theme-border p-2.5">
              <span className="text-[11px] font-semibold theme-gold whitespace-nowrap">Quick Roll Entry:</span>
              <input
                value={quickRolls}
                onChange={(e) => setQuickRolls(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleApplyQuickRolls(); } }}
                placeholder="Type present roll nos e.g. 1, 2, 3, 5-8"
                className="flex-1 min-w-[180px] h-8 px-3 rounded-lg glass-input text-xs font-mono"
              />
              <GlassButton variant="primary" size="sm" onClick={handleApplyQuickRolls}>
                Mark Present (Rest Absent)
              </GlassButton>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="h-8 px-2.5 rounded-lg glass-input text-xs"
              >
                <option value="ALL">All Classes</option>
                <option value="BCA-FY">BCA 1st Year</option>
                <option value="BCA-SY">BCA 2nd Year</option>
                <option value="BCA-TY">BCA 3rd Year</option>
                <option value="BCS-FY">BCS 1st Year</option>
                <option value="BCS-SY">BCS 2nd Year</option>
                <option value="BCS-TY">BCS 3rd Year</option>
              </select>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Roll No / Name..."
                  className="w-full h-8 pl-8 pr-3 rounded-lg glass-input text-xs"
                />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] flex-wrap">
                {(['All', 'Present', 'Absent', 'Duty Leave'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setFilterMode(m)}
                    className={cn(
                      'px-2.5 py-1 rounded-full font-medium cursor-pointer transition',
                      filterMode === m ? 'btn-burgundy' : 'theme-chip theme-text-muted hover:theme-text',
                    )}
                  >
                    {m}
                    {m === 'Present' && ` (${counts.present})`}
                    {m === 'Absent' && ` (${counts.absent})`}
                    {m === 'Duty Leave' && ` (${counts.dl})`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="theme-table-head uppercase text-[10px] tracking-wider border-b theme-border">
                <tr>
                  <th className="px-4 py-2.5">Roll No</th>
                  <th className="px-4 py-2.5">Student Name</th>
                  <th className="px-4 py-2.5">Status Toggle Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y theme-border">
                {filteredRoster.map((stu) => {
                  const mark = entries[stu.id] || 'Present';
                  const isLockedDl = lockedDlIds.includes(stu.id);
                  return (
                    <tr key={stu.id} className="theme-table-row transition">
                      <td className="px-4 py-2.5 font-mono font-bold theme-gold">{stu.rollNo}</td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium theme-text">{stu.name}</div>
                        <div className="text-[10px] font-mono theme-text-muted">{stu.prn} · {stu.batch}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {(['Present', 'Absent', 'Duty Leave'] as const).map((opt) => {
                            const active = mark === opt;
                            const activeCls =
                              opt === 'Present'
                                ? 'bg-[#39745B] text-white border-[#4FA17E]'
                                : opt === 'Absent'
                                  ? 'bg-[#A33A3A] text-white border-[#CA5353]'
                                  : 'bg-[#B77A28] text-white border-[#D99D4A]';
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => handleSetMark(stu.id, opt)}
                                disabled={isLockedDl && opt !== 'Duty Leave'}
                                className={cn(
                                  'h-7 px-2.5 rounded-full text-[11px] font-semibold border transition inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                                  active
                                    ? activeCls
                                    : 'theme-chip theme-text-muted hover:theme-text',
                                )}
                              >
                                {isLockedDl && opt === 'Duty Leave' && <Lock className="w-3 h-3" />}
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlassCard>

        {/* Right: Session Header & Submit Panel */}
        <GlassCard className="lg:col-span-4 space-y-4 sticky top-20">
          <div>
            <h2 className="text-sm font-semibold theme-text">Session Header &amp; Submit</h2>
            <p className="text-[11px] theme-text-muted mt-0.5">{new Date().toDateString()}</p>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Subject</label>
              <select
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value)}
                className="w-full h-9 px-3 rounded-xl glass-input text-xs"
              >
                <option value="BCA-302">Java Programming (BCA-302)</option>
                <option value="BCA-301">Data Structures &amp; Algorithms (BCA-301)</option>
                <option value="BCA-501">Software Engineering (BCA-501)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block theme-text-soft font-medium mb-1">Type</label>
                <select
                  value={lectureType}
                  onChange={(e) => setLectureType(e.target.value as 'Theory' | 'Practical')}
                  className="w-full h-9 px-3 rounded-xl glass-input text-xs"
                >
                  <option value="Theory">Theory</option>
                  <option value="Practical">Practical</option>
                </select>
              </div>
              <div>
                <label className="block theme-text-soft font-medium mb-1">Unit #</label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={unitNumber}
                  onChange={(e) => setUnitNumber(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-xl glass-input text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Unit / Topic Covered *</label>
              <textarea
                rows={2}
                value={topicCovered}
                onChange={(e) => setTopicCovered(e.target.value)}
                placeholder="Required — auto-syncs to Teaching Plan (SF-03)"
                className="w-full p-2.5 rounded-xl glass-input text-xs"
              />
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Classroom / Lab</label>
              <input
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full h-9 px-3 rounded-xl glass-input text-xs"
              />
            </div>
          </div>

          {draftSavedAt && (
            <div className="rounded-xl bg-status-green/15 border border-status-green/40 px-3 py-2 text-[11px] text-[#9EE8C6] flex items-center gap-2">
              <Database className="w-3.5 h-3.5" /> Offline draft saved (Sync: {draftSavedAt})
            </div>
          )}

          {/* Live Tally Strip */}
          <div className="grid grid-cols-4 gap-2 pt-2 border-t theme-border text-center">
            <div>
              <div className="text-lg font-bold tabular-nums theme-text">{counts.total}</div>
              <div className="text-[10px] theme-text-muted">Total</div>
            </div>
            <div>
              <div className="text-lg font-bold tabular-nums text-[#9EE8C6]">{counts.present}</div>
              <div className="text-[10px] theme-text-muted">Present</div>
            </div>
            <div>
              <div className="text-lg font-bold tabular-nums text-[#FCA5A5]">{counts.absent}</div>
              <div className="text-[10px] theme-text-muted">Absent</div>
            </div>
            <div>
              <div className="text-lg font-bold tabular-nums text-[#FCD48B]">{counts.dl}</div>
              <div className="text-[10px] theme-text-muted">DL</div>
            </div>
          </div>

          <div className="flex gap-2">
            <GlassButton
              variant="primary"
              size="lg"
              loading={submitting}
              className="flex-1"
              icon={<CheckCircle2 className="w-4 h-4" />}
              onClick={handleSubmit}
            >
              Submit Attendance
            </GlassButton>
            <GlassButton
              variant="ghost"
              size="lg"
              icon={<Save className="w-4 h-4" />}
              onClick={handleSaveDraft}
              title="Save draft to IndexedDB"
            >
              Draft
            </GlassButton>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
