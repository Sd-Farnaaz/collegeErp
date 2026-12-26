import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ChevronDown, ChevronUp, HelpCircle, LifeBuoy, Lock, MessageSquare, Paperclip, RotateCcw, Search, Send } from 'lucide-react';
import {
  EmptyState,
  FormField,
  GlassButton,
  GlassCard,
  ReceiptBanner,
  SectionHeader,
  StatusPill,
  TabsBar,
  formatNowTimestamp,
  formatReceiptId,
} from '@/components/glass';
import { useAuthStore } from '@/store/useAuthStore';
import { useStudentPortalStore, type StudentTicketItem } from '@/store/useStudentPortalStore';
import { useToastStore } from '@/store/useToastStore';

const FAQS = [
  { q: 'How is overall attendance calculated?', a: 'Exact totals are used: (Present + Approved Duty Leave) ÷ Total Conducted Lectures — never an unweighted average.' },
  { q: 'Why can’t faculty edit old attendance directly?', a: 'After 48 hours the session auto-locks; any correction goes through the HOD approval queue with a full audit log.' },
  { q: 'Who can view a confidential grievance ticket?', a: 'Only the Head of Department and designated grievance officer.' },
  { q: 'Where do I download approved QR slips?', a: 'Open Digital Applications → Status Tracker & QR Slips and click View QR Slip on any approved request.' },
];

const ticketSchema = z.object({
  category: z.enum(['Portal / Login', 'Attendance', 'Exams & Assessments', 'Lab / PC', 'Scholarship / Fees', 'Confidential Grievance']),
  subject: z.string().trim().min(5, 'Enter a concise subject.').max(100),
  description: z.string().trim().min(15, 'Describe your issue clearly (min 15 chars).').max(600),
  confidential: z.boolean().optional(),
});

type TicketFormValues = z.infer<typeof ticketSchema>;

export function StudentHelpPage() {
  const user = useAuthStore((s) => s.user);
  const { tickets, addTicket, replyTicket, reopenTicket } = useStudentPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [tab, setTab] = useState<'tickets' | 'new' | 'faq'>('tickets');
  const [shotName, setShotName] = useState('');
  const [receipt, setReceipt] = useState<{ refId: string; timestamp: string } | null>(null);
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<TicketFormValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: { category: 'Portal / Login', subject: '', description: '', confidential: false },
  });

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    return q ? FAQS.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(q)) : FAQS;
  }, [faqQuery]);

  const onSubmit = (values: TicketFormValues) => {
    const refId = formatReceiptId('SUP');
    const timestamp = formatNowTimestamp();
    const isConf = Boolean(values.confidential || values.category === 'Confidential Grievance');
    addTicket({
      id: `stk-${Date.now()}`,
      refId,
      category: values.category,
      subject: values.subject,
      description: values.description,
      confidential: isConf,
      screenshotName: shotName || undefined,
      status: 'Open',
      slaLabel: isConf ? 'Priority SLA: 24h' : 'SLA: 48h',
      createdAt: timestamp,
      replies: [],
    });
    setReceipt({ refId, timestamp });
    setShotName('');
    reset();
    setTab('tickets');
    pushToast({ title: 'Support ticket opened', description: `Ref ${refId}`, variant: 'success' });
  };

  const handleReply = (t: StudentTicketItem) => {
    const msg = (replyDraft[t.id] ?? '').trim();
    if (!msg) return;
    replyTicket(t.id, { id: `sr-${Date.now()}`, sender: user?.name ?? 'Student', role: 'student', message: msg, sentAt: formatNowTimestamp() });
    setReplyDraft((p) => ({ ...p, [t.id]: '' }));
    pushToast({ title: 'Reply posted', variant: 'info' });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader eyebrow="Support & Grievance Desk" title="Help & Support Tickets" subtitle="Raise IT or academic issues, track status, send threaded replies, or browse FAQs." />

      {receipt && <ReceiptBanner title="Support ticket submitted" refId={receipt.refId} timestamp={receipt.timestamp} onDismiss={() => setReceipt(null)} />}

      <GlassCard className="p-4">
        <TabsBar
          active={tab}
          onChange={setTab}
          tabs={[
            { value: 'tickets', label: 'My Tickets', count: tickets.length, icon: <MessageSquare className="w-3.5 h-3.5" /> },
            { value: 'new', label: 'Raise Ticket', icon: <LifeBuoy className="w-3.5 h-3.5" /> },
            { value: 'faq', label: 'FAQs', icon: <HelpCircle className="w-3.5 h-3.5" /> },
          ]}
        />
      </GlassCard>

      {tab === 'new' && (
        <GlassCard className="max-w-3xl">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <FormField label="Category" htmlFor="tk-cat" required error={errors.category?.message}>
              <select id="tk-cat" {...register('category')} className="w-full h-10 px-3 rounded-xl glass-input text-xs">
                <option value="Portal / Login">Portal / Login</option>
                <option value="Attendance">Attendance</option>
                <option value="Exams & Assessments">Exams &amp; Assessments</option>
                <option value="Lab / PC">Lab / PC</option>
                <option value="Scholarship / Fees">Scholarship / Fees</option>
                <option value="Confidential Grievance">Confidential Grievance</option>
              </select>
            </FormField>
            <FormField label="Subject" htmlFor="tk-sub" required error={errors.subject?.message}>
              <input id="tk-sub" {...register('subject')} placeholder="Brief summary" className="w-full h-10 px-3.5 rounded-xl glass-input text-xs" />
            </FormField>
            <FormField label="Description" htmlFor="tk-desc" required error={errors.description?.message}>
              <textarea id="tk-desc" rows={4} {...register('description')} className="w-full p-3 rounded-xl glass-input text-xs resize-none" />
            </FormField>
            <FormField label="Screenshot (optional)" htmlFor="tk-shot">
              <label htmlFor="tk-shot" className="flex items-center justify-between px-4 py-3 rounded-xl border border-dashed border-gold/40 theme-sub cursor-pointer text-xs">
                <span className="inline-flex items-center gap-2 theme-text-soft truncate"><Paperclip className="w-4 h-4 theme-gold" /> {shotName || 'Attach screenshot (PNG / JPG)'}</span>
                <input id="tk-shot" type="file" accept="image/*" className="sr-only" onChange={(e) => setShotName(e.target.files?.[0]?.name ?? '')} />
              </label>
            </FormField>
            <label className="flex items-start gap-2.5 p-3 rounded-xl theme-sub border theme-border text-xs cursor-pointer">
              <input type="checkbox" {...register('confidential')} className="w-4 h-4 mt-0.5 accent-[#C7A56A]" />
              <span className="theme-text-soft"><strong className="inline-flex items-center gap-1 theme-gold"><Lock className="w-3 h-3" /> Confidential Grievance:</strong> Visible strictly to HOD &amp; grievance cell.</span>
            </label>
            <div className="flex justify-end">
              <GlassButton type="submit" variant="primary" icon={<Send className="w-4 h-4" />}>Submit Ticket</GlassButton>
            </div>
          </form>
        </GlassCard>
      )}

      {tab === 'tickets' && (
        tickets.length === 0 ? (
          <EmptyState icon={<LifeBuoy className="w-5 h-5" />} title="No open tickets" description="Need help? Use the Raise Ticket tab." />
        ) : (
          <div className="space-y-4">
            {tickets.map((t) => (
              <GlassCard key={t.id} className="space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-semibold theme-gold">{t.refId}</span>
                      <StatusPill tone="neutral">{t.category}</StatusPill>
                      <StatusPill tone={t.status === 'Resolved' ? 'green' : t.status === 'Open' ? 'amber' : 'gold'}>{t.status}</StatusPill>
                      <StatusPill tone="gold">{t.slaLabel}</StatusPill>
                      {t.confidential && <StatusPill tone="red"><Lock className="w-3 h-3" /> Confidential</StatusPill>}
                    </div>
                    <h3 className="text-sm font-bold theme-text">{t.subject}</h3>
                    <p className="text-xs theme-text-soft">{t.description}</p>
                  </div>
                  {(t.status === 'Resolved' || t.status === 'Closed') && (
                    <GlassButton variant="ghost" size="sm" icon={<RotateCcw className="w-3.5 h-3.5" />} onClick={() => reopenTicket(t.id)}>
                      Reopen
                    </GlassButton>
                  )}
                </div>
                <div className="space-y-2 pt-3 border-t theme-border">
                  {t.replies.map((r) => (
                    <div key={r.id} className={`rounded-xl p-3 text-xs border ${r.role === 'student' ? 'theme-sub theme-border' : 'bg-burgundy/25 border-gold/30'}`}>
                      <div className="flex justify-between text-[10px] mb-1"><strong className="theme-gold">{r.sender}</strong><span className="theme-text-muted">{r.sentAt}</span></div>
                      <p className="theme-text-soft">{r.message}</p>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input value={replyDraft[t.id] ?? ''} onChange={(e) => setReplyDraft((p) => ({ ...p, [t.id]: e.target.value }))} placeholder="Write a reply…" className="flex-1 h-9 px-3 rounded-xl glass-input text-xs" />
                    <GlassButton variant="gold" size="sm" icon={<Send className="w-3.5 h-3.5" />} onClick={() => handleReply(t)}>Reply</GlassButton>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        )
      )}

      {tab === 'faq' && (
        <div className="space-y-3 max-w-3xl">
          <div className="relative">
            <Search className="w-4 h-4 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input value={faqQuery} onChange={(e) => setFaqQuery(e.target.value)} placeholder="Search FAQs…" className="w-full h-10 pl-10 pr-3 rounded-xl glass-input text-xs" />
          </div>
          {filteredFaqs.map((item, idx) => (
            <GlassCard key={item.q} padding="sm">
              <button type="button" onClick={() => setOpenFaq(openFaq === idx ? null : idx)} className="w-full flex items-center justify-between text-left py-1 cursor-pointer">
                <span className="text-sm font-semibold theme-text">{item.q}</span>
                {openFaq === idx ? <ChevronUp className="w-4 h-4 theme-gold shrink-0" /> : <ChevronDown className="w-4 h-4 theme-gold shrink-0" />}
              </button>
              {openFaq === idx && <p className="text-xs theme-text-muted pt-2 mt-2 border-t theme-border leading-relaxed">{item.a}</p>}
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
