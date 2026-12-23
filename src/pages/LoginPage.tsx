import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Eye,
  EyeOff,
  GraduationCap,
  Briefcase,
  ShieldCheck,
  Info,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import campusHero from '@/assets/campus-hero.jpg';
import { BrandMark } from '@/components/shared/BrandMark';
import { Button, ErrorBanner, Input, Modal } from '@/components/ui';
import { useErpStore } from '@/store/useErpStore';
import { ROLE_HOME } from '@/routes/navigation';
import { delay } from '@/services/mockApi';
import type { UserRole } from '@/types/erp';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid institutional email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  rememberMe: z.boolean().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const DEMO_ACCOUNTS: Array<{
  role: UserRole;
  title: string;
  name: string;
  email: string;
  meta: string;
  icon: typeof GraduationCap;
}> = [
  {
    role: 'student',
    title: 'Student',
    name: 'Ayaan Shaikh',
    email: 'student@demo.maca.erp',
    meta: 'TY BCA · Sem V · Div A (P1)',
    icon: GraduationCap,
  },
  {
    role: 'staff',
    title: 'Faculty / Staff',
    name: 'Prof. Farhan Qureshi',
    email: 'staff@demo.maca.erp',
    meta: 'Assistant Professor · CS & Appl.',
    icon: Briefcase,
  },
  {
    role: 'hod',
    title: 'HOD',
    name: 'Dr. Naseem Siddiqui',
    email: 'hod@demo.maca.erp',
    meta: 'Head of Dept. · BCA & BCS',
    icon: ShieldCheck,
  },
];

export function LoginPage() {
  const navigate = useNavigate();
  const session = useErpStore((s) => s.session);
  const login = useErpStore((s) => s.login);
  const resetDemoData = useErpStore((s) => s.resetDemoData);
  const pushToast = useErpStore((s) => s.pushToast);

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'student@demo.maca.erp',
      password: 'Demo@123',
      rememberMe: true,
    },
  });

  if (session) {
    return <Navigate to={ROLE_HOME[session.role]} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    setSubmitting(true);
    await delay(320);
    const result = login(values.email, values.password, Boolean(values.rememberMe));
    setSubmitting(false);

    if (!result.ok) {
      setAuthError(result.error);
      return;
    }

    pushToast({
      title: `Signed in as ${result.user.name}`,
      description: `Redirected to ${result.user.role.toUpperCase()} portal.`,
      variant: 'success',
    });
    navigate(ROLE_HOME[result.user.role], { replace: true });
  };

  const selectDemoAccount = (email: string) => {
    setAuthError(null);
    setValue('email', email, { shouldValidate: true });
    setValue('password', 'Demo@123', { shouldValidate: true });
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim().includes('@')) return;
    setForgotSent(true);
  };

  return (
    <div className="min-h-screen bg-ivory flex flex-col lg:flex-row">
      {/* Left Institutional Visual Panel */}
      <div className="relative lg:w-[46%] xl:w-[50%] min-h-[260px] lg:min-h-screen overflow-hidden bg-forest shrink-0">
        <img
          src={campusHero}
          alt="Maulana Azad College heritage campus architecture"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(18,59,53,0.45) 0%, rgba(18,59,53,0.35) 38%, rgba(13,43,39,0.92) 100%)',
          }}
        />
        <div className="relative z-10 h-full flex flex-col justify-between p-6 sm:p-10 text-white">
          <div>
            <BrandMark light />
          </div>

          <div className="max-w-lg pt-12 lg:pt-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-gold/45 text-[11px] font-medium text-gold-soft mb-4">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" />
              Departmental ERP Pilot · Session 2026–27
            </div>
            <h1 className="text-2xl sm:text-[32px] font-bold font-heading leading-tight text-white">
              Maulana Azad College of Arts, Science &amp; Commerce
            </h1>
            <p className="text-sm text-white/85 mt-2.5 leading-relaxed">
              Aurangabad — Integrated academic workspace prototype for the{' '}
              <strong className="font-semibold text-white">BCA &amp; BCS</strong> programmes
              covering attendance, assignments, LLE assessments, labs, projects, and departmental governance.
            </p>
            <div className="grid grid-cols-3 gap-4 mt-7 pt-5 border-t border-white/15">
              <div>
                <p className="text-lg font-bold font-heading text-gold tabular-nums">2</p>
                <p className="text-[11px] text-white/75">Pilot Programmes</p>
              </div>
              <div>
                <p className="text-lg font-bold font-heading text-gold tabular-nums">FY–TY</p>
                <p className="text-[11px] text-white/75">Semesters I–VI</p>
              </div>
              <div>
                <p className="text-lg font-bold font-heading text-gold tabular-nums">3</p>
                <p className="text-[11px] text-white/75">Role Portals</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Authentication Form */}
      <div className="flex-1 flex flex-col justify-center items-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-[440px]">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-ink font-heading">Sign in to MACA ERP</h2>
            <p className="text-sm text-muted mt-1">
              Enter your institutional credentials or choose a fictional demo role below.
            </p>
          </div>

          <div className="bg-surface border border-border rounded-xl shadow-(--shadow-card) p-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {authError && <ErrorBanner message={authError} />}

              <Input
                id="login-email"
                type="email"
                label="Institutional Email"
                placeholder="name@demo.maca.erp"
                required
                autoComplete="email"
                error={errors.email?.message}
                {...register('email')}
              />

              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  label="Password"
                  placeholder="Enter password"
                  required
                  autoComplete="current-password"
                  error={errors.password?.message}
                  className="pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-[30px] p-1 text-muted hover:text-ink cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs pt-0.5">
                <label className="inline-flex items-center gap-2 text-ink cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="rounded border-border-strong accent-forest h-3.5 w-3.5"
                    {...register('rememberMe')}
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotSent(false);
                    setForgotEmail('');
                    setForgotOpen(true);
                  }}
                  className="font-medium text-secondary hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className="w-full"
              >
                Sign In
              </Button>
            </form>
          </div>

          {/* Demo Account Selection */}
          <div className="mt-5">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Quick Demo Account Selection
              </p>
              <span className="text-[11px] text-muted font-mono">Demo@123</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acct) => {
                const Icon = acct.icon;
                return (
                  <button
                    key={acct.role}
                    type="button"
                    onClick={() => selectDemoAccount(acct.email)}
                    className="text-left p-3 rounded-lg bg-surface border border-border hover:border-secondary hover:bg-sage-soft/50 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-1.5 text-forest font-semibold text-xs">
                      <Icon className="h-3.5 w-3.5 text-secondary shrink-0" />
                      <span>{acct.title}</span>
                    </div>
                    <p className="text-[11.5px] font-medium text-ink mt-1 truncate">{acct.name}</p>
                    <p className="text-[10.5px] text-muted truncate">{acct.meta}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prototype Notice */}
          <div className="mt-5 flex items-start gap-2.5 p-3 rounded-lg bg-sage-soft/70 border border-sage text-[11.5px] text-forest/90">
            <Info className="h-4 w-4 text-secondary shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="font-semibold">Simulated Authentication Notice:</strong> This is a
              frontend UX prototype for stakeholder validation. Credentials and workflows run
              client-side using LocalStorage and are not production security.
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  pushToast({ title: 'Demo data restored', variant: 'info' });
                }}
                className="inline-flex items-center gap-1 ml-2 font-semibold text-secondary hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" /> Reset Demo Data
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Password Reset Request (Demo)"
        subtitle="Simulated recovery workflow for prototype demonstration."
        size="sm"
        footer={
          forgotSent ? (
            <Button onClick={() => setForgotOpen(false)}>Back to Sign In</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => setForgotOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" form="forgot-form">
                Send Reset Link
              </Button>
            </>
          )
        }
      >
        {forgotSent ? (
          <div className="text-sm text-ink space-y-2 py-2">
            <p className="font-medium text-success">Simulated reset link generated.</p>
            <p className="text-xs text-muted leading-relaxed">
              In the production ASP.NET Core backend, a time-limited token link would be emailed to{' '}
              <span className="font-medium text-ink">{forgotEmail}</span>. For this demo, please
              use password <span className="font-mono font-semibold text-ink">Demo@123</span>.
            </p>
          </div>
        ) : (
          <form id="forgot-form" onSubmit={handleForgotSubmit} className="space-y-3">
            <p className="text-xs text-muted">
              Enter your registered institutional email to preview the reset flow.
            </p>
            <Input
              id="forgot-email"
              type="email"
              label="Registered Email"
              placeholder="student@demo.maca.erp"
              required
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
            />
          </form>
        )}
      </Modal>
    </div>
  );
}
