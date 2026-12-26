import { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, ExternalLink, FileText, GraduationCap, Layers, Search, Sparkles } from 'lucide-react';
import { GlassCard, SectionHeader, StatusPill } from '@/components/glass';
import { endpoints } from '@/services/endpoints';
import { useAuthStore } from '@/store/useAuthStore';
import { useErpStore } from '@/store/useErpStore';
import { usePhase3Store } from '@/store/usePhase3Store';

export function StudentAcademicsPage() {
  const { user } = useAuthStore();
  const { db } = useErpStore();
  const { teachingPlan } = usePhase3Store();
  const [search, setSearch] = useState('');
  const [selectedSem, setSelectedSem] = useState<number>(user?.semester ?? 5);
  const [materials, setMaterials] = useState<Array<{ id: string; title: string; category: string; externalUrl?: string }>>([]);

  useEffect(() => {
    if (!endpoints.isApiMode()) return;
    void endpoints.materials
      .list()
      .then((res) => setMaterials(Array.isArray(res.data) ? res.data : []))
      .catch(() => undefined);
  }, []);

  const activeSession = db.sessions.find((s) => s.isActive) ?? db.sessions[0];
  const programme = user?.programme ?? 'BCA';

  const semesterSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.subjects.filter((sub) => {
      if (sub.programme !== programme) return false;
      if (selectedSem !== 0 && sub.semester !== selectedSem) return false;
      if (!q) return true;
      return (
        sub.code.toLowerCase().includes(q) ||
        sub.name.toLowerCase().includes(q) ||
        sub.nepCategory.toLowerCase().includes(q)
      );
    });
  }, [db.subjects, programme, selectedSem, search]);

  const totalCredits = useMemo(
    () => semesterSubjects.reduce((sum, s) => sum + s.credits, 0),
    [semesterSubjects],
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionHeader
          eyebrow={`ST-04 · NEP 2020 Curriculum · ${programme}`}
          title="My Academics & Syllabus"
          subtitle={`Enrolled ${programme} subjects, NEP 2020 category breakdown & live unit-wise syllabus completion (${activeSession?.label ?? '2026-27'}).`}
        />
        <div className="flex items-center gap-2">
          <StatusPill tone="gold">{totalCredits} Credits</StatusPill>
          <StatusPill tone="neutral">{semesterSubjects.length} Subjects</StatusPill>
        </div>
      </div>

      <GlassCard className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[0, 1, 2, 3, 4, 5, 6].map((sem) => (
            <button
              key={sem}
              type="button"
              onClick={() => setSelectedSem(sem)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                selectedSem === sem
                  ? 'btn-burgundy text-[#F7EFE6] border border-[#C7A56A]/45'
                  : 'glass-subtle text-ivory-muted hover:text-ivory'
              }`}
            >
              {sem === 0 ? 'All Semesters' : `Sem ${sem}`}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-gold-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter code, subject or NEP…"
            className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-white/5 border border-gold/25 text-ivory placeholder:text-ivory-muted/60 focus:outline-none focus:border-gold/60"
          />
        </div>
      </GlassCard>

      {semesterSubjects.length === 0 ? (
        <GlassCard className="p-8 text-center">
          <BookOpen className="w-8 h-8 text-gold mx-auto mb-2 opacity-75" />
          <p className="text-sm font-medium text-ivory">No subjects found for this semester filter.</p>
          <p className="text-xs text-ivory-muted mt-1">Try switching to All Semesters or clearing your search.</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {semesterSubjects.map((sub) => {
            const alloc = db.allocations.find((a) => a.subjectId === sub.id);
            const fac = db.faculty.find((f) => f.id === (alloc?.theoryFacultyId ?? alloc?.labFacultyId));
            const units = teachingPlan.filter((u) => u.subjectCode === sub.code);
            const planned = units.reduce((acc, u) => acc + u.plannedHours, 0);
            const completed = units.reduce((acc, u) => acc + u.completedHours, 0);
            const pct = planned > 0 ? Math.min(100, Math.round((completed / planned) * 100)) : 72;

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
                      <h3 className="text-base font-semibold text-ivory mt-1.5">{sub.name}</h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold glass-subtle text-ivory shrink-0">
                      {sub.credits} Cr
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ivory-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-gold" />
                      {fac?.name ?? 'Department Faculty'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-gold" />
                      Sem {sub.semester} · {sub.theoryHoursPerWeek}T + {sub.practicalHoursPerWeek}P hrs/wk
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-ivory-muted inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-gold" />
                      Syllabus Completion
                    </span>
                    <span className="font-semibold text-ivory inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      {pct}% {units.length > 0 ? `(${completed}/${planned} hrs)` : ''}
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
            <h3 className="text-sm font-bold text-ivory flex items-center gap-2">
              <FileText className="w-4 h-4 text-gold" /> ST-07 · Department Study Materials
            </h3>
            <StatusPill tone="gold">{materials.length} Resources</StatusPill>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {materials.map((m) => (
              <div key={m.id} className="rounded-xl p-3.5 glass-subtle flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <StatusPill tone="gold">{m.category}</StatusPill>
                  <div className="font-semibold text-ivory mt-1 truncate">{m.title}</div>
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
