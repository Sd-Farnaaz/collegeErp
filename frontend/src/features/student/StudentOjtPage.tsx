import { useMemo, useState } from 'react';
import { Briefcase, CheckCircle2, Clock, Plus, Upload } from 'lucide-react';
import { FormField, GlassButton, GlassCard, SectionHeader, StatusPill } from '@/components/glass';
import { useStudentPortalStore } from '@/store/useStudentPortalStore';
import { useToastStore } from '@/store/useToastStore';

export function StudentOjtPage() {
  const { ojt, addOjtDiary, updateOjtDoc } = useStudentPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [summary, setSummary] = useState('');
  const [hours, setHours] = useState('20');
  const totalHours = useMemo(() => ojt.diaries.reduce((s, d) => s + d.hours, 0), [ojt.diaries]);

  const handleAdd = () => {
    const hrs = Number(hours);
    if (summary.trim().length < 8 || Number.isNaN(hrs) || hrs <= 0 || hrs > 60) {
      pushToast({ title: 'Enter diary summary (min 8 chars) and valid hours (1–60)', variant: 'error' });
      return;
    }
    const nextWeek = ojt.diaries.length + 1;
    addOjtDiary(nextWeek, summary.trim(), hrs);
    setSummary('');
    setHours('20');
    pushToast({ title: `Week ${nextWeek} diary logged`, variant: 'success' });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Internship & On-Job Training"
        title="Internship & OJT Logbook"
        subtitle="Manage company details, offer & completion certificates, weekly diaries, and auto-summed hours."
        actions={<StatusPill tone="gold"><Clock className="w-3 h-3" /> {totalHours} Total Hours</StatusPill>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl btn-burgundy flex items-center justify-center"><Briefcase className="w-4 h-4" /></div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold theme-text truncate">{ojt.companyName}</h2>
              <p className="text-xs theme-gold">{ojt.roleTitle}</p>
            </div>
          </div>
          <div className="text-xs theme-text-muted">Duration: <strong className="theme-text">{ojt.startDate}</strong> → <strong className="theme-text">{ojt.endDate}</strong></div>

          <div className="space-y-2.5 pt-2 border-t theme-border text-xs">
            <div className="p-3 rounded-xl theme-sub border theme-border flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold theme-text">Offer Letter</div>
                <div className="text-[11px] theme-text-muted truncate">{ojt.offerFileName ?? 'Not uploaded'}</div>
              </div>
              <StatusPill tone={ojt.offerVerified ? 'green' : 'amber'}>{ojt.offerVerified ? 'Verified' : 'Pending'}</StatusPill>
            </div>
            <div className="p-3 rounded-xl theme-sub border theme-border flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold theme-text">Completion Certificate</div>
                <div className="text-[11px] theme-text-muted truncate">{ojt.certFileName ?? 'Upload after OJT ends'}</div>
              </div>
              <label className="inline-flex items-center gap-1 text-[11px] font-semibold theme-gold cursor-pointer hover:underline shrink-0">
                <Upload className="w-3.5 h-3.5" /> Upload
                <input type="file" accept=".pdf,image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) { updateOjtDoc('cert', f.name); pushToast({ title: `Uploaded ${f.name}`, variant: 'success' }); } }} />
              </label>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-7 space-y-4">
          <h2 className="text-base font-bold theme-text">Weekly Learning Diary</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <FormField label="Work Summary" htmlFor="ojt-sum" required className="sm:col-span-3">
              <input id="ojt-sum" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="What did you build or learn this week?" className="w-full h-10 px-3.5 rounded-xl glass-input text-xs" />
            </FormField>
            <FormField label="Hours" htmlFor="ojt-hrs" required>
              <input id="ojt-hrs" type="number" min={1} max={60} value={hours} onChange={(e) => setHours(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input text-xs tabular-nums" />
            </FormField>
          </div>
          <div className="flex justify-end">
            <GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={handleAdd}>
              Add Week {ojt.diaries.length + 1}
            </GlassButton>
          </div>
          <div className="space-y-2.5 pt-3 border-t theme-border">
            {ojt.diaries.map((d) => (
              <div key={d.id} className="p-3 rounded-xl theme-sub border theme-border flex items-start justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2"><strong className="theme-gold">Week {d.week}</strong><StatusPill tone="neutral">{d.hours} hrs</StatusPill></div>
                  <p className="theme-text-soft mt-1">{d.summary}</p>
                </div>
                <StatusPill tone={d.reviewed ? 'green' : 'amber'}>{d.reviewed ? <><CheckCircle2 className="w-3 h-3" /> Reviewed</> : 'Pending'}</StatusPill>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
