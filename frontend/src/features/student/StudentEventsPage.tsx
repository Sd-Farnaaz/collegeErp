import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Award, CalendarDays, MapPin, MessageSquareHeart, QrCode, Users } from 'lucide-react';
import { GlassButton, GlassCard, GlassModal, SectionHeader, StatusPill } from '@/components/glass';
import { useStudentPortalStore, type StudentEventRecord } from '@/store/useStudentPortalStore';
import { useToastStore } from '@/store/useToastStore';

export function StudentEventsPage() {
  const { events, toggleEventReg, submitEventFeedback } = useStudentPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [passEvent, setPassEvent] = useState<StudentEventRecord | null>(null);
  const [feedbackEvent, setFeedbackEvent] = useState<StudentEventRecord | null>(null);
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader eyebrow="Campus Life & E-Certs" title="Events, Activities & E-Certificates" subtitle="Register with 1 click, show your QR event pass, submit feedback, and unlock E-Certificates." />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {events.map((ev) => {
          const pct = Math.round((ev.seatsTaken / ev.seatsTotal) * 100);
          return (
            <GlassCard key={ev.id} variant={ev.registered ? 'gold' : 'default'} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <StatusPill tone="gold">{ev.category}</StatusPill>
                  {ev.registered && <StatusPill tone="green">Registered</StatusPill>}
                </div>
                <div>
                  <h3 className="text-base font-bold theme-text">{ev.title}</h3>
                  <p className="text-xs theme-text-muted mt-1 leading-relaxed">{ev.description}</p>
                </div>
                <div className="space-y-1.5 text-xs theme-text-soft">
                  <div className="flex items-center gap-2"><CalendarDays className="w-3.5 h-3.5 theme-gold" /> {ev.date}</div>
                  <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 theme-gold" /> {ev.venue}</div>
                  <div className="flex items-center justify-between text-[11px] theme-text-muted pt-1">
                    <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5 theme-gold" /> {ev.seatsTaken}/{ev.seatsTotal} seats</span>
                    <span className="font-semibold theme-gold">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gold rounded-full" style={{ width: `${pct}%` }} /></div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-3 border-t theme-border">
                <GlassButton variant={ev.registered ? 'ghost' : 'primary'} size="sm" onClick={() => { toggleEventReg(ev.id); pushToast({ title: ev.registered ? 'Registration cancelled' : 'Seat confirmed!', variant: ev.registered ? 'info' : 'success' }); }}>
                  {ev.registered ? 'Cancel Seat' : 'Register (1-Click)'}
                </GlassButton>
                {ev.registered && (
                  <>
                    <GlassButton variant="gold" size="sm" icon={<QrCode className="w-3.5 h-3.5" />} onClick={() => setPassEvent(ev)}>QR Pass</GlassButton>
                    {ev.feedbackSubmitted ? (
                      <GlassButton variant="success" size="sm" icon={<Award className="w-3.5 h-3.5" />} onClick={() => pushToast({ title: 'E-Certificate Ready', description: `Ref: ${ev.certificateRef}`, variant: 'success' })}>E-Cert</GlassButton>
                    ) : (
                      <GlassButton variant="ghost" size="sm" icon={<MessageSquareHeart className="w-3.5 h-3.5" />} onClick={() => setFeedbackEvent(ev)}>Feedback</GlassButton>
                    )}
                  </>
                )}
              </div>
            </GlassCard>
          );
        })}
      </div>

      <GlassModal open={Boolean(passEvent)} onClose={() => setPassEvent(null)} title="Personal QR Event Pass" subtitle={passEvent?.title}>
        {passEvent && (
          <div className="flex flex-col items-center text-center gap-4">
            <div className="p-4 rounded-2xl bg-white"><QRCodeSVG value={`MACA-EVENT:${passEvent.id}:${passEvent.certificateRef ?? 'PASS'}`} size={160} /></div>
            <p className="text-xs theme-text-soft">Show this pass at <strong>{passEvent.venue}</strong> for check-in.</p>
          </div>
        )}
      </GlassModal>

      <GlassModal
        open={Boolean(feedbackEvent)}
        onClose={() => setFeedbackEvent(null)}
        title="Event Feedback & E-Certificate Unlock"
        subtitle={feedbackEvent?.title}
        footer={feedbackEvent && <GlassButton variant="primary" size="sm" onClick={() => { submitEventFeedback(feedbackEvent.id); setFeedbackEvent(null); setComment(''); pushToast({ title: 'Feedback submitted · E-Cert unlocked!', variant: 'success' }); }}>Submit &amp; Unlock</GlassButton>}
      >
        <div className="space-y-3 text-xs">
          <select value={rating} onChange={(e) => setRating(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input">
            <option value="5">5 — Excellent</option>
            <option value="4">4 — Very Good</option>
            <option value="3">3 — Good</option>
            <option value="2">2 — Needs Improvement</option>
          </select>
          <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Share brief feedback…" className="w-full p-3 rounded-xl glass-input resize-none" />
        </div>
      </GlassModal>
    </div>
  );
}
