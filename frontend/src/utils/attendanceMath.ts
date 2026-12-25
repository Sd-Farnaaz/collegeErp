export type AttendanceMark = 'Present' | 'Absent' | 'Duty Leave';

export interface AttendanceStats {
  total: number;
  present: number;
  absent: number;
  dutyLeave: number;
  credited: number; // present + dutyLeave
  percentage: number;
}

/**
 * Formula B — Exact consecutive classes required to reach target threshold %
 * Solve (A + x) / (T + x) >= t  =>  x >= (t*T - A) / (1 - t)
 */
export function calculateClassesNeeded(credited: number, total: number, targetPercent: number): number {
  if (total === 0) return 0;
  const current = (credited / total) * 100;
  if (current >= targetPercent) return 0;
  const t = targetPercent / 100;
  if (t >= 1) return Number.POSITIVE_INFINITY;
  return Math.max(0, Math.ceil((t * total - credited) / (1 - t)));
}

/**
 * Formula C — Exact classes safe to miss while staying >= target threshold %
 * Solve A / (T + y) >= t  =>  y <= A/t - T
 */
export function calculateClassesCanMiss(credited: number, total: number, targetPercent: number): number {
  if (total === 0) return 0;
  const t = targetPercent / 100;
  if (t <= 0) return total;
  if ((credited / total) * 100 < targetPercent) return 0;
  return Math.max(0, Math.floor(credited / t - total));
}

/**
 * Formula A — Exact credited / conducted totals (NEVER unweighted avg of subject %s)
 */
export function computeStats(present: number, absent: number, dutyLeave: number): AttendanceStats {
  const total = present + absent + dutyLeave;
  const credited = present + dutyLeave;
  const percentage = total === 0 ? 100 : Math.round((credited / total) * 1000) / 10;
  return { total, present, absent, dutyLeave, credited, percentage };
}

export function formatLockCountdown(markedAtIso: string, lockWindowHours = 48): {
  isLocked: boolean;
  remainingMs: number;
  label: string;
  urgent: boolean;
} {
  const expiresAt = new Date(markedAtIso).getTime() + lockWindowHours * 3600 * 1000;
  const remainingMs = expiresAt - Date.now();
  if (remainingMs <= 0) {
    return { isLocked: true, remainingMs: 0, label: 'Locked (HOD approval req)', urgent: false };
  }
  const hrs = Math.floor(remainingMs / 3600000);
  const mins = Math.floor((remainingMs % 3600000) / 60000);
  return {
    isLocked: false,
    remainingMs,
    label: `${hrs}h ${String(mins).padStart(2, '0')}m left`,
    urgent: hrs < 6,
  };
}
