import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, ExternalLink, Plus, RefreshCw, Trash2, Video } from 'lucide-react';
import { endpoints, type BackendCohortDto } from '@/services/endpoints';
import { parseProblemDetails } from '@/services/apiClient';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassCard, SectionHeader, StatusPill, EmptyState } from '@/components/glass';

interface MeetSessionItem {
  id: string;
  title: string;
  details: string;
  meetUrl: string;
  createdAt: string;
}

const MEET_PREFIX = '[MEET] ';

export function StaffMeetingsPage() {
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.pushToast);

  const [sessions, setSessions] = useState<MeetSessionItem[]>([]);
  const [cohorts, setCohorts] = useState<BackendCohortDto[]>([]);
  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [targetCohortId, setTargetCohortId] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [meetUrl, setMeetUrl] = useState('');
  const [notes, setNotes] = useState('');

  const loadMeetings = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [res, cohRes] = await Promise.all([
        endpoints.notices.list(),
        endpoints.structure.getCohorts(),
      ]);
      const cohRows = Array.isArray(cohRes.data) ? cohRes.data.filter((c) => c.isActive) : [];
      setCohorts(cohRows);
      if (cohRows.length > 0) setTargetCohortId((prev) => prev || cohRows[0].id);
      const raw = Array.isArray(res.data) ? res.data : [];
      const meetRows = raw
        .filter((n) => String(n.title ?? '').startsWith(MEET_PREFIX) || String(n.attachmentUrl ?? '').includes('meet.google.com'))
        .map((n) => ({
          id: n.id,
          title: String(n.title).replace(MEET_PREFIX, ''),
          details: `${n.publishedByName ? `By ${n.publishedByName} · ` : ''}${String(n.body ?? '')}`,
          meetUrl: String(n.attachmentUrl ?? ''),
          createdAt: (n.publishedAt || n.createdAt) ? new Date(String(n.publishedAt || n.createdAt)).toLocaleString('en-IN') : 'Recent',
        }));
      setSessions(meetRows);
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: 'Could not load meetings', description: problem.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadMeetings();
  }, [loadMeetings]);

  const handleShareMeet = async (e: FormEvent) => {
    e.preventDefault();
    const cleanUrl = meetUrl.trim();
    if (title.trim().length < 3) {
      pushToast({ title: 'Enter a meeting title', variant: 'error' });
      return;
    }
    if (!/^https:\/\/(meet\.google\.com|zoom\.us|teams\.microsoft\.com)/i.test(cleanUrl)) {
      pushToast({
        title: 'Enter a valid Google Meet link',
        description: 'Link must start with https://meet.google.com/...',
        variant: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      const selectedCoh = cohorts.find((c) => c.id === targetCohortId);
      const cohortLabel = selectedCoh ? `${selectedCoh.programmeCode} ${selectedCoh.year} · Sem ${selectedCoh.semester}` : 'All Classes';
      const bodyParts = [
        `Host: ${user?.name || 'Professor'}`,
        `Class: ${cohortLabel}`,
        dateTime ? `Schedule: ${dateTime}` : '',
        notes.trim() ? `Agenda: ${notes.trim()}` : '',
      ].filter(Boolean);

      await endpoints.notices.create({
        title: `${MEET_PREFIX}${title.trim()}`,
        body: bodyParts.join(' · '),
        category: 'Academic',
        audienceFilterJson: targetCohortId ? JSON.stringify({ cohortId: targetCohortId, cohortLabel }) : '{}',
        attachmentUrl: cleanUrl,
        pinned: false,
      });

      setTitle('');
      setMeetUrl('');
      setDateTime('');
      setNotes('');
      pushToast({
        title: 'Google Meet Shared with Students',
        description: 'Students can now join from Online Meetings and receive a notification.',
        variant: 'success',
      });
      await loadMeetings();
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await endpoints.notices.remove(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      pushToast({ title: 'Meeting link removed', variant: 'info' });
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Live Student–Teacher Meetings"
        title="Google Meet Studio"
        subtitle="Only Faculty can create and share Google Meet links. Students join directly from their portal."
        actions={
          <>
            <a href="https://meet.google.com/new" target="_blank" rel="noopener noreferrer">
              <GlassButton variant="gold" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                Launch New Google Meet
              </GlassButton>
            </a>
            <GlassButton variant="ghost" size="sm" loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadMeetings()}>
              Refresh
            </GlassButton>
          </>
        }
      />

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <GlassCard variant="strong" padding="md" className="lg:col-span-5">
          <h2 className="text-sm font-semibold theme-text mb-1">Share Meeting Link with Students</h2>
          <p className="text-xs theme-text-muted mb-4">
            Click &ldquo;Launch New Google Meet&rdquo; above, copy the Meet URL, and share it below.
          </p>

          <form onSubmit={handleShareMeet} className="space-y-3 text-xs">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Meeting Topic *</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. TY BCA Project Viva Doubt Session"
                className="w-full h-10 px-3 rounded-xl glass-input"
                required
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block theme-text-soft font-medium mb-1">Target Class / Year *</label>
                <select
                  value={targetCohortId}
                  onChange={(e) => setTargetCohortId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl glass-input"
                  required
                >
                  {cohorts.length === 0 ? (
                    <option value="">All Classes</option>
                  ) : (
                    cohorts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.programmeCode} {c.year} · Sem {c.semester}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block theme-text-soft font-medium mb-1">Date &amp; Time</label>
                <input
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl glass-input"
                />
              </div>
            </div>

            <div>
              <label className="block theme-text-soft font-medium mb-1">Google Meet URL *</label>
              <input
                type="url"
                value={meetUrl}
                onChange={(e) => setMeetUrl(e.target.value)}
                placeholder="https://meet.google.com/xxx-yyyy-zzz"
                className="w-full h-10 px-3 rounded-xl glass-input font-mono"
                required
              />
            </div>

            <div>
              <label className="block theme-text-soft font-medium mb-1">Agenda / Notes (Optional)</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Instructions for students joining the call…"
                className="w-full p-3 rounded-xl glass-input resize-none"
              />
            </div>

            <div className="pt-1 flex justify-end">
              <GlassButton type="submit" variant="primary" loading={saving} icon={<Plus className="w-4 h-4" />}>
                Share Meet Link
              </GlassButton>
            </div>
          </form>
        </GlassCard>

        <GlassCard padding="md" className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold theme-text">Shared Google Meet Links ({sessions.length})</h2>
            <StatusPill tone="green">Live Sync</StatusPill>
          </div>

          {sessions.length === 0 ? (
            <EmptyState
              icon={<Video className="w-5 h-5" />}
              title="No Google Meet sessions shared yet"
              description="Create a Google Meet link and share it on the left so students can join."
            />
          ) : (
            <div className="space-y-3">
              {sessions.map((s) => (
                <div key={s.id} className="rounded-xl theme-sub border theme-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusPill tone="gold">Google Meet</StatusPill>
                      <span className="text-[11px] theme-text-muted flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" /> {s.createdAt}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold theme-text">{s.title}</h3>
                    <p className="text-xs theme-text-muted">{s.details}</p>
                    <div className="text-[11px] font-mono text-gold truncate">{s.meetUrl}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a href={s.meetUrl} target="_blank" rel="noopener noreferrer">
                      <GlassButton variant="gold" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                        Start / Join
                      </GlassButton>
                    </a>
                    <GlassButton variant="danger" size="sm" icon={<Trash2 className="w-3.5 h-3.5" />} onClick={() => void handleDelete(s.id)}>
                      Remove
                    </GlassButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
