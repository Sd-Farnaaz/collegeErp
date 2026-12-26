import { useState } from 'react';
import { CalendarDays, Clock, ExternalLink, PlayCircle, Plus, Video } from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import { useFacultyPortalStore, type FacultyOnlineClassItem } from '@/store/useFacultyPortalStore';
import { useToastStore } from '@/store/useToastStore';

export function StaffOnlineClassesPage() {
  const { onlineClasses, addOnlineClass, updateOnlineClass } = useFacultyPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [subjectCode, setSubjectCode] = useState('BCA502');
  const [subjectName, setSubjectName] = useState('Web Technology (Full Stack)');
  const [cohort, setCohort] = useState('TY BCA · Sem 5');
  const [platform, setPlatform] = useState<FacultyOnlineClassItem['platform']>('Google Meet');
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('11:00');
  const [endTime, setEndTime] = useState('12:00');
  const [meetingUrl, setMeetingUrl] = useState('https://meet.google.com/maca-live-demo');
  const [agenda, setAgenda] = useState('');
  const [formError, setFormError] = useState('');
  const [recDraft, setRecDraft] = useState<Record<string, string>>({});

  const handleSchedule = () => {
    setFormError('');
    if (!meetingUrl.trim().startsWith('https://')) {
      setFormError('Meeting URL must start with https:// for security.');
      return;
    }
    if (agenda.trim().length < 6) {
      setFormError('Enter a brief lecture agenda (at least 6 characters).');
      return;
    }
    addOnlineClass({
      id: `foc-${Date.now()}`,
      subjectCode: subjectCode.trim().toUpperCase(),
      subjectName: subjectName.trim(),
      cohort: cohort.trim(),
      platform,
      scheduledDate,
      startTime,
      endTime,
      meetingUrl: meetingUrl.trim(),
      agenda: agenda.trim(),
      status: 'Upcoming',
    });
    setAgenda('');
    pushToast({ title: 'Online class scheduled successfully', variant: 'success' });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Live & Recorded Sessions"
        title="Online Classes Scheduler"
        subtitle="Schedule HTTPS-verified Meet, Jitsi, Teams, or Zoom sessions and attach post-class recording links."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-5 space-y-3.5 h-fit text-xs">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 theme-gold" />
            <h2 className="text-base font-bold theme-text">Schedule New Session</h2>
          </div>

          {formError && (
            <div role="alert" className="rounded-xl border border-status-red/50 bg-status-red/15 px-3 py-2 text-[#FCA5A5]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Subject Code</span>
              <input value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input uppercase" />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Platform</span>
              <select value={platform} onChange={(e) => setPlatform(e.target.value as FacultyOnlineClassItem['platform'])} className="w-full h-10 px-3 rounded-xl glass-input">
                <option>Google Meet</option>
                <option>Jitsi</option>
                <option>Teams</option>
                <option>Zoom</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Subject Name</span>
            <input value={subjectName} onChange={(e) => setSubjectName(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
          </label>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Target Cohort</span>
            <input value={cohort} onChange={(e) => setCohort(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Date</span>
              <input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="w-full h-10 px-2 rounded-xl glass-input" />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Start</span>
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full h-10 px-2 rounded-xl glass-input" />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">End</span>
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full h-10 px-2 rounded-xl glass-input" />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Meeting Link (HTTPS only) *</span>
            <input type="url" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
          </label>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Agenda / Pre-read *</span>
            <textarea rows={2} value={agenda} onChange={(e) => setAgenda(e.target.value)} placeholder="Topics covered in this session…" className="w-full p-3 rounded-xl glass-input resize-none" />
          </label>

          <GlassButton variant="primary" icon={<Plus className="w-4 h-4" />} onClick={handleSchedule} className="w-full">
            Publish Online Class
          </GlassButton>
        </GlassCard>

        <div className="lg:col-span-7 space-y-3">
          {onlineClasses.length === 0 ? (
            <EmptyState
              icon={<Video className="w-5 h-5" />}
              title="No online classes scheduled"
              description="Schedule a live class session using the form on the left."
            />
          ) : (
            onlineClasses.map((cls) => (
              <GlassCard key={cls.id} className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill tone="gold">{cls.subjectCode}</StatusPill>
                    <StatusPill tone="neutral">{cls.platform}</StatusPill>
                    <StatusPill tone={cls.status === 'Live' ? 'green' : cls.status === 'Recorded' ? 'gold' : cls.status === 'Cancelled' ? 'red' : 'amber'}>
                      {cls.status}
                    </StatusPill>
                  </div>
                  <a href={cls.meetingUrl} target="_blank" rel="noopener noreferrer" className="theme-gold inline-flex items-center gap-1 hover:underline font-semibold">
                    Open Link <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div>
                  <h3 className="text-sm font-bold theme-text">{cls.subjectName}</h3>
                  <p className="theme-text-muted mt-0.5">{cls.cohort} · {cls.agenda}</p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[11px] theme-text-muted">
                  <span className="inline-flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5 theme-gold" /> {cls.scheduledDate}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 theme-gold" /> {cls.startTime} – {cls.endTime}</span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t theme-border">
                  <input
                    type="url"
                    value={recDraft[cls.id] ?? cls.recordingUrl ?? ''}
                    onChange={(e) => setRecDraft((p) => ({ ...p, [cls.id]: e.target.value }))}
                    placeholder="Paste recording URL (https://…)"
                    className="flex-1 h-9 px-3 rounded-xl glass-input text-[11px]"
                  />
                  <GlassButton
                    variant="gold"
                    size="sm"
                    icon={<PlayCircle className="w-3.5 h-3.5" />}
                    onClick={() => {
                      const val = (recDraft[cls.id] ?? '').trim();
                      if (!val.startsWith('https://')) {
                        pushToast({ title: 'Recording URL must start with https://', variant: 'error' });
                        return;
                      }
                      updateOnlineClass(cls.id, { recordingUrl: val, status: 'Recorded' });
                      pushToast({ title: 'Recording URL saved', variant: 'success' });
                    }}
                  >
                    Save Recording
                  </GlassButton>
                </div>
              </GlassCard>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
