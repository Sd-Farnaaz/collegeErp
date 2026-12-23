import { useState } from 'react';
import { HelpCircle, Plus } from 'lucide-react';
import { Badge, Button, Card, CardHeader, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentUser, useErpStore } from '@/store/useErpStore';
import { formatDateTime } from '@/utils/format';
import type { SupportTicket } from '@/types/erp';

const FAQS = [
  {
    q: 'How is attendance percentage calculated in MACA ERP?',
    a: 'Attendance % = (Present + Duty Leave) ÷ Total Marked Sessions × 100. Theory and practical totals are tracked separately and updated live when faculty save attendance.',
  },
  {
    q: 'Are uploaded files stored on a college server in this prototype?',
    a: 'No. This is a frontend validation demo. File selections are validated locally and only metadata is persisted in browser LocalStorage.',
  },
  {
    q: 'How do I test cross-role workflows?',
    a: 'Log in as Staff or HOD using the demo selector on the Login screen after submitting an application, assignment, or lab issue—all updates remain persisted until you click Reset Demo Data.',
  },
];

export function HelpSupport() {
  const user = useCurrentUser();
  const tickets = useErpStore((s) => s.db.supportTickets);
  const submitTicket = useErpStore((s) => s.submitSupportTicket);
  const pushToast = useErpStore((s) => s.pushToast);

  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<SupportTicket['category']>('Academic Portal');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  if (!user) return null;

  const myTickets = tickets.filter((t) => t.userId === user.id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    submitTicket({
      userId: user.id,
      userName: user.name,
      role: user.role,
      category,
      subject: subject.trim(),
      description: description.trim(),
    });
    setOpen(false);
    setSubject('');
    setDescription('');
    pushToast({ title: 'Support ticket created', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account"
        title="Help & Support"
        subtitle="Answers to common ERP pilot questions and a tracked support request desk."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Raise Ticket
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader title="Frequently Asked Questions" action={<HelpCircle className="h-4 w-4 text-secondary" />} />
          <div className="space-y-3">
            {FAQS.map((item) => (
              <div key={item.q} className="p-3.5 rounded-lg bg-ivory border border-border">
                <p className="text-xs font-semibold text-ink">{item.q}</p>
                <p className="text-xs text-muted mt-1 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="My Support Tickets" subtitle={`${myTickets.length} ticket(s)`} />
          <div className="space-y-3">
            {myTickets.length === 0 ? (
              <p className="text-xs text-muted py-6 text-center">No support tickets raised.</p>
            ) : (
              myTickets.map((t) => (
                <div key={t.id} className="p-3.5 rounded-lg border border-border space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-forest">{t.referenceId}</span>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="font-semibold text-ink">{t.subject}</p>
                  <p className="text-muted">{t.description}</p>
                  <div className="flex items-center gap-2 pt-1">
                    <Badge tone="neutral">{t.category}</Badge>
                    <span className="text-[10.5px] text-slate-400">{formatDateTime(t.createdAt)}</span>
                  </div>
                  {t.response && (
                    <div className="mt-2 p-2.5 rounded bg-sage-soft/60 border border-sage text-forest">
                      <strong>Support Response:</strong> {t.response}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Raise Support Ticket"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="sup-form">
              Submit Ticket
            </Button>
          </>
        }
      >
        <form id="sup-form" onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as SupportTicket['category'])}
          >
            <option>Academic Portal</option>
            <option>Attendance</option>
            <option>Lab Access</option>
            <option>Profile &amp; Account</option>
            <option>General</option>
          </Select>
          <Input label="Subject" required value={subject} onChange={(e) => setSubject(e.target.value)} />
          <Textarea label="Description" required rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
        </form>
      </Modal>
    </div>
  );
}
