import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, CheckCircle2, Loader2, QrCode, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { COLLEGE_INFO } from '@/config/constants';
import { apiClient } from '@/services/apiClient';
import { GlassButton, GlassCard, StatusPill, ThemeToggle } from '@/components/glass';

interface LiveSlipVerification {
  valid: boolean;
  refId: string;
  type: string;
  status: string;
  holderName: string;
  programme: string;
  issuedAtUtc: string;
}

function extractVerifyError(err: unknown): string {
  if (err && typeof err === 'object') {
    const axiosLike = err as { response?: { data?: { message?: string; title?: string } }; detail?: string };
    if (axiosLike.response?.data?.message) return String(axiosLike.response.data.message);
    if (axiosLike.response?.data?.title) return String(axiosLike.response.data.title);
    if (axiosLike.detail && !axiosLike.detail.startsWith('Request failed with status code')) {
      return String(axiosLike.detail);
    }
  }
  return 'No matching certificate or application slip found.';
}

export function VerifySlipPage() {
  const { refId = '' } = useParams();
  const navigate = useNavigate();
  const [queryRef, setQueryRef] = useState(refId);
  const [record, setRecord] = useState<LiveSlipVerification | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFoundMsg, setNotFoundMsg] = useState('');

  useEffect(() => {
    setQueryRef(refId);
    let active = true;
    const clean = refId.trim();
    if (!clean) {
      setLoading(false);
      setRecord(null);
      setNotFoundMsg('');
      return;
    }
    setLoading(true);
    setNotFoundMsg('');
    apiClient
      .get<LiveSlipVerification>(`/verify/${encodeURIComponent(clean)}`)
      .then((res) => {
        if (!active) return;
        setRecord(res.data);
      })
      .catch((err) => {
        if (!active) return;
        setRecord(null);
        setNotFoundMsg(extractVerifyError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refId]);

  const handleLookup = (e: FormEvent) => {
    e.preventDefault();
    const clean = queryRef.trim().toUpperCase();
    if (!clean) return;
    navigate(`/verify/${encodeURIComponent(clean)}`);
  };

  const cleanRef = refId.trim();
  const verifyUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/verify/${encodeURIComponent(cleanRef)}`
      : `https://maca.ac.in/verify/${encodeURIComponent(cleanRef)}`;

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
        <GlassCard variant="strong" padding="lg" className="w-full max-w-2xl space-y-5">
          <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 theme-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={queryRef}
                onChange={(e) => setQueryRef(e.target.value)}
                placeholder="Enter Slip Reference ID (e.g., MACA-BON-2026-XXXXXX)"
                className="glass-input w-full rounded-xl pl-10 pr-3.5 py-2.5 text-xs font-mono theme-text"
              />
            </div>
            <GlassButton type="submit" variant="gold" size="sm" icon={<QrCode className="w-4 h-4" />}>
              Verify Slip
            </GlassButton>
          </form>

          {loading ? (
            <div className="text-center py-10 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-gold mx-auto" />
              <p className="text-xs theme-text-muted">
                Verifying reference <code className="font-mono">{cleanRef}</code> against live department ledger…
              </p>
            </div>
          ) : !cleanRef ? (
            <div className="text-center py-8 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-gold/15 border border-gold/40 flex items-center justify-center text-gold mx-auto">
                <QrCode className="w-7 h-7" />
              </div>
              <h1 className="text-xl font-bold theme-text">Verify a Department Slip</h1>
              <p className="text-xs theme-text-muted max-w-md mx-auto leading-relaxed">
                Paste any Bonafide Certificate, Duty Leave, or Leave reference ID above (for example{' '}
                <code className="font-mono text-gold">MACA-BON-2026-XXXXXX</code>) or scan the QR code printed on a student&apos;s slip.
              </p>
            </div>
          ) : record ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gold/25">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
                      record.valid
                        ? 'bg-status-green/20 border-status-green/50 text-status-green'
                        : 'bg-status-amber/20 border-status-amber/50 text-status-amber'
                    }`}
                  >
                    {record.valid ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
                  </div>
                  <div>
                    <StatusPill tone={record.valid ? 'green' : 'amber'}>
                      <CheckCircle2 className="w-3 h-3" />{' '}
                      {record.valid ? 'Authentic · HOD Approved' : `Status: ${record.status}`}
                    </StatusPill>
                    <h1 className="text-lg font-bold theme-text mt-1">{record.refId}</h1>
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-white shrink-0 w-fit">
                  <QRCodeSVG value={verifyUrl} size={84} fgColor="#3E1018" />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                {[
                  ['Document Type', record.type],
                  ['Department', COLLEGE_INFO.departmentName],
                  ['Issued To', record.holderName],
                  ['Academic Programme', record.programme],
                  ['Approval Status', record.status],
                  ['Timestamp (UTC)', new Date(record.issuedAtUtc).toLocaleString()],
                ].map(([label, val]) => (
                  <div key={label} className="rounded-xl theme-chip border theme-border p-3">
                    <div className="text-[10px] uppercase tracking-wider theme-text-muted">{label}</div>
                    <div className="theme-text font-medium mt-0.5">{val}</div>
                  </div>
                ))}
              </div>

              <p className="text-[11px] theme-text-muted text-center">
                Per Zero-Leak policy, this public endpoint exposes only validity status, reference ID, holder name, programme, and approval timestamp — no phone, email, or address.
              </p>
            </div>
          ) : (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-status-red/20 border border-status-red/45 flex items-center justify-center text-status-red mx-auto">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h1 className="text-xl font-bold theme-text">Slip Reference Not Found</h1>
              <p className="text-xs theme-text-muted max-w-md mx-auto">
                {notFoundMsg || `No issued slip matches reference ${cleanRef}.`}
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-2">
                <Link to="/verify">
                  <GlassButton variant="ghost" size="sm">Clear &amp; Search Again</GlassButton>
                </Link>
                <Link to="/">
                  <GlassButton variant="gold" size="sm">Back to Portal</GlassButton>
                </Link>
              </div>
            </div>
          )}
        </GlassCard>
      </main>
    </div>
  );
}
