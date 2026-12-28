import { useRef, useState } from 'react';
import { Camera, CheckCircle2, Lock, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';
import { useErpStore } from '@/store/useErpStore';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassCard, SectionHeader, StatusPill } from '@/components/glass';

export function ProfileSettingsPage() {
  const { user, updateProfile } = useAuthStore();
  const { db } = useErpStore();
  const pushToast = useToastStore((s) => s.pushToast);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!user) return null;

  const isStudent = user.role === 'student';
  const isStaff = user.role === 'staff';
  const isHod = user.role === 'hod';

  // Pull any matching student/faculty profile from Neon DB for defaults
  const matchedStudent = db.students.find((s) => s.prn === user.loginId || s.email === user.email);
  const matchedFaculty = db.faculty.find((f) => f.employeeId === user.loginId || f.email === user.email);

  const classLabel = user.programme
    ? `${user.programme} ${user.year} · Sem ${user.semester} (${user.batch || 'P1'})`
    : matchedStudent
      ? `${matchedStudent.programme} ${matchedStudent.year} · Sem ${matchedStudent.semester} (${matchedStudent.batch})`
      : 'BCA / BCS Department';

  const [name, setName] = useState(user.name);
  const [loginId, setLoginId] = useState(user.loginId);
  const [email, setEmail] = useState(user.email);
  const [designation, setDesignation] = useState(user.designation);
  const [qualification, setQualification] = useState(user.qualification ?? matchedFaculty?.qualification ?? '');
  const [specialization, setSpecialization] = useState(user.specialization ?? matchedFaculty?.specialization ?? '');
  const [officeRoom, setOfficeRoom] = useState(user.officeRoom ?? '');
  const [phone, setPhone] = useState(user.phone ?? matchedStudent?.phone ?? '');
  const [address, setAddress] = useState(user.address ?? '');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(user.profilePhotoUrl);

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
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        const compressed = ctx
          ? (ctx.drawImage(img, 0, 0, w, h), canvas.toDataURL('image/jpeg', 0.82))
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
    if (isStudent) {
      updateProfile({
        phone: phone.trim(),
        address: address.trim(),
        profilePhotoUrl: photoUrl,
      });
    } else if (isStaff) {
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
    pushToast({
      title: 'Profile Settings Saved',
      description: isStudent
        ? 'Mobile number & address updated.'
        : isStaff
          ? 'Contact & academic details updated.'
          : 'All HOD profile fields updated.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionHeader
          eyebrow={`${user.role.toUpperCase()} PORTAL · ACCOUNT SETTINGS`}
          title="Profile & Settings"
          subtitle={
            isStudent
              ? 'View your department-verified academic record (read-only). You may optionally upload a Profile Photo.'
              : isStaff
                ? 'Manage your contact details, qualification & optional Profile Photo. Core employment identity is managed by HOD.'
                : 'Full administrative control — edit any profile detail and optionally upload a Profile Photo.'
          }
        />
        <Link to="/auth/sessions">
          <GlassButton variant="ghost" size="sm" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
            Security &amp; Password
          </GlassButton>
        </Link>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Optional Profile Photo Card */}
        <GlassCard variant="strong" className="lg:col-span-4 p-6 flex flex-col items-center text-center space-y-4">
          <div className="relative">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={user.name}
                className="w-28 h-28 rounded-full object-cover ring-2 ring-[#C7A56A]/80 shadow-xl"
              />
            ) : (
              <div className="w-28 h-28 rounded-full bg-gradient-to-br from-[#641B25] to-[#3E1018] ring-2 ring-[#C7A56A]/75 flex items-center justify-center text-2xl font-bold text-[#F7EFE6] shadow-xl">
                {user.avatarInitials || <UserRound className="w-10 h-10" />}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-base font-bold theme-text">{user.name}</h2>
            <p className="text-xs theme-gold font-medium mt-0.5">{user.designation}</p>
            <div className="mt-2 flex justify-center">
              <StatusPill tone="gold">
                {isHod ? 'Full Edit Access' : isStaff ? 'Staff Limited Edit' : 'Student Limited Edit'}
              </StatusPill>
            </div>
          </div>

          <div className="w-full pt-2 border-t border-gold/20 space-y-2">
            <div className="text-[11px] theme-text-muted">Profile Photo (Optional)</div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <div className="flex flex-wrap justify-center gap-2">
              <GlassButton variant="gold" size="sm" onClick={() => fileRef.current?.click()}>
                <Camera className="w-3.5 h-3.5" /> {photoUrl ? 'Change Photo' : 'Add Photo'}
              </GlassButton>
              {photoUrl && (
                <GlassButton variant="ghost" size="sm" onClick={handleRemovePhoto}>
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" /> Remove
                </GlassButton>
              )}
            </div>
          </div>
        </GlassCard>

        {/* Right: Role-Limited Profile Form */}
        <GlassCard className="lg:col-span-8 p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center justify-between border-b border-gold/20 pb-3">
              <h3 className="text-sm font-bold theme-text">Personal &amp; Academic Details</h3>
              {!isHod && (
                <span className="inline-flex items-center gap-1 text-[11px] theme-text-muted">
                  <Lock className="w-3 h-3 text-gold" /> Locked fields are verified by Department
                </span>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              {/* Full Name */}
              <div>
                <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                  <span>Full Name</span>
                  {!isHod && <Lock className="w-3 h-3 text-gold-soft" />}
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={!isHod}
                  className="w-full h-10 px-3 rounded-xl glass-input disabled:opacity-65 disabled:cursor-not-allowed"
                />
              </div>

              {/* Email */}
              <div>
                <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                  <span>Email Address</span>
                  {!isHod && <Lock className="w-3 h-3 text-gold-soft" />}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!isHod}
                  className="w-full h-10 px-3 rounded-xl glass-input disabled:opacity-65 disabled:cursor-not-allowed"
                />
              </div>

              {/* PRN / Employee ID */}
              <div>
                <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                  <span>{isStudent ? 'PRN No.' : isStaff ? 'Employee ID' : 'Login ID'}</span>
                  {!isHod && <Lock className="w-3 h-3 text-gold-soft" />}
                </label>
                <input
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  disabled={!isHod}
                  className="w-full h-10 px-3 rounded-xl glass-input font-mono disabled:opacity-65 disabled:cursor-not-allowed"
                />
              </div>

              {/* Student Roll No & Class OR Staff/HOD Designation */}
              {isStudent ? (
                <>
                  <div>
                    <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                      <span>Roll No.</span>
                      <Lock className="w-3 h-3 text-gold-soft" />
                    </label>
                    <input
                      value={matchedStudent?.rollNo ?? 'Assigned by Department'}
                      disabled
                      className="w-full h-10 px-3 rounded-xl glass-input font-mono disabled:opacity-65 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                      <span>Class &amp; Programme</span>
                      <Lock className="w-3 h-3 text-gold-soft" />
                    </label>
                    <input
                      value={classLabel}
                      disabled
                      className="w-full h-10 px-3 rounded-xl glass-input disabled:opacity-65 disabled:cursor-not-allowed"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                      <span>Designation</span>
                      {!isHod && <Lock className="w-3 h-3 text-gold-soft" />}
                    </label>
                    <input
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      disabled={!isHod}
                      className="w-full h-10 px-3 rounded-xl glass-input disabled:opacity-65 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block theme-text-soft font-medium mb-1">Qualification (Editable)</label>
                    <input
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      placeholder="e.g. MCA, Ph.D., NET/SET"
                      className="w-full h-10 px-3 rounded-xl glass-input"
                    />
                  </div>
                  <div>
                    <label className="block theme-text-soft font-medium mb-1">Specialization (Editable)</label>
                    <input
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      placeholder="e.g. Full Stack, AI, DBMS"
                      className="w-full h-10 px-3 rounded-xl glass-input"
                    />
                  </div>
                  <div>
                    <label className="block theme-text-soft font-medium mb-1">Office Room (Editable)</label>
                    <input
                      value={officeRoom}
                      onChange={(e) => setOfficeRoom(e.target.value)}
                      placeholder="e.g. CS-201"
                      className="w-full h-10 px-3 rounded-xl glass-input"
                    />
                  </div>
                </>
              )}

              {/* Mobile No & Address (read-only for Student, editable for Staff & HOD) */}
              <div>
                <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                  <span>
                    Mobile No. {!isStudent && <span className="text-emerald-400">(Editable)</span>}
                  </span>
                  {isStudent && <Lock className="w-3 h-3 text-gold-soft" />}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={isStudent}
                  placeholder={isStudent ? 'Managed by Department' : '10-digit mobile number'}
                  className="w-full h-10 px-3 rounded-xl glass-input disabled:opacity-65 disabled:cursor-not-allowed"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="flex items-center justify-between theme-text-soft font-medium mb-1">
                  <span>
                    Residential Address {!isStudent && <span className="text-emerald-400">(Editable)</span>}
                  </span>
                  {isStudent && <Lock className="w-3 h-3 text-gold-soft" />}
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  disabled={isStudent}
                  placeholder={isStudent ? 'Managed by Department' : 'Enter your current residential address'}
                  className="w-full p-3 rounded-xl glass-input disabled:opacity-65 disabled:cursor-not-allowed"
                />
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
        </GlassCard>
      </div>
    </div>
  );
}
