import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Rocket, Search, Users } from 'lucide-react';
import { endpoints } from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassCard, GlassModal, KpiTile, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

const STOPWORDS = new Set(['a', 'an', 'the', 'of', 'for', 'and', 'in', 'to', 'using', 'based', 'with', 'on', 'web', 'app', 'system']);

function tokenize(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 1 && !STOPWORDS.has(t)),
  );
}

function jaccardSimilarity(a: string, b: string): number {
  const sa = tokenize(a);
  const sb = tokenize(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  for (const w of sa) if (sb.has(w)) inter += 1;
  const union = sa.size + sb.size - inter;
  return union === 0 ? 0 : Math.round((inter / union) * 100);
}

const ARCHIVED_TITLES = [
  { year: '2025-26', title: 'Online College Attendance Management System' },
  { year: '2024-25', title: 'Smart Campus Library Book Tracking System' },
  { year: '2023-24', title: 'Hospital Appointment Booking Portal' },
  { year: '2025-26', title: 'AI Chatbot for Student Helpdesk Queries' },
];

interface FypGroup {
  id: string;
  groupCode: string;
  title: string;
  programme: 'BCA' | 'BCS';
  guideName: string;
  membersCount: number;
  milestones: [number, number, number, number, number]; // SRS, ER, Dev, Report, Viva (0=pending, 1=prog, 2=done)
  vivaDate?: string;
}

const INITIAL_GROUPS: FypGroup[] = [
  { id: 'g-1', groupCode: 'GRP-01', title: 'Online College Attendance Management Portal', programme: 'BCA', guideName: 'Khan Ansar', membersCount: 3, milestones: [2, 2, 1, 0, 0] },
  { id: 'g-2', groupCode: 'GRP-02', title: 'Blockchain Academic Certificate Verifier', programme: 'BCS', guideName: 'Amer Syed', membersCount: 4, milestones: [2, 2, 2, 1, 0], vivaDate: '2027-02-18' },
  { id: 'g-3', groupCode: 'GRP-03', title: 'Smart Library Seat Booking System', programme: 'BCA', guideName: 'Naseema Kausar', membersCount: 3, milestones: [2, 1, 1, 0, 0] },
  { id: 'g-4', groupCode: 'GRP-04', title: 'Aurangabad Heritage Tourism Guide App', programme: 'BCS', guideName: 'Khan Irfan Illahi', membersCount: 3, milestones: [2, 2, 1, 1, 0] },
  { id: 'g-5', groupCode: 'GRP-05', title: 'AI Chatbot for Student Helpdesk Support', programme: 'BCA', guideName: 'Khan Ansar', membersCount: 2, milestones: [1, 1, 0, 0, 0] },
];

const OJT_RECORDS = [
  { student: 'Aadil Khan', company: 'TechNova Solutions, Pune', mode: 'Hybrid', hours: 140, status: 'Verified' as const },
  { student: 'Zoya Fatima Quadri', company: 'InfoPeak Labs, Chh. Sambhajinagar', mode: 'On-site', hours: 112, status: 'Pending' as const },
  { student: 'Rohit Sanjay Patil', company: 'CloudScale Systems', mode: 'Remote', hours: 96, status: 'Pending' as const },
];

/**
 * HD-09 — Final-Year Project (FYP) & OJT Oversight
 * Real Jaccard ≥70% duplicate-title screening, guide cap balancer, milestone heatmap & viva scheduler!
 */
export function HodOversightPage() {
  const faculty = useErpStore((s) => s.db.faculty);
  const pushToast = useToastStore((s) => s.pushToast);

  const [groups, setGroups] = useState<FypGroup[]>(() => (endpoints.isApiMode() ? [] : INITIAL_GROUPS));

  useEffect(() => {
    if (!endpoints.isApiMode()) return;
    void endpoints.oversight
      .listFypGroups()
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setGroups(
          list.map((g: Record<string, unknown>, idx: number) => ({
            id: String(g.id ?? `fyp-${idx}`),
            groupCode: String(g.code ?? g.groupCode ?? `GRP-${String(idx + 1).padStart(2, '0')}`),
            title: String(g.title ?? 'Project Proposal'),
            programme: String(g.cohortLabel ?? '').toUpperCase().includes('BCS') ? 'BCS' : 'BCA',
            guideName: String(g.guideName ?? 'Assigned Guide'),
            membersCount: Array.isArray(g.members) ? g.members.length : Number(g.membersCount ?? 3),
            milestones: [1, 0, 0, 0, 0] as [number, number, number, number, number],
            vivaDate: g.vivaDate ? String(g.vivaDate) : undefined,
          })),
        );
      })
      .catch(() => undefined);
  }, []);
  const [testTitle, setTestTitle] = useState('');
  const [vivaGroup, setVivaGroup] = useState<FypGroup | null>(null);
  const [vivaDate, setVivaDate] = useState('2027-02-22');
  const MAX_GROUPS_PER_GUIDE = 5;

  // Compute max Jaccard match against 3-year archive for each active group
  const enriched = useMemo(
    () =>
      groups.map((g) => {
        let bestPct = 0;
        let bestMatch = ARCHIVED_TITLES[0];
        for (const arch of ARCHIVED_TITLES) {
          const pct = jaccardSimilarity(g.title, arch.title);
          if (pct > bestPct) {
            bestPct = pct;
            bestMatch = arch;
          }
        }
        return { ...g, bestPct, bestMatch, isDupe: bestPct >= 70 };
      }),
    [groups],
  );

  // Live title tester
  const liveTest = useMemo(() => {
    if (testTitle.trim().length < 4) return null;
    let bestPct = 0;
    let bestMatch = ARCHIVED_TITLES[0];
    for (const arch of ARCHIVED_TITLES) {
      const pct = jaccardSimilarity(testTitle, arch.title);
      if (pct > bestPct) {
        bestPct = pct;
        bestMatch = arch;
      }
    }
    return { bestPct, bestMatch, isDupe: bestPct >= 70 };
  }, [testTitle]);

  const guideCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of faculty) map.set(f.name, 0);
    for (const g of groups) map.set(g.guideName, (map.get(g.guideName) || 0) + 1);
    return map;
  }, [faculty, groups]);

  const dupeCount = enriched.filter((e) => e.isDupe).length;

  return (
    <div className="space-y-5">
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img src="/images/hod-campus.jpg" alt="Heritage Campus" className="absolute inset-0 w-full h-full object-cover opacity-26" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">
              FYP &amp; OJT Governance
            </div>
            <h1 className="text-2xl font-bold theme-text">FYP &amp; OJT Departmental Oversight</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Automated Jaccard ≥70% duplicate-title screening, guide cap balancer, milestone heatmap &amp; viva scheduling.
            </p>
          </div>
          <StatusPill tone={dupeCount > 0 ? 'amber' : 'green'}>
            {dupeCount} Flagged ≥70% Match
          </StatusPill>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile value={groups.length} label="Active FYP Teams" hint="TY BCA & BCS Capstones" icon={<Rocket className="w-4 h-4" />} />
        <KpiTile value={dupeCount} label="Similarity Alerts (≥70%)" hint="Against 3-yr archive" icon={<AlertTriangle className="w-4 h-4" />} variant={dupeCount > 0 ? 'warn' : 'default'} />
        <KpiTile value={MAX_GROUPS_PER_GUIDE} label="Guide Cap / Faculty" hint="Dept balance limit" icon={<Users className="w-4 h-4" />} variant="gold" />
        <KpiTile value={OJT_RECORDS.length} label="OJT / Internships" hint={`${OJT_RECORDS.filter((o) => o.status === 'Verified').length} verified`} icon={<CheckCircle2 className="w-4 h-4" />} />
      </div>

      {/* Live Duplicate Title Checker Tool */}
      <GlassCard variant="gold" className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold theme-text">
          <Search className="w-4 h-4 theme-gold" /> Live Jaccard Title Screening Tool (Test Any Proposed Synopsis)
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={testTitle}
            onChange={(e) => setTestTitle(e.target.value)}
            placeholder="Try typing: Online College Attendance Management System"
            className="flex-1 h-10 px-4 rounded-xl glass-input text-xs"
          />
          {liveTest && (
            <StatusPill tone={liveTest.isDupe ? 'red' : liveTest.bestPct >= 45 ? 'amber' : 'green'} className="h-10 px-4">
              {liveTest.bestPct}% Match {liveTest.isDupe ? '· DUPLICATE ALERT' : '· Unique'}
            </StatusPill>
          )}
        </div>
        {liveTest && (
          <div className="text-[11px] theme-text-soft">
            Closest archived title ({liveTest.bestMatch.year}): <strong>“{liveTest.bestMatch.title}”</strong>
          </div>
        )}
      </GlassCard>

      {/* Active Projects & Milestone Heatmap */}
      <GlassCard padding="none" className="overflow-hidden">
        <div className="px-4 py-3 border-b theme-border theme-table-head flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider">FYP Registry &amp; Milestone Heatmap</h2>
          <span className="text-[10px] theme-text-muted">SRS · ER · Dev · Report · Viva</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-black/25 theme-text-muted uppercase text-[10px] tracking-wider border-b theme-border">
              <tr>
                <th className="px-4 py-3">Group / Title</th>
                <th className="px-4 py-3">Guide</th>
                <th className="px-4 py-3">Jaccard Check</th>
                <th className="px-4 py-3">Milestones</th>
                <th className="px-4 py-3 text-right">Viva Slot</th>
              </tr>
            </thead>
            <tbody className="divide-y theme-border">
              {enriched.map((g) => (
                <tr key={g.id} className={g.isDupe ? 'bg-status-amber/10' : 'theme-table-row'}>
                  <td className="px-4 py-3 max-w-xs">
                    <div className="font-mono text-[10px] theme-gold font-bold">
                      {g.groupCode} · {g.programme} ({g.membersCount} students)
                    </div>
                    <div className="font-semibold theme-text mt-0.5">{g.title}</div>
                  </td>
                  <td className="px-4 py-3 theme-text-soft">{g.guideName}</td>
                  <td className="px-4 py-3">
                    <StatusPill tone={g.isDupe ? 'red' : g.bestPct >= 45 ? 'amber' : 'green'}>
                      {g.bestPct}% {g.isDupe ? 'Flagged' : 'Clean'}
                    </StatusPill>
                    <div className="text-[10px] theme-text-muted mt-0.5 truncate max-w-[170px]">
                      vs {g.bestMatch.year}: {g.bestMatch.title}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      {g.milestones.map((m, idx) => (
                        <div
                          key={idx}
                          title={['SRS', 'ER', 'Dev', 'Report', 'Viva'][idx]}
                          className={cn(
                            'w-5 h-5 rounded-md text-[8px] font-bold flex items-center justify-center',
                            m === 2
                              ? 'bg-[#39745B] text-white'
                              : m === 1
                                ? 'bg-[#C7A56A] text-[#171416]'
                                : 'bg-white/10 theme-text-muted',
                          )}
                        >
                          {['S', 'E', 'D', 'R', 'V'][idx]}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {g.vivaDate ? (
                      <StatusPill tone="green">{g.vivaDate}</StatusPill>
                    ) : (
                      <GlassButton
                        variant="ghost"
                        size="sm"
                        icon={<Plus className="w-3 h-3" />}
                        onClick={() => setVivaGroup(g)}
                      >
                        Schedule
                      </GlassButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Guide Cap Balancer + OJT Summary */}
      <div className="grid lg:grid-cols-12 gap-4">
        <GlassCard className="lg:col-span-6 space-y-3">
          <h2 className="text-sm font-semibold theme-text">Guide Allocation Cap (Max {MAX_GROUPS_PER_GUIDE} Groups)</h2>
          {faculty.slice(0, 5).map((f) => {
            const count = guideCounts.get(f.name) || 0;
            const pct = (count / MAX_GROUPS_PER_GUIDE) * 100;
            return (
              <div key={f.id}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="theme-text font-medium">{f.name}</span>
                  <span className="font-mono theme-gold">{count} / {MAX_GROUPS_PER_GUIDE} groups</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full bg-[#C7A56A]" style={{ width: `${Math.min(100, pct)}%` }} />
                </div>
              </div>
            );
          })}
        </GlassCard>

        <GlassCard className="lg:col-span-6 space-y-3">
          <h2 className="text-sm font-semibold theme-text">Internship / OJT Oversight</h2>
          <div className="space-y-2.5">
            {OJT_RECORDS.map((o) => (
              <div key={o.student} className="rounded-xl theme-sub border theme-border p-3 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-semibold theme-text">{o.student}</div>
                  <div className="text-[11px] theme-text-muted">{o.company} · {o.mode} · {o.hours} hrs</div>
                </div>
                <StatusPill tone={o.status === 'Verified' ? 'green' : 'amber'}>{o.status}</StatusPill>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      <GlassModal
        open={Boolean(vivaGroup)}
        onClose={() => setVivaGroup(null)}
        title={`Schedule Viva — ${vivaGroup?.groupCode || ''}`}
        subtitle={vivaGroup?.title}
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setVivaGroup(null)}>Cancel</GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              onClick={() => {
                if (!vivaGroup) return;
                setGroups((prev) => prev.map((x) => (x.id === vivaGroup.id ? { ...x, vivaDate } : x)));
                setVivaGroup(null);
                pushToast({ title: `Viva scheduled for ${vivaDate}`, variant: 'success' });
              }}
            >
              Confirm Viva Date
            </GlassButton>
          </>
        }
      >
        <input
          type="date"
          value={vivaDate}
          onChange={(e) => setVivaDate(e.target.value)}
          className="w-full h-10 px-3 rounded-xl glass-input text-xs"
        />
      </GlassModal>
    </div>
  );
}
