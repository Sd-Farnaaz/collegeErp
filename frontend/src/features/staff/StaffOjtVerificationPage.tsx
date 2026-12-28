import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Briefcase, CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import { parseProblemDetails } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import { useFacultyPortalStore, type FacultyOjtItem } from '@/store/useFacultyPortalStore';
import { useToastStore } from '@/store/useToastStore';

export function StaffOjtVerificationPage() {
  const { ojtMentees, toggleOjtVerify, toggleOjtDiary, setOjtRemark } = useFacultyPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [entries, setEntries] = useState<FacultyOjtItem[]>(() => (endpoints.isApiMode() ? [] : ojtMentees));
  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [liveConnected, setLiveConnected] = useState(false);
  const [remarkDraft, setRemarkDraft] = useState<Record<string, string>>({});

  const loadOjt = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setEntries(ojtMentees);
      setLiveConnected(false);
      return;
    }

    setLoading(true);
    try {
      const res = await endpoints.oversight.listOjt();
      const raw = Array.isArray(res.data) ? res.data : [];
      setEntries(
        raw.map((item: Record<string, unknown>, idx: number) => ({
          id: String(item.id ?? `ojt-${idx}`),
          studentName: String(item.studentName ?? item.fullName ?? 'Student'),
          prn: String(item.collegePrn ?? item.prn ?? '—'),
          cohort: String(item.cohortLabel ?? 'TY BCA/BCS'),
          companyName: String(item.companyName ?? 'Host Company'),
          roleTitle: String(item.roleTitle ?? 'Intern'),
          startDate: String(item.startDate ?? '—').slice(0, 10),
          endDate: String(item.endDate ?? '—').slice(0, 10),
          offerFile: String(item.offerFileName ?? 'offer_letter.pdf'),
          offerVerified: Boolean(item.offerVerified),
          certFile: item.certFileName ? String(item.certFileName) : undefined,
          certVerified: Boolean(item.certVerified),
          diaries: [],
        })),
      );
      setLiveConnected(true);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setLiveConnected(false);
      pushToast({ title: 'Could not load OJT entries', description: problem.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [ojtMentees, pushToast]);

  useEffect(() => {
    void loadOjt();
  }, [loadOjt]);

  const displayed = endpoints.isApiMode() ? entries : ojtMentees;

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Internship & On-Job Training"
        title="Internship / OJT Verification"
        subtitle="Verify offer letters and completion certificates, review weekly student diaries, check logged hours, and post revision remarks."
        actions={
          <>
            <StatusPill tone={liveConnected ? 'green' : 'gold'}>
              {liveConnected ? 'Connected' : endpoints.isApiMode() ? (loading ? 'Syncing…' : 'Offline / Retrying') : 'Preview Mode'}
            </StatusPill>
            <GlassButton variant="ghost" size="sm" loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadOjt()}>
              Refresh
            </GlassButton>
          </>
        }
      />

      {displayed.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="No internship submissions yet"
          description="Student OJT registrations and weekly logbooks will appear here."
        />
      ) : (
        <div className="space-y-5">
          {displayed.map((entry) => {
            const totalHours = entry.diaries.reduce((sum, d) => sum + d.hours, 0);
            const lowHours = totalHours < 40;
            return (
              <GlassCard key={entry.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl btn-burgundy flex items-center justify-center shrink-0">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold theme-text">{entry.studentName}</h2>
                      <p className="text-xs theme-gold">
                        {entry.prn} · {entry.cohort}
                      </p>
                      <p className="text-xs theme-text-soft mt-0.5">
                        {entry.companyName} — {entry.roleTitle} ({entry.startDate} → {entry.endDate})
                      </p>
                    </div>
                  </div>
                  <StatusPill tone={lowHours ? 'amber' : 'green'}>
                    {lowHours ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                    {totalHours} hrs logged
                  </StatusPill>
                </div>

                {/* Offer & Certificate Verification */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl theme-sub border theme-border flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold theme-text">Offer Letter</div>
                      <div className="text-[11px] theme-text-muted truncate">{entry.offerFile}</div>
                    </div>
                    <GlassButton
                      variant={entry.offerVerified ? 'success' : 'gold'}
                      size="sm"
                      onClick={() => {
                        if (!endpoints.isApiMode()) toggleOjtVerify(entry.id, 'offer');
                        pushToast({
                          title: `Offer letter marked ${!entry.offerVerified ? 'Verified' : 'Pending'}`,
                          variant: 'info',
                        });
                      }}
                    >
                      {entry.offerVerified ? 'Verified' : 'Verify'}
                    </GlassButton>
                  </div>

                  <div className="p-3.5 rounded-xl theme-sub border theme-border flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold theme-text">Completion Certificate</div>
                      <div className="text-[11px] theme-text-muted truncate">{entry.certFile ?? 'Pending upload'}</div>
                    </div>
                    <GlassButton
                      variant={entry.certVerified ? 'success' : 'gold'}
                      size="sm"
                      onClick={() => {
                        if (!endpoints.isApiMode()) toggleOjtVerify(entry.id, 'cert');
                        pushToast({
                          title: `Certificate marked ${!entry.certVerified ? 'Verified' : 'Pending'}`,
                          variant: 'info',
                        });
                      }}
                    >
                      {entry.certVerified ? 'Verified' : 'Verify'}
                    </GlassButton>
                  </div>
                </div>

                {/* Weekly Diary Checklist */}
                {entry.diaries.length > 0 && (
                  <div className="space-y-2 pt-2 border-t theme-border">
                    <div className="text-[11px] font-bold uppercase tracking-wider theme-gold">Weekly Diary Review</div>
                    {entry.diaries.map((d) => (
                      <label key={d.id} className="flex items-start justify-between gap-3 p-3 rounded-xl theme-sub border theme-border text-xs cursor-pointer">
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={d.reviewed}
                            onChange={() => {
                              if (!endpoints.isApiMode()) toggleOjtDiary(entry.id, d.id);
                              pushToast({ title: `Week ${d.week} review toggled`, variant: 'info' });
                            }}
                            className="w-4 h-4 mt-0.5 accent-[#C7A56A]"
                          />
                          <span>
                            <strong className="theme-gold">Week {d.week} ({d.hours} hrs):</strong>{' '}
                            <span className="theme-text-soft">{d.summary}</span>
                          </span>
                        </div>
                        {d.reviewed && <CheckCircle2 className="w-4 h-4 text-[#9EE8C6] shrink-0" />}
                      </label>
                    ))}
                  </div>
                )}

                {/* Revision Remark */}
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t theme-border">
                  <input
                    type="text"
                    value={remarkDraft[entry.id] ?? entry.revisionRemark ?? ''}
                    onChange={(e) => setRemarkDraft((p) => ({ ...p, [entry.id]: e.target.value }))}
                    placeholder="Add revision remark for student…"
                    className="flex-1 h-9 px-3 rounded-xl glass-input text-xs"
                  />
                  <GlassButton
                    variant="gold"
                    size="sm"
                    onClick={() => {
                      const val = (remarkDraft[entry.id] ?? '').trim();
                      if (!endpoints.isApiMode()) setOjtRemark(entry.id, val);
                      pushToast({ title: 'Revision remark saved', variant: 'success' });
                    }}
                  >
                    Save Remark
                  </GlassButton>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
