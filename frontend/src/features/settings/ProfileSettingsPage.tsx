import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Lock, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { endpoints, type BackendMyProfileDto } from '@/services/endpoints';
import { useAuthStore } from '@/store/useAuthStore';
import { useErpStore } from '@/store/useErpStore';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassCard, SectionHeader, StatusPill } from '@/components/glass';

export function ProfileSettingsPage() {
  const { user, updateProfile } = useAuthStore();
  const { db } = useErpStore();
  const pushToast = useToastStore((s) => s.pushToast);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [serverProfile, setServerProfile] = useState<BackendMyProfileDto | null>(null);

  useEffect(() => {
    if (!user || !endpoints.isApiMode()) return;
    void endpoints.auth
      .myProfile()
      .then((res) => setServerProfile(res.data))
      .catch(() => undefined);
  }, [user]);

  const isStudent = user?.role === 'student';
  const isStaff = user?.role === 'staff';
  const isHod = user?.role === 'hod';

  const matchedStudent = db.students.find((s) => s.prn === user?.loginId || s.email === user?.email);
  const matchedFaculty = db.faculty.find((f) => f.employeeId === user?.loginId || f.email === user?.email);

  const [name, setName] = useState(user?.name ?? '');
  const [loginId, setLoginId] = useState(user?.loginId ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [designation, setDesignation] = useState(user?.designation ?? '');
  const [qualification, setQualification] = useState(user?.qualification ?? matchedFaculty?.qualification ?? '');
  const [specialization, setSpecialization] = useState(user?.specialization ?? matchedFaculty?.specialization ?? '');
  const [officeRoom, setOfficeRoom] = useState(user?.officeRoom ?? '');
  const [phone, setPhone] = useState(user?.phone ?? matchedStudent?.phone ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(user?.profilePhotoUrl);

  useEffect(() => {
    if (!serverProfile) return;
    setName(serverProfile.fullName || user?.name || '');
    setEmail(serverProfile.email || user?.email || '');
    setLoginId(serverProfile.collegePrn || serverProfile.employeeId || serverProfile.loginId || user?.loginId || '');
    if (serverProfile.designation) setDesignation(serverProfile.designation);
    if (serverProfile.qualification) setQualification(serverProfile.qualification);
    if (serverProfile.specialization) setSpecialization(serverProfile.specialization);
    if (serverProfile.officeRoom) setOfficeRoom(serverProfile.officeRoom);
    if (serverProfile.phone) setPhone(serverProfile.phone);
    if (serverProfile.address) setAddress(serverProfile.address);
  }, [serverProfile, user?.email, user?.loginId, user?.name]);

  if (!user) return null;

  const classLabel = serverProfile?.programmeCode
    ? `${serverProfile.programmeCode} ${serverProfile.year} · Sem ${serverProfile.semester} (Batch ${serverProfile.batch || 'P1'})`
    : user.programme
      ? `${user.programme} ${user.year} · Sem ${user.semester} (${user.batch || 'P1'})`
      : matchedStudent
        ? `${matchedStudent.programme} ${matchedStudent.year} · Sem ${matchedStudent.semester} (${matchedStudent.batch})`
        : 'BCA / BCS Department';

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        const compressed = ctx
          ? (ctx.drawImage(img, 0, 0, canvas.width, canvas.height), canvas.toDataURL('image/jpeg', 0.82))
          : (reader.result as string);
        setPhotoUrl(compressed);
        updateProfile({ profilePhotoUrl: compressed });
        pushToast({ title: 'Profile Photo Updated', variant: 'success' });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setPhotoUrl(undefined);
    updateProfile({ profilePhotoUrl: undefined });
    pushToast({ title: 'Profile Photo Removed', variant: 'info' });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isStudent) return;
    if (isStaff) {
      updateProfile({
        phone: phone.trim(),
        address: address.trim(),
        qualification: qualification.trim(),
        specialization: specialization.trim(),
        officeRoom: officeRoom.trim(),
        profilePhotoUrl: photoUrl,
      });
    } else {
      updateProfile({
        name: name.trim() || user.name,
        loginId: loginId.trim() || user.loginId,
        email: email.trim() || user.email,
        designation: designation.trim() || user.designation,
        qualification: qualification.trim(),
        specialization: specialization.trim(),
        officeRoom: officeRoom.trim(),
        phone: phone.trim(),
        address: address.trim(),
        profilePhotoUrl: photoUrl,
      });
    }
    pushToast({ title: 'Profile Settings Saved', variant: 'success' });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow={`${user.role.toUpperCase()} PORTAL · ACCOUNT PROFILE`}
        title="Profile & Settings"
        subtitle={
          isStudent
            ? 'Your complete HOD-verified academic record. Password changes are handled exclusively by the HOD office.'
            : isStaff
              ? 'Manage your contact & academic details. Core employment identity is managed by HOD.'
              : 'Full administrative control over your profile and institutional identity.'
        }
      />

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Card (Matches sketch): Avatar circle, Name, Role, ALL info visible, Photo control */}
        <GlassCard variant="strong" className="lg:col-span-4 p-6 flex flex-col items-center text-center space-y-4">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={name}
              className="w-24 h-24 rounded-full object-cover ring-2 ring-[#C7A56A]/80 shadow-xl"
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#641B25] to-[#3E1018] ring-2 ring-[#C7A56A]/75 flex items-center justify-center text-2xl font-bold text-[#F7EFE6] shadow-xl">
              {user.avatarInitials || <UserRound className="w-9 h-9" />}
            </div>
          )}

          <div>
            <h2 className="text-base font-bold theme-text">{name || user.name}</h2>
            <p className="text-xs theme-gold font-semibold mt-0.5 capitalize">
              {isStudent ? 'Student' : isHod ? 'Head of Department (HOD)' : 'Professor'}
            </p>
            <div className="mt-2 flex justify-center">
              <StatusPill tone="gold">
                {isHod ? 'Full Edit Access' : isStaff ? 'Professor Profile' : 'HOD Verified Record'}
              </StatusPill>
            </div>
          </div>

          {/* All verified information visible directly in left column */}
          <div className="w-full text-left text-[11.5px] rounded-xl theme-sub border theme-border p-3.5 space-y-1.5">
            <div className="flex justify-between gap-2">
              <span className="theme-text-muted">{isStudent ? 'College PRN:' : 'Login ID:'}</span>
              <span className="font-mono font-semibold theme-gold">{serverProfile?.collegePrn || serverProfile?.employeeId || loginId}</span>
            </div>
            {isStudent && (
              <>
                <div className="flex justify-between gap-2">
                  <span className="theme-text-muted">Roll No:</span>
                  <span className="font-mono font-semibold theme-text">{serverProfile?.rollNo || matchedStudent?.rollNo || '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="theme-text-muted">Class:</span>
                  <span className="font-semibold theme-text text-right">{classLabel}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="theme-text-muted">Admission Yr:</span>
                  <span className="theme-text">{serverProfile?.admissionYear || matchedStudent?.admissionYear || '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="theme-text-muted">DOB / Gender:</span>
                  <span className="theme-text">{serverProfile?.dob || '—'} · {serverProfile?.gender || '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="theme-text-muted">Mobile:</span>
                  <span className="font-mono theme-text">{serverProfile?.phone || phone || '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="theme-text-muted">Guardian:</span>
                  <span className="theme-text text-right">{serverProfile?.guardianName || '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="theme-text-muted">Parent Phone:</span>
                  <span className="font-mono theme-text">{serverProfile?.parentPhone || '—'}</span>
                </div>
              </>
            )}
            {isStaff && (
              <>
                <div className="flex justify-between gap-2">
                  <span className="theme-text-muted">Mobile:</span>
                  <span className="font-mono theme-text">{serverProfile?.phone || phone || '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="theme-text-muted">Office:</span>
                  <span className="theme-text">{serverProfile?.officeRoom || officeRoom || '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="theme-text-muted">Weekly Cap:</span>
                  <span className="theme-text">{serverProfile?.maxWeeklyLoad ?? 16} hrs</span>
                </div>
              </>
            )}
            <div className="flex justify-between gap-2 pt-1 border-t theme-border">
              <span className="theme-text-muted">Email:</span>
              <span className="theme-text truncate">{email}</span>
            </div>
          </div>

          <div className="w-full pt-2 border-t border-gold/20 space-y-2">
            <div className="text-[11px] theme-text-muted">Profile Photo</div>
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            <div className="flex flex-wrap justify-center gap-2">
              <GlassButton variant="gold" size="sm" onClick={() => fileRef.current?.click()}>
                <Camera className="w-3.5 h-3.5" /> {photoUrl ? 'Change Photo' : 'Upload Photo'}
              </GlassButton>
              {photoUrl && (
                <GlassButton variant="ghost" size="sm" onClick={handleRemovePhoto}>
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" /> Remove
                </GlassButton>
              )}
            </div>
          </div>
        </GlassCard>

        {/* Right Card: Inputs + HOD-only Password Policy */}
        <GlassCard className="lg:col-span-8 p-6 space-y-5">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/20 pb-3">
              <h3 className="text-sm font-bold theme-text">Personal &amp; Academic Details</h3>
              {!isHod && (
                <span className="inline-flex items-center gap-1 text-[11px] theme-text-muted">
                  <Lock className="w-3 h-3 text-gold" /> Locked fields are verified by Department
                </span>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                  <span>Full Name</span> {!isHod && <Lock className="w-3 h-3 text-gold-soft" />}
                </label>
                <input value={name} onChange={(e) => setName(e.target.value)} disabled={!isHod} className="w-full h-10 px-3 rounded-xl glass-input disabled:opacity-70 disabled:cursor-not-allowed" />
              </div>

              <div>
                <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                  <span>Email Address</span> {!isHod && <Lock className="w-3 h-3 text-gold-soft" />}
                </label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!isHod} className="w-full h-10 px-3 rounded-xl glass-input disabled:opacity-70 disabled:cursor-not-allowed" />
              </div>

              <div>
                <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                  <span>{isStudent ? 'College PRN' : isStaff ? 'Employee ID' : 'Login ID'}</span>
                  {!isHod && <Lock className="w-3 h-3 text-gold-soft" />}
                </label>
                <input value={loginId} onChange={(e) => setLoginId(e.target.value)} disabled={!isHod} className="w-full h-10 px-3 rounded-xl glass-input font-mono disabled:opacity-70 disabled:cursor-not-allowed" />
              </div>

              {isStudent ? (
                <>
                  <div>
                    <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                      <span>Roll No.</span> <Lock className="w-3 h-3 text-gold-soft" />
                    </label>
                    <input value={serverProfile?.rollNo || matchedStudent?.rollNo || '—'} disabled className="w-full h-10 px-3 rounded-xl glass-input font-mono disabled:opacity-70 disabled:cursor-not-allowed" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                      <span>Enrolled Class &amp; Batch</span> <Lock className="w-3 h-3 text-gold-soft" />
                    </label>
                    <input value={classLabel} disabled className="w-full h-10 px-3 rounded-xl glass-input disabled:opacity-70 disabled:cursor-not-allowed" />
                  </div>
                  <div>
                    <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                      <span>Guardian Name</span> <Lock className="w-3 h-3 text-gold-soft" />
                    </label>
                    <input value={serverProfile?.guardianName || '—'} disabled className="w-full h-10 px-3 rounded-xl glass-input disabled:opacity-70 disabled:cursor-not-allowed" />
                  </div>
                  <div>
                    <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                      <span>Parent Phone</span> <Lock className="w-3 h-3 text-gold-soft" />
                    </label>
                    <input value={serverProfile?.parentPhone || '—'} disabled className="w-full h-10 px-3 rounded-xl glass-input font-mono disabled:opacity-70 disabled:cursor-not-allowed" />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                      <span>Designation</span> {!isHod && <Lock className="w-3 h-3 text-gold-soft" />}
                    </label>
                    <input value={designation} onChange={(e) => setDesignation(e.target.value)} disabled={!isHod} className="w-full h-10 px-3 rounded-xl glass-input disabled:opacity-70 disabled:cursor-not-allowed" />
                  </div>
                  <div>
                    <label className="block theme-text-soft font-medium mb-1">Qualification (Editable)</label>
                    <input value={qualification} onChange={(e) => setQualification(e.target.value)} placeholder="e.g. MCA, M.Sc. (CS)" className="w-full h-10 px-3 rounded-xl glass-input" />
                  </div>
                  <div>
                    <label className="block theme-text-soft font-medium mb-1">Specialization (Editable)</label>
                    <input value={specialization} onChange={(e) => setSpecialization(e.target.value)} placeholder="e.g. Full Stack, AI, DBMS" className="w-full h-10 px-3 rounded-xl glass-input" />
                  </div>
                  <div>
                    <label className="block theme-text-soft font-medium mb-1">Office Room (Editable)</label>
                    <input value={officeRoom} onChange={(e) => setOfficeRoom(e.target.value)} placeholder="e.g. CS-201" className="w-full h-10 px-3 rounded-xl glass-input" />
                  </div>
                </>
              )}

              <div>
                <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                  <span>Mobile No. {!isStudent && <span className="text-emerald-400">(Editable)</span>}</span>
                  {isStudent && <Lock className="w-3 h-3 text-gold-soft" />}
                </label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={isStudent} className="w-full h-10 px-3 rounded-xl glass-input disabled:opacity-70 disabled:cursor-not-allowed" />
              </div>

              <div className={isStudent ? '' : 'sm:col-span-2'}>
                <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                  <span>Residential Address {!isStudent && <span className="text-emerald-400">(Editable)</span>}</span>
                  {isStudent && <Lock className="w-3 h-3 text-gold-soft" />}
                </label>
                <input value={address} onChange={(e) => setAddress(e.target.value)} disabled={isStudent} placeholder={isStudent ? 'Managed by Department' : 'Current residential address'} className="w-full h-10 px-3 rounded-xl glass-input disabled:opacity-70 disabled:cursor-not-allowed" />
              </div>
            </div>

            {!isStudent && (
              <div className="pt-2 flex justify-end">
                <GlassButton type="submit" variant="gold" icon={<CheckCircle2 className="w-4 h-4" />}>
                  Save Profile Changes
                </GlassButton>
              </div>
            )}
          </form>

          {/* Password Policy Notice — HOD-only management */}
          <div className="rounded-xl bg-status-amber/12 border border-status-amber/40 p-4 flex items-start gap-3 text-xs">
            <ShieldCheck className="w-5 h-5 text-gold shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold theme-text">Password Management Policy</div>
              <p className="theme-text-muted leading-relaxed">
                Self-service Forgot Password is disabled for security. If you need a password update or reset, please visit the{' '}
                <strong>HOD Office (Dr. Syed Abeduddin)</strong> physically with your College ID card.
              </p>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
