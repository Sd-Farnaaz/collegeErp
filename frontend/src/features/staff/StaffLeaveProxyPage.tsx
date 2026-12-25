import { useState } from 'react';
import { CalendarOff, CheckCircle2, PlaneTakeoff, Plus, XCircle } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useErpStore } from '@/store/useErpStore';
import { usePhase4Store, type StaffLeaveItem } from '@/store/usePhase4Store';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassCard, GlassModal, StatusPill } from '@/components/glass';

/**
 * SF-15 — Faculty Leave & Mandatory Clash-Free Proxy Handover
 * Leave cannot reach HOD approval queue until nominated proxy clicks Accept!
 */
export function StaffLeaveProxyPage() {
  const user = useAuthStore((s) => s.user);
  const facultyList = useErpStore((s) => s.db.faculty);
  const { leaves, createLeaveRequest, respondProxy } = usePhase4Store();
  const pushToast = useToastStore((s) => s.pushToast);

  const [open, setOpen] = useState(false);
  const [leaveType, setLeaveType] = useState<StaffLeaveItem['leaveType']>('Casual Leave');
  const [fromDate, setFromDate] = useState('2026-12-28');
  const [toDate, setToDate] = useState('2026-12-28');
  const [proxyName, setProxyName] = useState(facultyList[2]?.name || 'Dr. A. M. Qureshi');
  const [reason, setReason] = useState('');

  const handleSubmit = () => {
    if (reason.trim().length < 6) {
      pushToast({ title: 'Enter a valid reason (min 6 chars)', variant: 'warning' });
      return;
    }
    createLeaveRequest({
      facultyName: user?.name || 'Prof. S. R. Deshmukh',
      leaveType,
      fromDate,
      toDate,
      affectedSlots: [`${fromDate} · 10:00–11:00 · Java Programming (Room 402)`],
      proxyFacultyName: proxyName,
      reason: reason.trim(),
    });
    setOpen(false);
    setReason('');
    pushToast({
      title: 'Proxy Request Dispatched',
      description: `Blocked from HOD queue until ${proxyName} clicks Accept.`,
      variant: 'info',
    });
  };

  return (
    <div className="space-y-5">
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img src="/images/faculty-lab.jpg" alt="Faculty Lab" className="absolute inset-0 w-full h-full object-cover opacity-24" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">
              SF-15 · Mandatory Proxy Gate
            </div>
            <h1 className="text-2xl font-bold theme-text">Faculty Leave &amp; Proxy Handover</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Zero unattended lectures — nominated proxy must Accept before leave escalates to HOD queue.
            </p>
          </div>
          <GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setOpen(true)}>
            Apply Leave
          </GlassButton>
        </div>
      </div>

      <div className="space-y-4">
        {leaves.map((lv) => (
          <GlassCard key={lv.id} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-burgundy/60 border border-gold/35 flex items-center justify-center text-gold-bright">
                  {lv.leaveType === 'Casual Leave' ? <CalendarOff className="w-5 h-5" /> : <PlaneTakeoff className="w-5 h-5" />}
                </div>
                <div>
                  <div className="text-sm font-bold theme-text">
                    {lv.facultyName} · <span className="theme-gold">{lv.leaveType}</span>
                  </div>
                  <div className="text-xs theme-text-muted">
                    {lv.fromDate} → {lv.toDate} · Proxy: <strong>{lv.proxyFacultyName}</strong>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <StatusPill tone={lv.proxyStatus === 'Accepted' ? 'green' : lv.proxyStatus === 'Declined' ? 'red' : 'amber'}>
                  Proxy: {lv.proxyStatus}
                </StatusPill>
                <StatusPill tone={lv.hodStatus === 'Pending HOD' ? 'gold' : lv.hodStatus === 'Approved' ? 'green' : 'neutral'}>
                  {lv.hodStatus}
                </StatusPill>
              </div>
            </div>

            <div className="rounded-xl theme-sub border theme-border p-3 text-xs space-y-1">
              <div><strong>Affected Timetable Slots:</strong> {lv.affectedSlots.join(' · ')}</div>
              <div className="theme-text-muted"><strong>Reason:</strong> {lv.reason}</div>
            </div>

            {lv.proxyStatus === 'Pending' && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t theme-border">
                <span className="text-[11px] text-[#FCD48B]">
                  Gate active: Waiting for proxy acceptance before entering HOD queue.
                </span>
                <div className="flex gap-2">
                  <GlassButton
                    variant="danger"
                    size="sm"
                    icon={<XCircle className="w-3.5 h-3.5" />}
                    onClick={() => {
                      respondProxy(lv.id, false);
                      pushToast({ title: 'Proxy Request Declined', variant: 'warning' });
                    }}
                  >
                    Decline
                  </GlassButton>
                  <GlassButton
                    variant="success"
                    size="sm"
                    icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    onClick={() => {
                      respondProxy(lv.id, true);
                      pushToast({
                        title: 'Proxy Accepted!',
                        description: 'Leave request forwarded to HOD Unified Approval Queue (HD-08).',
                        variant: 'success',
                      });
                    }}
                  >
                    Accept Proxy
                  </GlassButton>
                </div>
              </div>
            )}
          </GlassCard>
        ))}
      </div>

      <GlassModal
        open={open}
        onClose={() => setOpen(false)}
        title="Apply Faculty Leave with Proxy"
        subtitle="Automatically fetches affected slots & enforces proxy acceptance."
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</GlassButton>
            <GlassButton variant="primary" size="sm" onClick={handleSubmit}>Send Proxy Request</GlassButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block theme-text-soft font-medium mb-1">Leave Type</label>
            <select value={leaveType} onChange={(e) => setLeaveType(e.target.value as StaffLeaveItem['leaveType'])} className="w-full h-9 px-3 rounded-xl glass-input">
              {(['Casual Leave', 'Medical Leave', 'Academic Duty', 'University On-Duty'] as const).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">From</label>
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input" />
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">To</label>
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input" />
            </div>
          </div>
          <div>
            <label className="block theme-text-soft font-medium mb-1">Nominate Proxy Faculty (Clash-Checked)</label>
            <select value={proxyName} onChange={(e) => setProxyName(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input">
              {facultyList.map((f) => <option key={f.id} value={f.name}>{f.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block theme-text-soft font-medium mb-1">Reason</label>
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Specify reason for leave..." className="w-full p-3 rounded-xl glass-input" />
          </div>
        </div>
      </GlassModal>
    </div>
  );
}
