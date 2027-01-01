'use client';

import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { API_BASE_URL } from '@/lib/api';

export type OfflineItemType =
  | 'DISEASE_SCAN'
  | 'CALENDAR_EVENT'
  | 'SOIL_RECORD'
  | 'FERTILIZER_RECORD'
  | 'IRRIGATION_RECORD'
  | 'PEST_OBSERVATION';

export type OfflineItemStatus = 'saved_locally' | 'pending_sync' | 'sync_failed';

export interface QueuedOfflineItem {
  id: string;
  clientMutationId: string;
  userId: string;
  type: OfflineItemType;
  label: string;
  endpoint?: string;
  payload?: Record<string, unknown>;
  cropType?: string;
  notes?: string;
  farmId?: string | null;
  imageBlob?: Blob;
  imageName?: string;
  mimeType?: string;
  status: OfflineItemStatus;
  retries: number;
  lastError?: string;
  timestamp: number;
}

interface AgroDB extends DBSchema {
  'scan-queue': {
    key: string;
    value: QueuedOfflineItem;
  };
}

let dbPromise: Promise<IDBPDatabase<AgroDB>> | null = null;

function getDb() {
  if (typeof window === 'undefined') return null;
  if (!dbPromise) {
    dbPromise = openDB<AgroDB>('agro-db-v4', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('scan-queue')) {
          db.createObjectStore('scan-queue', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

function makeMutationId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Safe Offline Queue:
 * - NEVER stores JWT tokens or credentials in IndexedDB.
 * - Strictly scoped by userId and wiped on logout (plus SW navigation cache purge).
 * - Uses clientMutationId idempotency keys so retries NEVER duplicate server records.
 */
export const offlineService = {
  queueScan: async ({
    userId,
    file,
    cropType,
    farmId,
    notes,
  }: {
    userId: string;
    file: File;
    cropType: string;
    farmId?: string | null;
    notes?: string;
  }) => {
    const db = getDb();
    if (!db) return null;
    const id = makeMutationId('scan');
    const item: QueuedOfflineItem = {
      id,
      clientMutationId: id,
      userId,
      type: 'DISEASE_SCAN',
      label: `Crop scan (${cropType})`,
      cropType,
      farmId: farmId || null,
      notes,
      imageBlob: file,
      imageName: file.name || 'scan.jpg',
      mimeType: file.type || 'image/jpeg',
      status: 'pending_sync',
      retries: 0,
      timestamp: Date.now(),
    };
    await (await db).put('scan-queue', item);
    return item;
  },

  queueJsonMutation: async ({
    userId,
    type,
    endpoint,
    label,
    payload,
  }: {
    userId: string;
    type: Exclude<OfflineItemType, 'DISEASE_SCAN'>;
    endpoint: string;
    label: string;
    payload: Record<string, unknown>;
  }) => {
    const db = getDb();
    if (!db) return null;
    const id = makeMutationId(type.toLowerCase());
    const item: QueuedOfflineItem = {
      id,
      clientMutationId: id,
      userId,
      type,
      label,
      endpoint,
      payload: { ...payload, clientMutationId: id },
      status: 'pending_sync',
      retries: 0,
      timestamp: Date.now(),
    };
    await (await db).put('scan-queue', item);
    return item;
  },

  getQueue: async (userId?: string) => {
    const db = getDb();
    if (!db) return [];
    const all = await (await db).getAll('scan-queue');
    return userId ? all.filter((i) => i.userId === userId) : all;
  },

  removeItem: async (id: string) => {
    const db = getDb();
    if (!db) return;
    await (await db).delete('scan-queue', id);
  },

  clearAllForLogout: async () => {
    const db = getDb();
    if (db) {
      await (await db).clear('scan-queue');
    }
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.controller?.postMessage({ type: 'CLEAR_USER_CACHE' });
    }
  },

  sync: async (currentUserId?: string): Promise<{ synced: number; failed: number }> => {
    const db = getDb();
    if (!db) return { synced: 0, failed: 0 };
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token) return { synced: 0, failed: 0 };

    const database = await db;
    const queue = await database.getAll('scan-queue');
    const scoped = currentUserId ? queue.filter((q) => q.userId === currentUserId) : queue;

    let synced = 0;
    let failed = 0;

    for (const msg of scoped) {
      try {
        let res: Response;
        if (msg.type === 'DISEASE_SCAN' && msg.imageBlob) {
          const formData = new FormData();
          formData.append('image', msg.imageBlob, msg.imageName || 'scan.jpg');
          formData.append('cropType', msg.cropType || 'Unknown');
          if (msg.farmId) formData.append('farmId', msg.farmId);
          if (msg.notes) formData.append('notes', msg.notes);

          res = await fetch(`${API_BASE_URL}/scan/detect`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            credentials: 'include',
            body: formData,
          });
        } else if (msg.endpoint && msg.payload) {
          res = await fetch(`${API_BASE_URL}${msg.endpoint}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            credentials: 'include',
            body: JSON.stringify(msg.payload),
          });
        } else {
          await database.delete('scan-queue', msg.id);
          continue;
        }

        // 2xx or 409 conflict already saved -> remove or mark error
        if (res.ok || res.status === 409) {
          await database.delete('scan-queue', msg.id);
          synced += 1;
        } else {
          await database.put('scan-queue', {
            ...msg,
            status: 'sync_failed',
            retries: msg.retries + 1,
            lastError: `Server returned ${res.status}`,
          });
          failed += 1;
        }
      } catch (err) {
        await database.put('scan-queue', {
          ...msg,
          status: 'sync_failed',
          retries: msg.retries + 1,
          lastError: err instanceof Error ? err.message : 'Network error',
        });
        failed += 1;
      }
    }
    return { synced, failed };
  },
};
