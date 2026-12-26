import { create } from 'zustand';
import { COLLEGE_INFO } from '@/config/constants';
import { endpoints, type BackendAdmissionPosterDto } from '@/services/endpoints';

export type AdmissionStream = 'BCA_CET' | 'BCS_MERIT';

export interface AdmissionPoster {
  id: string;
  stream: AdmissionStream;
  badge: string;
  headline: string;
  subheadline: string;
  eligibility: string;
  admissionBasis: string;
  intake: string;
  lastDate: string;
  highlights: string[];
  helpline: string;
  applyUrl: string;
  /** Either an auto-generated high-res PNG data URL or an HOD-uploaded image data URL */
  posterImageUrl: string;
  isCustomUpload: boolean;
  published: boolean;
  updatedAt: string;
  updatedBy: string;
}

const STORAGE_KEY = 'maca_erp_admission_posters_v1';

const DEFAULT_POSTERS: AdmissionPoster[] = [
  {
    id: 'poster-bca-cet',
    stream: 'BCA_CET',
    badge: 'MAH-BCA-CET ADMISSIONS 2026–27',
    headline: 'Bachelor of Computer Applications (BCA)',
    subheadline: 'Admission strictly through MAH-BCA-CET Merit & CAP Rounds',
    eligibility: '10+2 (HSC) Pass from any stream + Valid MAH-BCA-CET Score',
    admissionBasis: 'CET Score Based (CAP & Institutional Quota)',
    intake: '120 Seats (Div A & Div B)',
    lastDate: '2026-07-25',
    highlights: [
      'NEP 2020 Curriculum · Full Stack, AI & Cloud Labs',
      '28 Laboratories & 70,000+ Library Volumes',
      'Dedicated Placement Cell & NSP / Minority Scholarships',
    ],
    helpline: COLLEGE_INFO.phone,
    applyUrl: 'https://www.maca.ac.in',
    posterImageUrl: '/images/faculty-lab.jpg',
    isCustomUpload: false,
    published: true,
    updatedAt: new Date().toISOString(),
    updatedBy: 'HOD · Dept. of Management Science & CS',
  },
  {
    id: 'poster-bcs-merit',
    stream: 'BCS_MERIT',
    badge: '12TH MERIT ADMISSIONS 2026–27',
    headline: 'B.Sc. Computer Science (BCS)',
    subheadline: 'Direct Merit Admission based on 12th HSC Science Marks',
    eligibility: '10+2 (HSC Science) or MCVC with Mathematics · 12th Percentage Merit',
    admissionBasis: '12th Marks-Based Merit List (No CET Required)',
    intake: '120 Seats (Div A & Div B)',
    lastDate: '2026-07-20',
    highlights: [
      'Dr. BAMU Affiliated · NAAC Re-accredited Grade A',
      'Python, Data Science, DBMS & Cyber Security Tracks',
      'Dr. Rafiq Zakaria Campus · Wi-Fi & Sports Complex',
    ],
    helpline: COLLEGE_INFO.phone,
    applyUrl: 'https://www.maca.ac.in',
    posterImageUrl: '/images/student-campus.jpg',
    isCustomUpload: false,
    published: true,
    updatedAt: new Date().toISOString(),
    updatedBy: 'HOD · Dept. of Management Science & CS',
  },
];

function loadPosters(): AdmissionPoster[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_POSTERS;
    const parsed = JSON.parse(raw) as AdmissionPoster[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_POSTERS;
  } catch {
    return DEFAULT_POSTERS;
  }
}

function savePosters(posters: AdmissionPoster[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posters));
  } catch {
    // ignore storage quota errors
  }
}

interface AdmissionPosterState {
  posters: AdmissionPoster[];
  backendIds: Record<string, string>;
  syncPublicPosters: () => Promise<void>;
  updatePoster: (id: string, patch: Partial<AdmissionPoster>) => void;
  togglePublish: (id: string) => void;
  resetDefaults: () => void;
}

function mapDtoToPoster(dto: BackendAdmissionPosterDto, index: number): AdmissionPoster {
  const isBca = /bca|cet/i.test(`${dto.title} ${dto.programmeHighlight ?? ''}`);
  const stream: AdmissionStream = isBca ? 'BCA_CET' : 'BCS_MERIT';
  const fallback = DEFAULT_POSTERS[index % DEFAULT_POSTERS.length];
  return {
    id: dto.id,
    stream,
    badge: dto.programmeHighlight || fallback.badge,
    headline: dto.title || fallback.headline,
    subheadline: dto.subtitle || fallback.subheadline,
    eligibility: dto.eligibilityText || fallback.eligibility,
    admissionBasis: isBca ? 'CET Score Based (CAP & Institutional Quota)' : '12th Marks-Based Merit List (No CET Required)',
    intake: fallback.intake,
    lastDate: dto.lastDate || fallback.lastDate,
    highlights: fallback.highlights,
    helpline: dto.contactPhone || COLLEGE_INFO.phone,
    applyUrl: 'https://www.maca.ac.in',
    posterImageUrl: dto.bannerImageUrl || fallback.posterImageUrl,
    isCustomUpload: Boolean(dto.bannerImageUrl?.startsWith('data:image')),
    published: dto.isPublished,
    updatedAt: dto.updatedAt || new Date().toISOString(),
    updatedBy: 'HOD · Dept. of Management Science & CS',
  };
}

export const useAdmissionPosterStore = create<AdmissionPosterState>((set, get) => ({
  posters: loadPosters(),
  backendIds: {},

  syncPublicPosters: async () => {
    if (!endpoints.isApiMode()) return;
    try {
      const res = await endpoints.admissions.listPublic();
      if (Array.isArray(res.data) && res.data.length > 0) {
        const mapped = res.data.map(mapDtoToPoster);
        const ids: Record<string, string> = {};
        mapped.forEach((p) => {
          ids[p.id] = p.id;
        });
        savePosters(mapped);
        set({ posters: mapped, backendIds: ids });
      }
    } catch {
      // keep local fallback if public list is empty/unreachable
    }
  },

  updatePoster: (id, patch) => {
    const next = get().posters.map((p) =>
      p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p,
    );
    savePosters(next);
    set({ posters: next });
    if (endpoints.isApiMode()) {
      const target = next.find((p) => p.id === id);
      if (target) {
        const payload = {
          title: target.headline,
          subtitle: target.subheadline,
          programmeHighlight: target.badge,
          eligibilityText: target.eligibility,
          lastDate: target.lastDate,
          contactPhone: target.helpline,
          contactEmail: COLLEGE_INFO.email,
          themeVariant: target.stream,
          bannerImageUrl: target.posterImageUrl.startsWith('data:image') ? target.posterImageUrl : undefined,
          isPublished: target.published,
        };
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(target.id);
        void (isUuid
          ? endpoints.admissions.update(target.id, payload)
          : endpoints.admissions.create(payload).then((res) => {
              const updated = get().posters.map((p) => (p.id === id ? { ...p, id: res.data.id } : p));
              savePosters(updated);
              set({ posters: updated });
            })
        ).catch(() => undefined);
      }
    }
  },

  togglePublish: (id) => {
    const next = get().posters.map((p) =>
      p.id === id ? { ...p, published: !p.published, updatedAt: new Date().toISOString() } : p,
    );
    savePosters(next);
    set({ posters: next });
    if (endpoints.isApiMode()) {
      const target = next.find((p) => p.id === id);
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id);
      if (target && isUuid) {
        void endpoints.admissions.patch(id, { isPublished: target.published }).catch(() => undefined);
      }
    }
  },

  resetDefaults: () => {
    savePosters(DEFAULT_POSTERS);
    set({ posters: DEFAULT_POSTERS });
  },
}));
