import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { COLLEGE_INFO, ROLE_HOME } from '@/config/constants';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassCard, StatusPill } from '@/components/glass';

export function FirstLoginResetPage() {
  const { user, pendingTempPassword, resetPasswordFirstLogin, logout } = useAuthStore();
  const pushToast = useToastStore((s) => s.pushToast);
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [askCurrentPw, setAskCurrentPw] = useState(!pendingTempPassword);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const checks = useMemo(
    () => [
      { label: 'At least 8 characters', ok: newPassword.length >= 8 },
      { label: 'Contains uppercase letter', ok: /[A-Z]/.test(newPassword) },
      { label: 'Contains a number', ok: /\d/.test(newPassword) },
      { label: 'Contains special symbol (@, #, $, !)', ok: /[^A-Za-z0-9]/.test(newPassword) },
      { label: 'Passwords match', ok: Boolean(newPassword) && newPassword === confirmPassword },
    ],
    [newPassword, confirmPassword],
  );

  const score = checks.filter((c) => c.ok).length;
  const allValid = score === checks.length && (!askCurrentPw || currentPassword.length > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (askCurrentPw && !currentPassword) {
      setError('Please enter your current temporary password.');
      return;
    }
    if (!allValid) {
      setError('Please satisfy all password policy checks below.');
      return;
    }
    setLoading(true);
    const res = await resetPasswordFirstLogin(newPassword, askCurrentPw ? currentPassword : undefined);
    setLoading(false);
    if (!res.ok) {
      if (res.needsCurrentPassword) setAskCurrentPw(true);
      setError(res.error || 'Could not update password.');
      return;
    }
    pushToast({
      title: 'Password Updated',
      description: 'Your account is now active. Welcome to MACA BCA & BCS ERP!',
      variant: 'success',
    });
    navigate(user ? ROLE_HOME[user.role] : '/', { replace: true });
  };

  return (
    <div className="min-h-screen hero-campus-backdrop flex items-center justify-center p-4">
      <GlassCard variant="strong" padding="lg" className="w-full max-w-lg">
        <div className="flex items-center gap-3 mb-5">
          <img src={COLLEGE_INFO.logoUrl} alt="MACA Crest" className="w-11 h-11 rounded-full bg-white ring-2 ring-gold/65" />
          <div>
            <StatusPill tone="amber">Mandatory First-Time Setup</StatusPill>
            <h1 className="text-xl font-bold text-ivory mt-1">Replace Temporary Password</h1>
          </div>
        </div>

        <p className="text-xs text-ivory-muted mb-5 leading-relaxed">
          Hello <strong className="text-ivory">{user?.name}</strong> ({user?.loginId}). Because your account was onboarded with a temporary password, policy requires setting a strong personal password before accessing any module.
        </p>

        {error && (
          <div className="mb-4 rounded-xl bg-status-red/15 border border-status-red/45 px-3.5 py-2.5 text-xs font-medium text-status-red">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {askCurrentPw && (
            <div>
              <label className="block text-xs font-medium text-ivory-soft mb-1.5">Current Temporary Password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter the temporary password issued by HOD"
                className="w-full h-11 px-4 rounded-xl glass-input text-sm"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-ivory-soft mb-1.5">New Strong Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Create a unique password"
              className="w-full h-11 px-4 rounded-xl glass-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ivory-soft mb-1.5">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full h-11 px-4 rounded-xl glass-input text-sm"
            />
          </div>

          {/* Strength Bar */}
          <div>
            <div className="flex justify-between text-[11px] text-ivory-muted mb-1.5">
              <span>Password Strength</span>
              <span className="text-gold-bright font-semibold">{score}/5 checks</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden flex gap-1">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className={`flex-1 rounded-full transition-colors ${
                    idx < score
                      ? score <= 2
                        ? 'bg-status-red'
                        : score <= 4
                          ? 'bg-status-amber'
                          : 'bg-status-green'
                      : 'bg-transparent'
                  }`}
                />
              ))}
            </div>
            <div className="mt-3 space-y-1.5">
              {checks.map((c) => (
                <div key={c.label} className={`flex items-center gap-2 text-xs font-medium ${c.ok ? 'text-status-green' : 'text-ivory-muted'}`}>
                  <CheckCircle2 className={`w-3.5 h-3.5 ${c.ok ? 'text-status-green' : 'text-ivory-muted/45'}`} />
                  {c.label}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <GlassButton
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              disabled={!allValid}
              icon={<KeyRound className="w-4 h-4" />}
              className="flex-1"
            >
              Save &amp; Enter Workspace
            </GlassButton>
            <GlassButton
              type="button"
              variant="ghost"
              size="lg"
              icon={<LogOut className="w-4 h-4" />}
              onClick={() => { logout(); navigate('/login'); }}
            >
              Exit
            </GlassButton>
          </div>
        </form>

        <div className="mt-5 pt-4 border-t border-gold/15 flex items-center gap-2 text-[11px] text-ivory-muted">
          <ShieldCheck className="w-4 h-4 text-gold shrink-0" />
          <span>Logged immutably to departmental <code className="text-gold-soft">audit_logs</code> (Argon2id hashed server-side).</span>
        </div>
      </GlassCard>
    </div>
  );
}
