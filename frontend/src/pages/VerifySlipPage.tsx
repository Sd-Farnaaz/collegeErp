import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { COLLEGE_INFO } from '@/config/constants';
import { endpoints } from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';
import type { PublicSlipVerification } from '@/types/erp';
import { GlassButton, GlassCard, StatusPill, ThemeToggle } from '@/components/glass';

export function VerifySlipPage() {
  const { refId = 'DL-0042' } = useParams();
  const verifications = useErpStore((s) => s.db.verifications);
  const [liveRecord, setLiveRecord] = useState<PublicSlipVerification | null>(null);

  useEffect(() => {
    if (!endpoints.isApiMode() || !refId) return;
    void endpoints.verify
      .publicSlip(refId)
      .then((res) => setLiveRecord(res.data))
      .catch(() => setLiveRecord(null));
  }, [refId]);

  const record = liveRecord ?? verifications[refId];

  const verifyUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/verify/${refId}` : `https://maca.ac.in/verify/${refId}`;

  return (
    <div className="min-h-screen hero-campus-backdrop flex flex-col">
      <header className="px-4 sm:px-8 py-4 flex items-center justify-between theme-topbar">
        <Link to="/" className="flex items-center gap-3">
          <img
            src={COLLEGE_INFO.logoUrl}
            alt="MACA Crest"
            className="w-10 h-10 rounded-full bg-white ring-2 ring-gold/65"
          />
          <div className="leading-tight">
            <div className="text-sm font-bold theme-text">{COLLEGE_INFO.shortName}</div>
            <div className="text-[10px] theme-gold hidden sm:block">
              Public Digital Slip Verification
            </div>
          </div>
        </Link>
        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <Link to="/">
            <GlassButton variant="ghost" size="sm" icon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Home
            </GlassButton>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <GlassCard variant="strong" padding="lg" className="w-full max-w-2xl">
          {record ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gold/25">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-status-green/25 border border-status-green/55 flex items-center justify-center text-[#86EFAC]">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <StatusPill tone="green">
                      <CheckCircle2 className="w-3 h-3" /> Authentic · Tamper-Free
                    </StatusPill>
                    <h1 className="text-lg font-bold text-ivory mt-1">{record.refId}</h1>
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-white shrink-0 w-fit">
                  <QRCodeSVG value={verifyUrl} size={84} fgColor="#3E1018" />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                {[
                  ['Document Type', record.type],
                  ['Department', record.department],
                  ['Issued To', record.issuedTo],
                  ['Academic Cohort', record.cohort],
                  ['Approved By', record.approvedBy],
                  ['Approved At', record.approvedAt],
                ].map(([label, val]) => (
                  <div key={label} className="rounded-xl bg-black/25 border border-gold/15 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-ivory-muted">{label}</div>
                    <div className="text-ivory font-medium mt-0.5">{val}</div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-black/35 border border-gold/25 p-3.5 text-xs">
                <div className="text-[10px] uppercase tracking-wider text-gold mb-1">
                  SHA-256 Integrity Digest (Read-Only Public Proof)
                </div>
                <div className="font-mono text-[11px] text-gold-soft break-all">{record.sha256}</div>
              </div>

              <p className="text-[11px] text-ivory-muted text-center">
                Per Zero-Leak policy, this public endpoint exposes only validity status, reference ID, approver metadata, and cryptographic hash.
              </p>
            </div>
          ) : (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-status-red/28 border border-status-red/50 flex items-center justify-center text-[#FCA5A5] mx-auto">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h1 className="text-xl font-bold text-ivory">Slip Reference Not Found</h1>
              <p className="text-xs text-ivory-muted max-w-sm mx-auto">
                No verified departmental slip matched reference <code className="text-gold-soft">{refId}</code>.
              </p>
              <div className="pt-2">
                <Link to="/verify/DL-0042">
                  <GlassButton variant="gold" size="sm">Preview Sample (DL-0042)</GlassButton>
                </Link>
              </div>
            </div>
          )}
        </GlassCard>
      </main>
    </div>
  );
}
