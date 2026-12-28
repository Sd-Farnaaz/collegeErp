import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  IdCard,
  ImagePlus,
  Lock,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { COLLEGE_INFO } from '@/config/constants';
import { endpoints, type BackendPublicCohortDto } from '@/services/endpoints';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassCard, StatusPill, ThemeToggle } from '@/components/glass';

async function compressIdCardToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file. Please select a JPG or PNG photo.'));
      img.onload = () => {
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image compression failed.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        resolve(compressed);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function RegisterPage() {
  const pushToast = useToastStore((s) => s.pushToast);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cohorts, setCohorts] = useState<BackendPublicCohortDto[]>([]);
  const [loadingCohorts, setLoadingCohorts] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    collegePrn: '',
    universityPrn: '',
    rollNo: '',
    dob: '2005-06-15',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    cohortId: '',
    batch: 'P1',
    admissionYear: String(new Date().getFullYear()),
    guardianName: '',
    guardianRelation: 'Parent',
    parentPhone: '',
    idCardPhotoDataUrl: '',
  });

  useEffect(() => {
    setLoadingCohorts(true);
    void endpoints.auth
      .publicCohorts()
      .then((res) => {
        const rows = Array.isArray(res.data) ? res.data : [];
        setCohorts(rows);
        if (rows.length > 0) {
          setForm((p) => ({
            ...p,
            cohortId: p.cohortId || rows[0].id,
            batch: rows[0].batches?.[0] || 'P1',
          }));
        }
      })
      .catch(() => {
        setError('Could not load active BCA/BCS classes from the server. Please refresh in a moment.');
      })
      .finally(() => setLoadingCohorts(false));
  }, []);

  const selectedCohort = useMemo(
    () => cohorts.find((c) => c.id === form.cohortId) ?? null,
    [cohorts, form.cohortId],
  );

  const handleCohortChange = (cohortId: string) => {
    const match = cohorts.find((c) => c.id === cohortId);
    setForm((p) => ({
      ...p,
      cohortId,
      batch: match?.batches?.[0] || 'P1',
    }));
  };

  const handlePhotoChange = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (JPG, PNG, or WEBP) of your College ID Card.');
      return;
    }
    try {
      const dataUrl = await compressIdCardToDataUrl(file);
      if (dataUrl.length > 2_600_000) {
        setError('ID card image is still too large after compression. Choose a smaller photo.');
        return;
      }
      setForm((p) => ({ ...p, idCardPhotoDataUrl: dataUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process ID card photo.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (form.fullName.trim().length < 3) {
      setError('Enter your full name exactly as printed on your College ID card.');
      return;
    }
    if (!form.email.includes('@') || !form.email.includes('.')) {
      setError('Enter a valid email address (you will use this email to sign in).');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      setError('Enter a valid 10-digit Indian mobile number for Student Phone.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.parentPhone.trim())) {
      setError('Enter a valid 10-digit Indian mobile number for Parent / Guardian Phone.');
      return;
    }
    if (!form.collegePrn.trim() || !form.rollNo.trim()) {
      setError('College PRN and Roll Number are required.');
      return;
    }
    if (!form.cohortId) {
      setError('Select your enrolled class (BCA 1st/2nd/3rd Year or BCS 1st/2nd/3rd Year).');
      return;
    }
    if (!form.guardianName.trim()) {
      setError('Parent / Guardian Name is required.');
      return;
    }
    if (!form.idCardPhotoDataUrl) {
      setError('Upload a clear photo of your College ID Card for HOD verification.');
      return;
    }

    setSubmitting(true);
    try {
      await endpoints.auth.register({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim(),
        collegePrn: form.collegePrn.trim().toUpperCase(),
        universityPrn: form.universityPrn.trim() ? form.universityPrn.trim().toUpperCase() : undefined,
        rollNo: form.rollNo.trim().toUpperCase(),
        dob: form.dob,
        gender: form.gender,
        batch: form.batch,
        admissionYear: form.admissionYear.trim(),
        cohortId: form.cohortId,
        guardianName: form.guardianName.trim(),
        guardianRelation: form.guardianRelation.trim() || 'Parent',
        parentPhone: form.parentPhone.trim(),
        idCardPhotoDataUrl: form.idCardPhotoDataUrl,
      });
      setSubmitted(true);
      pushToast({
        title: 'Registration Submitted',
        description: 'Sent to HOD for verification. You can log in once approved.',
        variant: 'success',
      });
    } catch (err) {
      const e = err && typeof err === 'object' ? (err as { detail?: string; title?: string }) : {};
      setError(e.detail || e.title || 'Registration failed. Please check your details and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen hero-campus-backdrop flex flex-col">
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
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium theme-text-soft hover:theme-gold transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        {submitted ? (
          <GlassCard variant="strong" padding="lg" className="max-w-lg w-full text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-status-green/20 border border-status-green/50 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-[#86EFAC]" />
            </div>
            <StatusPill tone="gold">Pending HOD Verification</StatusPill>
            <h1 className="text-2xl font-bold text-ivory">Registration Submitted!</h1>
            <p className="text-xs text-ivory-soft leading-relaxed">
              Thank you, <strong>{form.fullName}</strong>. Your details, selected class (
              <strong>{selectedCohort?.label ?? 'Selected Class'}</strong>), and College ID Card photo have been sent to{' '}
              <strong>Dr. Syed Abeduddin (HOD)</strong> for verification.
            </p>
            <div className="rounded-xl bg-white/5 border border-gold/25 p-3.5 text-left text-[11px] text-ivory-muted space-y-1.5">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <span>You can sign in with <strong>{form.email.toLowerCase()}</strong> and your chosen password once the HOD approves your request.</span>
              </div>
              <div className="flex items-start gap-2">
                <Lock className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <span>If you ever forget your password, please <strong>physically visit the HOD office</strong> with your College ID card for a reset.</span>
              </div>
            </div>
            <Link to="/login" className="inline-block w-full">
              <GlassButton variant="primary" size="lg" className="w-full">
                Return to Sign In
              </GlassButton>
            </Link>
          </GlassCard>
        ) : (
          <GlassCard variant="strong" padding="lg" className="max-w-4xl w-full space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gold/20 pb-4">
              <div>
                <StatusPill tone="gold" className="mb-2">One-Time Student Registration</StatusPill>
                <h1 className="text-2xl font-bold text-ivory">Enroll for MACA BCA &amp; BCS ERP</h1>
                <p className="text-xs text-ivory-muted mt-1">
                  Register once with your College ID Card. After HOD verification, you&apos;ll automatically receive only your class&apos;s notes, assignments, timetable &amp; LLE exams.
                </p>
              </div>
              <Link to="/login" className="text-xs font-semibold text-gold-soft hover:text-gold-bright">
                Already verified? Sign In →
              </Link>
            </div>

            {error && (
              <div className="rounded-xl bg-status-red/22 border border-status-red/50 px-3.5 py-2.5 text-xs text-[#FFD9D9] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-[#FCA5A5]" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Academic Class Selection */}
              <div className="rounded-xl p-4 bg-white/5 border border-gold/25 space-y-3">
                <div className="text-xs font-bold text-gold-soft flex items-center gap-2">
                  <IdCard className="w-4 h-4" /> Academic Class &amp; Identity (Determines Your Notes, Assignments, LLE &amp; Timetable)
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-ivory-soft mb-1">Class / Programme &amp; Year *</label>
                    <select
                      value={form.cohortId}
                      onChange={(e) => handleCohortChange(e.target.value)}
                      disabled={loadingCohorts || cohorts.length === 0}
                      className="w-full h-10 px-3 rounded-xl glass-input text-xs"
                    >
                      {loadingCohorts ? (
                        <option value="">Loading classes…</option>
                      ) : cohorts.length === 0 ? (
                        <option value="">No active classes available</option>
                      ) : (
                        cohorts.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-ivory-soft mb-1">Lab Batch *</label>
                    <select
                      value={form.batch}
                      onChange={(e) => setForm((p) => ({ ...p, batch: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl glass-input text-xs"
                    >
                      {(selectedCohort?.batches ?? ['P1', 'P2', 'P3']).map((b) => (
                        <option key={b} value={b}>
                          Batch {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-ivory-soft mb-1">Admission Year *</label>
                    <input
                      value={form.admissionYear}
                      onChange={(e) => setForm((p) => ({ ...p, admissionYear: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                      placeholder="2026"
                      className="w-full h-10 px-3 rounded-xl glass-input text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-ivory-soft mb-1">College PRN *</label>
                    <input
                      value={form.collegePrn}
                      onChange={(e) => setForm((p) => ({ ...p, collegePrn: e.target.value }))}
                      placeholder="e.g. 2026BCA042"
                      className="w-full h-10 px-3 rounded-xl glass-input text-xs font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-ivory-soft mb-1">University PRN (Optional)</label>
                    <input
                      value={form.universityPrn}
                      onChange={(e) => setForm((p) => ({ ...p, universityPrn: e.target.value }))}
                      placeholder="Dr. BAMU PRN"
                      className="w-full h-10 px-3 rounded-xl glass-input text-xs font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-ivory-soft mb-1">Roll No *</label>
                    <input
                      value={form.rollNo}
                      onChange={(e) => setForm((p) => ({ ...p, rollNo: e.target.value }))}
                      placeholder="e.g. 16"
                      className="w-full h-10 px-3 rounded-xl glass-input text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-ivory-soft mb-1">Gender *</label>
                    <select
                      value={form.gender}
                      onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value as 'Male' | 'Female' | 'Other' }))}
                      className="w-full h-10 px-3 rounded-xl glass-input text-xs"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Personal & Login Credentials */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className="block text-[11px] text-ivory-soft mb-1">Full Name *</label>
                  <input
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="As per College ID Card"
                    className="w-full h-10 px-3 rounded-xl glass-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-ivory-soft mb-1">Email Address (Login ID) *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="yourname@gmail.com"
                    className="w-full h-10 px-3 rounded-xl glass-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-ivory-soft mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    value={form.dob}
                    onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl glass-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-ivory-soft mb-1">Password (min 8 chars) *</label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={form.password}
                      onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                      placeholder="Choose a strong password"
                      className="w-full h-10 pl-3 pr-9 rounded-xl glass-input text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ivory-muted hover:text-ivory cursor-pointer"
                    >
                      {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-ivory-soft mb-1">Confirm Password *</label>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={form.confirmPassword}
                    onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                    placeholder="Re-enter password"
                    className="w-full h-10 px-3 rounded-xl glass-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-ivory-soft mb-1">Student Mobile (10-digit) *</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                    placeholder="98XXXXXXXX"
                    className="w-full h-10 px-3 rounded-xl glass-input text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-ivory-soft mb-1">Parent / Guardian Name *</label>
                  <input
                    value={form.guardianName}
                    onChange={(e) => setForm((p) => ({ ...p, guardianName: e.target.value }))}
                    placeholder="Parent full name"
                    className="w-full h-10 px-3 rounded-xl glass-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-ivory-soft mb-1">Relation</label>
                  <select
                    value={form.guardianRelation}
                    onChange={(e) => setForm((p) => ({ ...p, guardianRelation: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl glass-input text-xs"
                  >
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Guardian">Guardian</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-ivory-soft mb-1">Parent Mobile (10-digit) *</label>
                  <input
                    value={form.parentPhone}
                    onChange={(e) => setForm((p) => ({ ...p, parentPhone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                    placeholder="98XXXXXXXX"
                    className="w-full h-10 px-3 rounded-xl glass-input text-xs font-mono"
                  />
                </div>
              </div>

              {/* College ID Card Photo Upload */}
              <div className="rounded-xl p-4 bg-white/5 border border-dashed border-gold/40 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-gold-soft">College ID Card Photo *</div>
                    <p className="text-[11px] text-ivory-muted">
                      Mandatory for HOD verification. Automatically compressed to JPG for fast upload.
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handlePhotoChange(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <div className="flex gap-2">
                    <GlassButton
                      type="button"
                      variant="gold"
                      size="sm"
                      icon={<ImagePlus className="w-3.5 h-3.5" />}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {form.idCardPhotoDataUrl ? 'Change Photo' : 'Upload ID Card'}
                    </GlassButton>
                    {form.idCardPhotoDataUrl && (
                      <GlassButton
                        type="button"
                        variant="ghost"
                        size="sm"
                        icon={<Trash2 className="w-3.5 h-3.5 text-rose-400" />}
                        onClick={() => setForm((p) => ({ ...p, idCardPhotoDataUrl: '' }))}
                      >
                        Remove
                      </GlassButton>
                    )}
                  </div>
                </div>
                {form.idCardPhotoDataUrl && (
                  <div className="rounded-xl overflow-hidden border border-gold/30 max-w-sm bg-black/30">
                    <img
                      src={form.idCardPhotoDataUrl}
                      alt="College ID Card Preview"
                      className="w-full max-h-48 object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-status-amber/12 border border-status-amber/40 px-3.5 py-2.5 text-[11px] text-[#FCD48B] flex items-start gap-2">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Password Policy:</strong> Registration is one-time only. Remember your email &amp; password — students do not have online Forgot Password reset. If forgotten, visit the HOD office physically with your College ID card.
                </span>
              </div>

              <GlassButton
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                icon={<UserPlus className="w-4 h-4" />}
                className="w-full"
              >
                Submit Registration for HOD Verification
              </GlassButton>
            </form>
          </GlassCard>
        )}
      </main>
    </div>
  );
}
