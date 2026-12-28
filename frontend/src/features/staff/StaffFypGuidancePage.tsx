import { useCallback, useEffect, useState } from 'react';
import { Award, FileText, MessageSquare, RefreshCw, Rocket, Send } from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import { parseProblemDetails } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import { useAuthStore } from '@/store/useAuthStore';
import { useFacultyPortalStore, type FacultyFypTeamItem } from '@/store/useFacultyPortalStore';
import { useToastStore } from '@/store/useToastStore';

export function StaffFypGuidancePage() {
  const user = useAuthStore((s) => s.user);
  const { fypTeams, toggleFypMeeting, addFypFeedback, saveFypViva } = useFacultyPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [teams, setTeams] = useState<FacultyFypTeamItem[]>(() => (endpoints.isApiMode() ? [] : fypTeams));
  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [liveConnected, setLiveConnected] = useState(false);

  const [fbDraft, setFbDraft] = useState<Record<string, string>>({});
  const [scoreDrafts, setScoreDrafts] = useState<
    Record<string, { innovation: number; implementation: number; docs: number; presentation: number }>
  >({});

  const loadTeams = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setTeams(fypTeams);
      setLiveConnected(false);
      return;
    }

    setLoading(true);
    try {
      const res = await endpoints.oversight.listFypGroups();
      const raw = Array.isArray(res.data) ? res.data : [];
      setTeams(
        raw.map((g: Record<string, unknown>, idx: number) => ({
          id: String(g.id ?? `fyp-${idx}`),
          teamCode: String(g.teamCode ?? `FYP-${idx + 1}`),
          title: String(g.title ?? 'Final-Year Project'),
          cohort: String(g.cohortLabel ?? 'TY BCA/BCS'),
          members: Array.isArray(g.memberPrns) ? (g.memberPrns as string[]) : [],
          domain: String(g.domain ?? 'Software Engineering'),
          docs: Array.isArray(g.docs) ? (g.docs as string[]) : ['Synopsis.pdf'],
          meetingsAttended: [true, true, false, false],
          feedback: [],
        })),
      );
      setLiveConnected(true);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setLiveConnected(false);
      pushToast({ title: 'Could not load project teams', description: problem.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [fypTeams, pushToast]);

  useEffect(() => {
    void loadTeams();
  }, [loadTeams]);

  const displayedTeams = endpoints.isApiMode() ? teams : fypTeams;

  const handleSaveViva = async (team: FacultyFypTeamItem) => {
    const score = scoreDrafts[team.id] ?? team.vivaScore ?? { innovation: 20, implementation: 22, docs: 18, presentation: 20 };
    const total = score.innovation + score.implementation + score.docs + score.presentation;
    try {
      if (endpoints.isApiMode()) {
        await endpoints.oversight.scheduleViva(team.id, {
          vivaDate: new Date().toISOString(),
          vivaRoom: 'CS Seminar Room',
          vivaMarks: total,
        });
      } else {
        saveFypViva(team.id, score);
      }
      pushToast({ title: `Viva rubric saved (${total}/100)`, variant: 'success' });
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Final-Year Project Mentorship"
        title="Project Guidance & Viva Rubrics"
        subtitle="Review allocated TY project teams, track guide meetings, share threaded feedback, and record viva rubric marks."
        actions={
          <>
            <StatusPill tone={liveConnected ? 'green' : 'gold'}>
              {liveConnected ? 'Connected' : endpoints.isApiMode() ? (loading ? 'Syncing…' : 'Offline / Retrying') : 'Preview Mode'}
            </StatusPill>
            <GlassButton variant="ghost" size="sm" loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadTeams()}>
              Refresh
            </GlassButton>
          </>
        }
      />

      {displayedTeams.length === 0 ? (
        <EmptyState
          icon={<Rocket className="w-5 h-5" />}
          title="No project teams assigned yet"
          description="Allocated TY BCA & BCS groups will appear here once assigned."
        />
      ) : (
        <div className="space-y-5">
          {displayedTeams.map((team) => {
            const curScore = scoreDrafts[team.id] ?? team.vivaScore ?? { innovation: 20, implementation: 22, docs: 18, presentation: 20 };
            const total = curScore.innovation + curScore.implementation + curScore.docs + curScore.presentation;
            return (
              <GlassCard key={team.id} className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusPill tone="gold"><Rocket className="w-3 h-3" /> {team.teamCode}</StatusPill>
                      <StatusPill tone="neutral">{team.cohort}</StatusPill>
                      <StatusPill tone="neutral">{team.domain}</StatusPill>
                      {team.vivaScore && <StatusPill tone="green"><Award className="w-3 h-3" /> {total}/100</StatusPill>}
                    </div>
                    <h2 className="text-base font-bold theme-text">{team.title}</h2>
                    {team.members.length > 0 && (
                      <p className="text-xs theme-text-muted">Members: {team.members.join(' · ')}</p>
                    )}
                  </div>
                </div>

                {/* Docs & Meeting Attendance */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl theme-sub border theme-border p-3.5 space-y-2 text-xs">
                    <div className="font-bold theme-gold uppercase tracking-wider text-[10px]">Uploaded Documents</div>
                    <div className="flex flex-wrap gap-2">
                      {team.docs.map((doc) => (
                        <StatusPill key={doc} tone="neutral">
                          <FileText className="w-3 h-3 theme-gold" /> {doc}
                        </StatusPill>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl theme-sub border theme-border p-3.5 space-y-2 text-xs">
                    <div className="font-bold theme-gold uppercase tracking-wider text-[10px]">Meeting Attendance Checkpoints</div>
                    <div className="flex flex-wrap gap-3">
                      {team.meetingsAttended.map((checked, idx) => (
                        <label key={idx} className="inline-flex items-center gap-1.5 cursor-pointer theme-text-soft">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              if (!endpoints.isApiMode()) toggleFypMeeting(team.id, idx);
                              pushToast({ title: `Meeting ${idx + 1} updated`, variant: 'info' });
                            }}
                            className="w-4 h-4 accent-[#C7A56A]"
                          />
                          Review {idx + 1}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-3 border-t theme-border">
                  {/* Feedback */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-bold theme-text inline-flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 theme-gold" /> Threaded Mentor Feedback
                    </div>
                    {team.feedback.map((f) => (
                      <div key={f.id} className="p-2.5 rounded-xl bg-burgundy/25 border border-gold/30 text-xs">
                        <div className="flex justify-between text-[10px] mb-1">
                          <strong className="theme-gold">{f.author}</strong>
                          <span className="theme-text-muted">{f.at}</span>
                        </div>
                        <p className="theme-text-soft">{f.text}</p>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={fbDraft[team.id] ?? ''}
                        onChange={(e) => setFbDraft((p) => ({ ...p, [team.id]: e.target.value }))}
                        placeholder="Write guidance feedback…"
                        className="flex-1 h-9 px-3 rounded-xl glass-input text-xs"
                      />
                      <GlassButton
                        variant="gold"
                        size="sm"
                        icon={<Send className="w-3.5 h-3.5" />}
                        onClick={() => {
                          const txt = (fbDraft[team.id] ?? '').trim();
                          if (!txt) return;
                          if (!endpoints.isApiMode()) {
                            addFypFeedback(team.id, user?.name ?? 'Faculty Guide', txt);
                          }
                          setFbDraft((p) => ({ ...p, [team.id]: '' }));
                          pushToast({ title: 'Feedback posted', variant: 'success' });
                        }}
                      >
                        Post
                      </GlassButton>
                    </div>
                  </div>

                  {/* Viva Rubric */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold theme-text">Viva Rubric Evaluation</span>
                      <span className="text-sm font-bold theme-gold tabular-nums">{total} / 100</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      {(
                        [
                          ['innovation', 'Innovation (/25)'],
                          ['implementation', 'Implementation (/25)'],
                          ['docs', 'Documentation (/25)'],
                          ['presentation', 'Presentation (/25)'],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key} className="space-y-1">
                          <span className="text-[11px] theme-text-muted">{label}</span>
                          <input
                            type="number"
                            min={0}
                            max={25}
                            value={curScore[key]}
                            onChange={(e) =>
                              setScoreDrafts((p) => ({
                                ...p,
                                [team.id]: {
                                  ...curScore,
                                  [key]: Math.max(0, Math.min(25, Number(e.target.value) || 0)),
                                },
                              }))
                            }
                            className="w-full h-9 px-3 rounded-xl glass-input tabular-nums"
                          />
                        </label>
                      ))}
                    </div>
                    <GlassButton variant="primary" size="sm" onClick={() => void handleSaveViva(team)}>
                      Save Viva Score
                    </GlassButton>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
