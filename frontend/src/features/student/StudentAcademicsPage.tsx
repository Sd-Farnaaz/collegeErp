import { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, ExternalLink, FileText, GraduationCap, Layers, Search, Sparkles } from 'lucide-react';
import { GlassCard, SectionHeader, StatusPill } from '@/components/glass';
import { endpoints, type BackendMyProfileDto } from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';
import { usePhase3Store } from '@/store/usePhase3Store';

/**
 * ST-04 — Strictly Class-Isolated Academics & Syllabus
 * Students ONLY see subjects, syllabus progress, and study materials for their exact enrolled class & semester.
 */
export function StudentAcademicsPage() {
  const { db } = useErpStore();
  const { teachingPlan } = usePhase3Store();
  const [search, setSearch] = useState('');
  const [myProfile, setMyProfile] = useState<BackendMyProfileDto | null>(null);
  const [materials, setMaterials] = useState<Array<{ id: string; title: string; category: string; externalUrl?: string }>>([]);

  useEffect(() => {
    if (!endpoints.isApiMode()) return;
    void endpoints.auth.myProfile().then((res) => setMyProfile(res.data)).catch(() => undefined);
    void endpoints.materials
      .list()
      .then((res) => setMaterials(Array.isArray(res.data) ? res.data : []))
      .catch(() => undefined);
  }, []);

  const activeSession = db.sessions.find((s) => s.isActive) ?? db.sessions[0];
  const classLabel = myProfile?.programmeCode
    ? `${myProfile.programmeCode} ${myProfile.year} · Sem ${myProfile.semester}`
    : 'Your Enrolled Class';

  // Backend `/structure/subjects` already strictly isolates by student's cohortId/programme/semester
  const classSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.subjects.filter((sub) => {
      if (myProfile?.programmeCode && sub.programme !== myProfile.programmeCode) return false;
      if (myProfile?.semester && sub.semester !== myProfile.semester) return false;
      if (!q) return true;
      return (
        sub.code.toLowerCase().includes(q) ||
        sub.name.toLowerCase().includes(q) ||
        sub.nepCategory.toLowerCase().includes(q)
      );
    });
  }, [db.subjects, myProfile, search]);

  const totalCredits = useMemo(
    () => classSubjects.reduce((sum, s) => sum + s.credits, 0),
    [classSubjects],
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionHeader
          eyebrow={`NEP 2020 Curriculum · ${classLabel}`}
          title="My Academics & Syllabus"
          subtitle={`Strictly showing subjects & syllabus for ${classLabel} (${activeSession?.label ?? '2026-27'}).`}
        />
        <div className="flex items-center gap-2 flex-wrap">
          <StatusPill tone="gold">{classLabel}</StatusPill>
          <StatusPill tone="neutral">{totalCredits} Credits</StatusPill>
          <StatusPill tone="green">{classSubjects.length} Subjects</StatusPill>
        </div>
      </div>

      <GlassCard className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs theme-text-soft">
          Enrolled subjects are automatically locked to your verified class. Other years&apos; subjects are hidden.
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-gold-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code, subject or NEP…"
            className="w-full pl-9 pr-3 py-2 rounded-xl text-xs glass-input"
          />
        </div>
      </GlassCard>

      {classSubjects.length === 0 ? (
        <GlassCard className="p-8 text-center">
          <BookOpen className="w-8 h-8 text-gold mx-auto mb-2 opacity-75" />
          <p className="text-sm font-medium theme-text">No subjects assigned for {classLabel} yet.</p>
          <p className="text-xs theme-text-muted mt-1">Once HOD adds subjects for your semester, they will appear here automatically.</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {classSubjects.map((sub) => {
            const alloc = db.allocations.find((a) => a.subjectId === sub.id);
            const fac = db.faculty.find((f) => f.id === (alloc?.theoryFacultyId ?? alloc?.labFacultyId));
            const units = teachingPlan.filter((u) => u.subjectCode === sub.code);
            const planned = units.reduce((acc, u) => acc + u.plannedHours, 0);
            const completed = units.reduce((acc, u) => acc + u.completedHours, 0);
            const pct = planned > 0 ? Math.min(100, Math.round((completed / planned) * 100)) : 0;

            return (
              <GlassCard key={sub.id} className="p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-semibold text-gold-soft">{sub.code}</span>
                        <StatusPill tone="gold">{sub.nepCategory}</StatusPill>
                        <StatusPill tone="neutral">{sub.type}</StatusPill>
                      </div>
                      <h3 className="text-base font-semibold theme-text mt-1.5">{sub.name}</h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold glass-subtle theme-text shrink-0">
                      {sub.credits} Cr
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs theme-text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-gold" />
                      {fac ? `Prof. ${fac.name}` : 'Department Professor'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-gold" />
                      Sem {sub.semester} · {sub.theoryHoursPerWeek}T + {sub.practicalHoursPerWeek}P hrs/wk
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="theme-text-muted inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-gold" />
                      Syllabus Completion
                    </span>
                    <span className="font-semibold theme-text inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      {pct}% {planned > 0 ? `(${completed}/${planned} hrs)` : '(Not logged yet)'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#641B25] via-[#9E3442] to-[#C7A56A] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {materials.length > 0 && (
        <GlassCard className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold theme-text flex items-center gap-2">
              <FileText className="w-4 h-4 text-gold" /> Study Materials for {classLabel}
            </h3>
            <StatusPill tone="gold">{materials.length} Resources</StatusPill>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {materials.map((m) => (
              <div key={m.id} className="rounded-xl p-3.5 glass-subtle flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <StatusPill tone="gold">{m.category}</StatusPill>
                  <div className="font-semibold theme-text mt-1 truncate">{m.title}</div>
                </div>
                {m.externalUrl && (
                  <a
                    href={m.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => void endpoints.materials.trackDownload(m.id).catch(() => undefined)}
                    className="p-2 rounded-lg bg-white/8 hover:bg-white/15 text-gold-soft shrink-0"
                    title="Open Resource"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}
