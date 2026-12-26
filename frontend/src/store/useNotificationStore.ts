import { create } from 'zustand';
import { API_CONFIG } from '@/config/constants';
import { endpoints } from '@/services/endpoints';
import type { UserRole } from '@/types/erp';

export type NotifCategory = 'Attendance' | 'Tasks' | 'Circulars' | 'System';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: NotifCategory;
  timeLabel: string;
  createdAt: string;
  read: boolean;
  linkTo?: string;
  roles: ('public' | UserRole)[];
}

const STORAGE_KEY = 'maca_erp_notifications_v1';

const SEED_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'n-1',
    title: 'Data Structures Lab Submission Due Tomorrow',
    message: 'Upload your PDF/ZIP journal or GitHub repository URL before 11:59 PM. Late submissions attract a 10% penalty.',
    category: 'Tasks',
    timeLabel: '22 min ago',
    createdAt: '2026-12-24T13:20:00Z',
    read: false,
    linkTo: '/student/assignments',
    roles: ['student', 'public'],
  },
  {
    id: 'n-2',
    title: 'Odd Term 2026–27 Paperless Attendance Circular',
    message: 'Minimum 75% mandatory attendance is live across BCA & BCS cohorts. Approved Duty Leave auto-syncs into the ledger.',
    category: 'Circulars',
    timeLabel: '2 hrs ago',
    createdAt: '2026-12-24T11:30:00Z',
    read: false,
    linkTo: '/student/dashboard',
    roles: ['student', 'staff', 'hod', 'public'],
  },
  {
    id: 'n-3',
    title: '6h Lock Alert: TY BCA Div A Attendance',
    message: 'Java Programming (Lecture 04) will auto-lock in 5h 42m. Post-lock changes require HOD approval.',
    category: 'Attendance',
    timeLabel: '35 min ago',
    createdAt: '2026-12-24T13:05:00Z',
    read: false,
    linkTo: '/staff/attendance',
    roles: ['staff'],
  },
  {
    id: 'n-4',
    title: '1 Proxy Coverage Request Awaiting Action',
    message: 'Naseema Kausar requested proxy coverage for SY BCS Web Tech Lab on 26 Dec (11:30 AM, Lab 2).',
    category: 'Tasks',
    timeLabel: '1 hr ago',
    createdAt: '2026-12-24T12:40:00Z',
    read: false,
    linkTo: '/staff/leave',
    roles: ['staff'],
  },
  {
    id: 'n-5',
    title: 'CSV Dry-Run Ready · 2026–27 Odd Term',
    message: 'HOD onboarding wizard now validates PRN uniqueness, mobile regex, and year/semester rules before commit.',
    category: 'System',
    timeLabel: '1 hr ago',
    createdAt: '2026-12-24T12:30:00Z',
    read: false,
    linkTo: '/hod/onboarding',
    roles: ['hod'],
  },
  {
    id: 'n-6',
    title: 'Attendance Threshold Status: Good Standing (92%)',
    message: 'You are safely above the 75% mandatory university requirement across all registered subjects.',
    category: 'Attendance',
    timeLabel: 'Yesterday',
    createdAt: '2026-12-23T16:15:00Z',
    read: true,
    linkTo: '/student/attendance',
    roles: ['student'],
  },
  {
    id: 'n-7',
    title: 'Verified Duty Leave Slip Published (DL-0042)',
    message: 'Your internal QR-verified approval slip is ready to verify and share with subject faculty.',
    category: 'Circulars',
    timeLabel: '2 days ago',
    createdAt: '2026-12-22T14:00:00Z',
    read: true,
    linkTo: '/verify/DL-0042',
    roles: ['student', 'hod', 'public'],
  },
];

function loadInitial(): AppNotification[] {
  if (API_CONFIG.mode === 'api') {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return [];
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_NOTIFICATIONS;
    const parsed = JSON.parse(raw) as AppNotification[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_NOTIFICATIONS;
  } catch {
    return SEED_NOTIFICATIONS;
  }
}

function persist(items: AppNotification[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

interface NotificationState {
  items: AppNotification[];
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  markRead: (id: string) => void;
  markAllRead: (role: 'public' | UserRole) => void;
  removeOne: (id: string) => void;
  clearRead: (role: 'public' | UserRole) => void;
  addNotification: (item: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void;
  forRole: (role: 'public' | UserRole) => AppNotification[];
  unreadCount: (role: 'public' | UserRole) => number;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  items: loadInitial(),
  drawerOpen: false,

  openDrawer: () => set({ drawerOpen: true }),
  closeDrawer: () => set({ drawerOpen: false }),
  toggleDrawer: () => set((s) => ({ drawerOpen: !s.drawerOpen })),

  markRead: (id) => {
    if (endpoints.isApiMode()) {
      void endpoints.notices.markRead(id).catch(() => undefined);
    }
    set((s) => {
      const next = s.items.map((n) => (n.id === id ? { ...n, read: true } : n));
      persist(next);
      return { items: next };
    });
  },

  markAllRead: (role) =>
    set((s) => {
      const next = s.items.map((n) => (n.roles.includes(role) ? { ...n, read: true } : n));
      persist(next);
      return { items: next };
    }),

  removeOne: (id) =>
    set((s) => {
      const next = s.items.filter((n) => n.id !== id);
      persist(next);
      return { items: next };
    }),

  clearRead: (role) =>
    set((s) => {
      const next = s.items.filter((n) => !(n.roles.includes(role) && n.read));
      persist(next);
      return { items: next };
    }),

  addNotification: (item) =>
    set((s) => {
      const created: AppNotification = {
        ...item,
        id: `n-${Date.now()}`,
        createdAt: new Date().toISOString(),
        read: false,
      };
      const next = [created, ...s.items];
      persist(next);
      return { items: next };
    }),

  forRole: (role) => get().items.filter((n) => n.roles.includes(role)),
  unreadCount: (role) => get().items.filter((n) => n.roles.includes(role) && !n.read).length,
}));
