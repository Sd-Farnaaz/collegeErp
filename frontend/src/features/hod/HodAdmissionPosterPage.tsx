import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  Globe,
  ImagePlus,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { COLLEGE_INFO } from '@/config/constants';
import { GlassButton, GlassCard, SectionHeader, StatusPill } from '@/components/glass';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { useAdmissionPosterStore, type AdmissionPoster } from '@/store/useAdmissionPosterStore';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

async function generatePosterPngDataUrl(poster: AdmissionPoster): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d')!;

  // Background Obsidian -> Deep Burgundy gradient
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, '#171416');
  bg.addColorStop(0.45, '#3E1018');
  bg.addColorStop(1, '#171416');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // Top campus photo backdrop
  try {
    const bgImg = await loadImage(
      poster.stream === 'BCA_CET' ? '/images/faculty-lab.jpg' : '/images/student-campus.jpg',
    );
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.drawImage(bgImg, 0, 0, 1080, 480);
    ctx.restore();
  } catch {
    // ignore if image fails
  }

  // Gold border frame
  ctx.strokeStyle = '#C7A56A';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 1024, 1294);

  // Crest
  try {
    const crest = await loadImage(COLLEGE_INFO.logoUrl);
    ctx.save();
    ctx.beginPath();
    ctx.arc(130, 125, 56, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(74, 69, 112, 112);
    ctx.drawImage(crest, 74, 69, 112, 112);
    ctx.restore();
  } catch {
    // ignore
  }

  // College Header
  ctx.fillStyle = '#E7CE99';
  ctx.font = 'bold 24px Inter, Segoe UI, sans-serif';
  ctx.fillText(COLLEGE_INFO.fullName.toUpperCase(), 210, 105);
  ctx.fillStyle = '#F7EFE6';
  ctx.font = '600 20px Inter, Segoe UI, sans-serif';
  ctx.fillText(COLLEGE_INFO.departmentName, 210, 140);
  ctx.fillStyle = '#C7A56A';
  ctx.font = '500 18px Inter, Segoe UI, sans-serif';
  ctx.fillText(`${COLLEGE_INFO.accreditation} · ${COLLEGE_INFO.campus}`, 210, 172);

  // Stream Badge
  ctx.fillStyle = '#641B25';
  ctx.fillRect(74, 240, 580, 52);
  ctx.strokeStyle = '#C7A56A';
  ctx.lineWidth = 2;
  ctx.strokeRect(74, 240, 580, 52);
  ctx.fillStyle = '#E7CE99';
  ctx.font = 'bold 22px Inter, Segoe UI, sans-serif';
  ctx.fillText(poster.badge, 96, 274);

  // Headline
  ctx.fillStyle = '#F7EFE6';
  ctx.font = 'bold 54px Inter, Segoe UI, sans-serif';
  let nextY = wrapText(ctx, poster.headline, 74, 370, 930, 64);

  ctx.fillStyle = '#E7CE99';
  ctx.font = '600 28px Inter, Segoe UI, sans-serif';
  nextY = wrapText(ctx, poster.subheadline, 74, nextY + 18, 930, 38);

  // Info Card
  const cardY = Math.max(nextY + 26, 540);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(74, cardY, 932, 270);
  ctx.strokeStyle = 'rgba(199,165,106,0.45)';
  ctx.strokeRect(74, cardY, 932, 270);

  ctx.fillStyle = '#C7A56A';
  ctx.font = 'bold 20px Inter, sans-serif';
  ctx.fillText('ELIGIBILITY & ADMISSION MODE', 104, cardY + 46);
  ctx.fillStyle = '#F7EFE6';
  ctx.font = '600 24px Inter, sans-serif';
  wrapText(ctx, poster.eligibility, 104, cardY + 86, 870, 32);

  ctx.fillStyle = '#E7CE99';
  ctx.font = 'bold 22px Inter, sans-serif';
  ctx.fillText(`Admission Basis: ${poster.admissionBasis}`, 104, cardY + 178);
  ctx.fillText(`Intake: ${poster.intake}   |   Last Date: ${poster.lastDate}`, 104, cardY + 224);

  // Highlights
  let hlY = cardY + 335;
  ctx.fillStyle = '#C7A56A';
  ctx.font = 'bold 22px Inter, sans-serif';
  ctx.fillText('KEY CAMPUS HIGHLIGHTS', 74, hlY);
  hlY += 44;
  ctx.fillStyle = '#F7EFE6';
  ctx.font = '500 24px Inter, sans-serif';
  for (const h of poster.highlights) {
    ctx.fillText(`•  ${h}`, 84, hlY);
    hlY += 44;
  }

  // Footer
  ctx.fillStyle = '#641B25';
  ctx.fillRect(74, 1185, 932, 92);
  ctx.fillStyle = '#F7EFE6';
  ctx.font = 'bold 24px Inter, sans-serif';
  ctx.fillText(`Apply / Enquiry: ${poster.applyUrl}   ·   Helpline: ${poster.helpline}`, 104, 1239);

  return canvas.toDataURL('image/png');
}

export function HodAdmissionPosterPage() {
  const { user } = useAuthStore();
  const pushToast = useToastStore((s) => s.pushToast);
  const { posters, updatePoster, togglePublish, resetDefaults } = useAdmissionPosterStore();
  const [selectedId, setSelectedId] = useState<string>(posters[0]?.id ?? 'poster-bca-cet');
  const [generating, setGenerating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activePoster = posters.find((p) => p.id === selectedId) ?? posters[0];

  const handleAutoGenerate = async () => {
    if (!activePoster) return;
    setGenerating(true);
    try {
      const dataUrl = await generatePosterPngDataUrl(activePoster);
      updatePoster(activePoster.id, {
        posterImageUrl: dataUrl,
        isCustomUpload: false,
        published: true,
        updatedBy: user?.name || 'HOD',
      });
      pushToast({
        title: 'Admission Poster Auto-Generated & Published',
        description: `${activePoster.headline} poster is now live on the Landing Page.`,
        variant: 'success',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activePoster) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updatePoster(activePoster.id, {
          posterImageUrl: reader.result,
          isCustomUpload: true,
          published: true,
          updatedBy: user?.name || 'HOD',
        });
        pushToast({
          title: 'Custom Poster Uploaded & Published',
          description: `${file.name} is now displayed on the Landing Page.`,
          variant: 'success',
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadPng = async () => {
    if (!activePoster) return;
    const url = activePoster.posterImageUrl.startsWith('data:image')
      ? activePoster.posterImageUrl
      : await generatePosterPngDataUrl(activePoster);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activePoster.stream.toLowerCase()}-admission-poster-2026.png`;
    a.click();
  };

  if (!activePoster) return null;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionHeader
          eyebrow="HD-12 · Auto Admission Advertisement Poster Generator"
          title="Admission Poster Studio (BCA CET & BCS 12th Merit)"
          subtitle="Auto-generate or upload official admission advertisement posters and publish them directly to the public Landing Page."
        />
        <div className="flex items-center gap-2">
          <GlassButton variant="ghost" size="sm" onClick={resetDefaults}>
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </GlassButton>
        </div>
      </div>

      {/* Stream Selector Tabs */}
      <div className="grid sm:grid-cols-2 gap-4">
        {posters.map((p) => {
          const isSelected = p.id === activePoster.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={`text-left rounded-2xl p-4 border transition cursor-pointer ${
                isSelected
                  ? 'glass-strong border-gold/70 shadow-lg'
                  : 'glass-subtle border-gold/20 hover:border-gold/45'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <StatusPill tone={p.stream === 'BCA_CET' ? 'gold' : 'green'}>
                  {p.stream === 'BCA_CET' ? 'BCA · CET Based' : 'BCS · 12th Marks Merit'}
                </StatusPill>
                <StatusPill tone={p.published ? 'green' : 'neutral'}>
                  {p.published ? 'Live on Landing Page' : 'Draft'}
                </StatusPill>
              </div>
              <div className="text-sm font-bold text-ivory mt-2">{p.headline}</div>
              <div className="text-xs text-ivory-muted mt-0.5">{p.admissionBasis}</div>
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Editor Controls */}
        <GlassCard className="lg:col-span-6 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ivory">Poster Content & Controls</h3>
            <label className="inline-flex items-center gap-2 text-xs text-gold-soft cursor-pointer">
              <input
                type="checkbox"
                checked={activePoster.published}
                onChange={() => togglePublish(activePoster.id)}
                className="accent-[#C7A56A]"
              />
              Show on Landing Page
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-gold-soft mb-1">Top Badge</label>
              <input
                type="text"
                value={activePoster.badge}
                onChange={(e) => updatePoster(activePoster.id, { badge: e.target.value })}
                className="w-full px-3 py-2 rounded-xl text-xs bg-white/5 border border-gold/25 text-ivory"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gold-soft mb-1">Last Date to Apply</label>
              <input
                type="date"
                value={activePoster.lastDate}
                onChange={(e) => updatePoster(activePoster.id, { lastDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl text-xs bg-white/5 border border-gold/25 text-ivory"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gold-soft mb-1">Headline</label>
            <input
              type="text"
              value={activePoster.headline}
              onChange={(e) => updatePoster(activePoster.id, { headline: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/5 border border-gold/25 text-ivory"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gold-soft mb-1">Sub-headline (CET / 12th Merit)</label>
            <input
              type="text"
              value={activePoster.subheadline}
              onChange={(e) => updatePoster(activePoster.id, { subheadline: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/5 border border-gold/25 text-ivory"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gold-soft mb-1">Eligibility Criteria</label>
            <input
              type="text"
              value={activePoster.eligibility}
              onChange={(e) => updatePoster(activePoster.id, { eligibility: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/5 border border-gold/25 text-ivory"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-gold-soft mb-1">Intake Capacity</label>
              <input
                type="text"
                value={activePoster.intake}
                onChange={(e) => updatePoster(activePoster.id, { intake: e.target.value })}
                className="w-full px-3 py-2 rounded-xl text-xs bg-white/5 border border-gold/25 text-ivory"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gold-soft mb-1">Admission Helpline</label>
              <input
                type="text"
                value={activePoster.helpline}
                onChange={(e) => updatePoster(activePoster.id, { helpline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl text-xs bg-white/5 border border-gold/25 text-ivory"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-2.5">
            <GlassButton variant="gold" onClick={handleAutoGenerate} disabled={generating}>
              <Sparkles className="w-4 h-4" />
              {generating ? 'Generating Poster…' : 'Auto-Generate Poster & Publish'}
            </GlassButton>
            <GlassButton variant="primary" onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-4 h-4" /> Upload Custom Poster
            </GlassButton>
            <GlassButton variant="ghost" onClick={handleDownloadPng}>
              <Download className="w-4 h-4" /> Download PNG
            </GlassButton>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadImage}
              className="hidden"
            />
          </div>
        </GlassCard>

        {/* Right Live Poster Preview */}
        <GlassCard variant="strong" className="lg:col-span-6 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gold-soft inline-flex items-center gap-1.5">
              <Eye className="w-4 h-4" /> Live Landing Page Preview
            </span>
            <span className="text-[11px] text-ivory-muted inline-flex items-center gap-1">
              {activePoster.isCustomUpload ? (
                <>
                  <ImagePlus className="w-3.5 h-3.5 text-gold" /> Custom HOD Upload
                </>
              ) : (
                <>
                  <Globe className="w-3.5 h-3.5 text-emerald-400" /> Auto-Generated MACA Poster
                </>
              )}
            </span>
          </div>

          <div className="rounded-2xl overflow-hidden border border-gold/35 bg-[#171416]">
            {activePoster.posterImageUrl.startsWith('data:image') ? (
              <img
                src={activePoster.posterImageUrl}
                alt={activePoster.headline}
                className="w-full h-auto object-contain max-h-[520px] mx-auto"
              />
            ) : (
              <div className="p-6 space-y-4 bg-gradient-to-br from-[#171416] via-[#3E1018] to-[#171416]">
                <div className="flex items-center gap-3">
                  <img
                    src={COLLEGE_INFO.logoUrl}
                    alt="MACA Crest"
                    className="w-12 h-12 rounded-full bg-white ring-2 ring-[#C7A56A]"
                  />
                  <div>
                    <div className="text-xs font-bold text-[#E7CE99]">{COLLEGE_INFO.fullName}</div>
                    <div className="text-[11px] text-[#F7EFE6]/85">{COLLEGE_INFO.departmentName}</div>
                  </div>
                </div>
                <StatusPill tone="gold">{activePoster.badge}</StatusPill>
                <h4 className="text-xl font-bold text-[#F7EFE6]">{activePoster.headline}</h4>
                <p className="text-xs text-[#E7CE99] font-medium">{activePoster.subheadline}</p>
                <div className="rounded-xl p-3 bg-white/6 border border-[#C7A56A]/30 text-xs text-[#F7EFE6] space-y-1">
                  <div><strong>Eligibility:</strong> {activePoster.eligibility}</div>
                  <div><strong>Intake:</strong> {activePoster.intake} · <strong>Last Date:</strong> {activePoster.lastDate}</div>
                </div>
                <ul className="space-y-1.5 text-xs text-[#F7EFE6]/90">
                  {activePoster.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#E7CE99] shrink-0" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
