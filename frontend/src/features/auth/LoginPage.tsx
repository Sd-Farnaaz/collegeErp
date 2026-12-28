import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from 'lucide-react';
import { COLLEGE_INFO, ROLE_HOME } from '@/config/constants';
import { endpoints } from '@/services/endpoints';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassCard, StatusPill, ThemeToggle } from '@/components/glass';
import type { UserRole } from '@/types/erp';

type AuthMode = 'login' | 'forgot';

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function LoginPage() {
  const [params] = useSearchParams();
  const roleParam = params.get('role') as UserRole | null;
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const { login, getLockoutStatus, requestPasswordOtp, verifyOtpAndReset, demoOtpCode } = useAuthStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [mode, setMode] = useState<AuthMode>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lockedUntil, setLockedUntil] = useState<string | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);

  // OTP Forgot Password state
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    const status = getLockoutStatus(identifier);
    setLockedUntil(status.locked ? status.lockedUntil : null);
  }, [identifier, getLockoutStatus]);

  useEffect(() => {
    // Pre-warm Render backend while the user enters credentials so login responds immediately
    if (endpoints.isApiMode()) {
      void endpoints.health.check(true).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (!lockedUntil) {
      setRemainingMs(0);
      return;
    }
    const tick = () => {
      const diff = new Date(lockedUntil).getTime() - Date.now();
      setRemainingMs(diff > 0 ? diff : 0);
      if (diff <= 0) setLockedUntil(null);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [lockedUntil]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Enter your College PRN / Employee ID or email and password.');
      return;
    }
    setLoading(true);
    const result = await login(identifier, password, rememberMe);
    setLoading(false);

    if (!result.ok) {
      setError(result.error || 'Authentication failed.');
      if (result.lockedUntil) setLockedUntil(result.lockedUntil);
      return;
    }

    if (result.mustResetPassword) {
      pushToast({
        title: 'First-Time Security Reset Required',
        description: 'Replace your temporary password before entering the workspace.',
        variant: 'warning',
      });
      navigate('/auth/first-reset', { replace: true });
      return;
    }

    pushToast({
      title: 'Signed In Successfully',
      description: 'Authenticated session active with in-memory JWT rotation.',
      variant: 'success',
    });
    const dest = from && from !== '/login' ? from : ROLE_HOME[result.role!];
    navigate(dest, { replace: true });
  };

  const handleRequestOtp = async () => {
    setError('');
    if (!identifier.trim()) {
      setError('Enter your registered email or PRN / Employee ID.');
      return;
    }
    setLoading(true);
    const res = await requestPasswordOtp(identifier);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Could not send OTP.');
      return;
    }
    setOtpSent(true);
    pushToast({
      title: res.demoOtp ? 'Verification OTP Generated' : 'OTP Request Sent',
      description: res.demoOtp
        ? `Use 6-digit verification code: ${res.demoOtp}`
        : 'If an active account matches, an OTP has been generated. Contact HOD if no code appears.',
      variant: 'info',
    });
  };

  const handleVerifyReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await verifyOtpAndReset(identifier, otpInput, newPassword);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'OTP reset failed.');
      return;
    }
    pushToast({
      title: 'Password Reset Complete',
      description: 'Any previous lockout has been cleared. You may now sign in.',
      variant: 'success',
    });
    setMode('login');
    setOtpSent(false);
    setOtpInput('');
    setNewPassword('');
    setPassword('');
    setLockedUntil(null);
  };

  const isLocked = Boolean(lockedUntil && remainingMs > 0);

  return (
    <div className="min-h-screen hero-campus-backdrop flex flex-col">
      {/* Top Minimal Bar */}
      <header className="px-4 sm:px-8 py-4 flex items-center justify-between theme-topbar">
        <Link to="/" className="flex items-center gap-3 group">
          <img
            src={COLLEGE_INFO.logoUrl}
            alt="Maulana Azad College Crest"
            className="w-10 h-10 rounded-full bg-white ring-2 ring-gold/70"
          />
          <div className="leading-tight">
            <div className="text-sm font-bold theme-text">{COLLEGE_INFO.shortName}</div>
            <div className="text-[10px] theme-gold hidden sm:block">{COLLEGE_INFO.departmentName}</div>
          </div>
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium theme-text-soft hover:theme-gold transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Home
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-4xl grid lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Institutional Glass Panel */}
          <GlassCard variant="strong" padding="lg" className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <StatusPill tone="gold" className="mb-4">Secure Portal Access</StatusPill>
              <h1 className="text-2xl font-bold text-ivory leading-tight">
                {mode === 'login' ? 'Sign in to BCA & BCS ERP' : 'OTP Password Recovery'}
              </h1>
              <p className="text-xs text-ivory-muted mt-2 leading-relaxed">
                {mode === 'login'
                  ? 'New students can submit one-time registration with their College ID Card for HOD verification. Login activates once HOD accepts your account.'
                  : 'Password recovery via OTP is strictly for Faculty & HOD accounts. Students must physically visit the HOD office with their College ID card to reset a forgotten password.'}
              </p>

              {/* Institutional Access Note */}
              <div className="mt-6 rounded-xl p-3.5 bg-white/5 border border-gold/25 space-y-1.5">
                <div className="text-[11px] font-semibold text-gold-soft">
                  Official Department Portal · Maulana Azad College
                </div>
                <p className="text-[11px] text-ivory-muted leading-relaxed">
                  Role-based access for Students, Faculty, and HOD of {COLLEGE_INFO.departmentName}.
                  {roleParam ? ` Selected portal: ${roleParam.toUpperCase()}.` : ''}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gold/15 text-[11px] text-ivory-muted space-y-1.5">
              <div className="flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-gold shrink-0" />
                <span>5 failed attempts trigger a <strong>15-min lockout</strong> timer.</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" />
                <span>Students: Register once &amp; wait for HOD verification.</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-gold shrink-0" />
                <span>Forgot student password? Visit HOD office physically.</span>
              </div>
            </div>
          </GlassCard>

          {/* Right Form Glass Panel */}
          <GlassCard className="lg:col-span-7 glass-hero-card" padding="lg">
            {/* Mode Switch */}
            <div className="flex gap-1 p-1 rounded-xl bg-black/35 border border-gold/20 mb-6">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                className={`flex-1 h-9 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  mode === 'login' ? 'bg-burgundy text-ivory border border-gold/35' : 'text-ivory-muted hover:text-ivory'
                }`}
              >
                Password Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('forgot'); setError(''); }}
                className={`flex-1 h-9 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  mode === 'forgot' ? 'bg-burgundy text-ivory border border-gold/35' : 'text-ivory-muted hover:text-ivory'
                }`}
              >
                Forgot Password / OTP
              </button>
            </div>

            {/* Lockout Banner */}
            {isLocked && mode === 'login' && (
              <div className="mb-4 rounded-xl bg-status-red/25 border border-status-red/60 p-3.5 flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-[#FCA5A5] shrink-0" />
                <div className="flex-1 text-xs">
                  <div className="font-semibold text-[#FFD9D9]">Account Temporarily Locked</div>
                  <div className="text-ivory-soft/85 mt-0.5">
                    Too many failed attempts. Retry in{' '}
                    <span className="font-mono font-bold text-gold-bright tabular-nums">
                      {formatCountdown(remainingMs)}
                    </span>{' '}
                    or use <strong>Forgot Password / OTP</strong> to unlock.
                  </div>
                </div>
              </div>
            )}

            {error && !isLocked && (
              <div className="mb-4 rounded-xl bg-status-red/22 border border-status-red/50 px-3.5 py-2.5 text-xs text-[#FFD9D9] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-[#FCA5A5]" />
                <span>{error}</span>
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-ivory-soft mb-1.5">
                    College PRN / Employee ID or Registered Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gold/75 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="e.g. MACA24BCA001 or student@demo.maca.erp"
                      autoComplete="username"
                      className="w-full h-11 pl-10 pr-4 rounded-xl glass-input text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ivory-soft mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gold/75 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="w-full h-11 pl-10 pr-11 rounded-xl glass-input text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ivory-muted hover:text-ivory p-1 cursor-pointer"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-ivory-soft cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded accent-burgundy"
                    />
                    Keep this device signed in
                  </label>
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-gold-soft hover:text-gold-bright font-medium cursor-pointer"
                  >
                    Need help signing in?
                  </button>
                </div>

                <GlassButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={loading}
                  disabled={isLocked}
                  className="w-full mt-2"
                >
                  {isLocked ? `Locked (${formatCountdown(remainingMs)})` : 'Sign In Securely'}
                </GlassButton>

                <div className="pt-3 border-t border-gold/15 text-center text-xs text-ivory-muted">
                  New BCA / BCS Student?{' '}
                  <Link to="/register" className="text-gold-soft hover:text-gold-bright font-semibold underline-offset-2 hover:underline">
                    Register for HOD Verification →
                  </Link>
                </div>
              </form>
            ) : (
              <form onSubmit={handleVerifyReset} className="space-y-4">
                <div className="rounded-xl bg-status-amber/15 border border-status-amber/40 px-3.5 py-2.5 text-[11px] text-[#FCD48B] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Students Notice:</strong> Online Forgot Password / OTP is disabled for students. Please physically visit the <strong>HOD Office (Dr. Syed Abeduddin)</strong> with your College ID card to reset your password. OTP recovery below is for <strong>Faculty &amp; HOD only</strong>.
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-medium text-ivory-soft mb-1.5">
                    Faculty / HOD Registered Email or Employee ID
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Enter your registered Email, PRN, or Employee ID"
                      className="flex-1 h-11 px-4 rounded-xl glass-input text-sm"
                    />
                    <GlassButton
                      type="button"
                      variant="gold"
                      size="lg"
                      loading={loading && !otpSent}
                      onClick={handleRequestOtp}
                    >
                      {otpSent ? 'Resend' : 'Send OTP'}
                    </GlassButton>
                  </div>
                </div>

                {otpSent && demoOtpCode ? (
                  <div className="rounded-xl bg-gold/15 border border-gold/45 px-3.5 py-2.5 text-xs flex items-center justify-between">
                    <span className="text-gold-soft">Verification OTP Code:</span>
                    <span className="font-mono font-bold text-sm text-gold-bright tracking-widest">
                      {demoOtpCode}
                    </span>
                  </div>
                ) : otpSent ? (
                  <div className="rounded-xl bg-status-amber/15 border border-status-amber/40 px-3.5 py-2.5 text-xs text-ivory-soft">
                    No active account matched that Email / PRN / Employee ID. Please check your exact registered Email or PRN and try again.
                  </div>
                ) : null}

                {otpSent && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-ivory-soft mb-1.5">6-Digit OTP</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="000000"
                        className="w-full h-11 px-4 rounded-xl glass-input text-sm font-mono tracking-[0.25em]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-ivory-soft mb-1.5">New Password</label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="w-full h-11 px-4 rounded-xl glass-input text-sm"
                      />
                    </div>
                    <GlassButton type="submit" variant="primary" size="lg" loading={loading} className="w-full">
                      Verify OTP &amp; Reset Password
                    </GlassButton>
                  </>
                )}
              </form>
            )}
          </GlassCard>
        </div>
      </main>
    </div>
  );
}
