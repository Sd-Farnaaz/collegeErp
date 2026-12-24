import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface AttendanceDraftRecord {
  key: string; // `${slotId}_${date}`
  slotId: string;
  date: string;
  unitNumber: number;
  topicCovered: string;
  entries: Record<string, 'Present' | 'Absent' | 'Duty Leave'>;
  savedAt: string;
  synced: boolean;
}

export interface LleDraftRecord {
  key: string; // `${assessmentId}_${studentId}`
  assessmentId: string;
  studentId: string;
  answers: Record<string, string | number | number[]>;
  flaggedIds: string[];
  savedAt: string;
}

interface MacaErpDb extends DBSchema {
  attendanceDrafts: {
    key: string;
    value: AttendanceDraftRecord;
  };
  lleDrafts: {
    key: string;
    value: LleDraftRecord;
  };
}

let dbPromise: Promise<IDBPDatabase<MacaErpDb>> | null = null;

function getDb(): Promise<IDBPDatabase<MacaErpDb>> {
  if (!dbPromise) {
    dbPromise = openDB<MacaErpDb>('maca-erp-offline-v1', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('attendanceDrafts')) {
          db.createObjectStore('attendanceDrafts', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('lleDrafts')) {
          db.createObjectStore('lleDrafts', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveAttendanceDraft(draft: AttendanceDraftRecord): Promise<void> {
  const db = await getDb();
  await db.put('attendanceDrafts', draft);
}

export async function getAttendanceDraft(key: string): Promise<AttendanceDraftRecord | undefined> {
  const db = await getDb();
  return db.get('attendanceDrafts', key);
}

export async function listPendingAttendanceDrafts(): Promise<AttendanceDraftRecord[]> {
  const db = await getDb();
  const all = await db.getAll('attendanceDrafts');
  return all.filter((d) => !d.synced);
}

export async function deleteAttendanceDraft(key: string): Promise<void> {
  const db = await getDb();
  await db.delete('attendanceDrafts', key);
}

export async function saveLleDraft(draft: LleDraftRecord): Promise<void> {
  const db = await getDb();
  await db.put('lleDrafts', draft);
}

export async function getLleDraft(key: string): Promise<LleDraftRecord | undefined> {
  const db = await getDb();
  return db.get('lleDrafts', key);
}
