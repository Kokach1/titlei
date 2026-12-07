import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { FavouriteTitleItem, HistoryEntry, TemplateItem } from '@/types/studio';

interface TitleiDBSchema extends DBSchema {
  history: {
    key: string;
    value: HistoryEntry;
    indexes: { 'by-updatedAt': string };
  };
  templates: {
    key: string;
    value: TemplateItem;
    indexes: { 'by-updatedAt': string };
  };
  favourites: {
    key: string;
    value: FavouriteTitleItem;
    indexes: { 'by-createdAt': string };
  };
}

const DB_NAME = 'titlei-studio-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<TitleiDBSchema>> | null = null;

function isIndexedDBAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && 'indexedDB' in window && window.indexedDB !== null;
  } catch {
    return false;
  }
}

async function getDB(): Promise<IDBPDatabase<TitleiDBSchema> | null> {
  if (!isIndexedDBAvailable()) return null;
  if (!dbPromise) {
    dbPromise = openDB<TitleiDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('history')) {
          const historyStore = db.createObjectStore('history', { keyPath: 'id' });
          historyStore.createIndex('by-updatedAt', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('templates')) {
          const templateStore = db.createObjectStore('templates', { keyPath: 'id' });
          templateStore.createIndex('by-updatedAt', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('favourites')) {
          const favStore = db.createObjectStore('favourites', { keyPath: 'id' });
          favStore.createIndex('by-createdAt', 'createdAt');
        }
      },
    }).catch(() => {
      dbPromise = null;
      return null as unknown as IDBPDatabase<TitleiDBSchema>;
    });
  }
  try {
    const db = await dbPromise;
    return db ?? null;
  } catch {
    return null;
  }
}

export async function listHistoryEntries(): Promise<HistoryEntry[]> {
  const db = await getDB();
  if (!db) return [];
  const items = await db.getAll('history');
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveHistoryEntry(entry: HistoryEntry): Promise<boolean> {
  const db = await getDB();
  if (!db) return false;
  await db.put('history', entry);
  return true;
}

export async function deleteHistoryEntry(id: string): Promise<boolean> {
  const db = await getDB();
  if (!db) return false;
  await db.delete('history', id);
  return true;
}

export async function clearHistoryEntries(): Promise<boolean> {
  const db = await getDB();
  if (!db) return false;
  await db.clear('history');
  return true;
}

export async function listCustomTemplates(): Promise<TemplateItem[]> {
  const db = await getDB();
  if (!db) return [];
  const items = await db.getAll('templates');
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveCustomTemplate(template: TemplateItem): Promise<boolean> {
  const db = await getDB();
  if (!db) return false;
  await db.put('templates', template);
  return true;
}

export async function deleteCustomTemplate(id: string): Promise<boolean> {
  const db = await getDB();
  if (!db) return false;
  await db.delete('templates', id);
  return true;
}

export async function listFavourites(): Promise<FavouriteTitleItem[]> {
  const db = await getDB();
  if (!db) return [];
  const items = await db.getAll('favourites');
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveFavourite(fav: FavouriteTitleItem): Promise<boolean> {
  const db = await getDB();
  if (!db) return false;
  await db.put('favourites', fav);
  return true;
}

export async function deleteFavourite(id: string): Promise<boolean> {
  const db = await getDB();
  if (!db) return false;
  await db.delete('favourites', id);
  return true;
}

export async function clearAllIndexedDBData(): Promise<boolean> {
  const db = await getDB();
  if (!db) return false;
  await Promise.all([
    db.clear('history'),
    db.clear('templates'),
    db.clear('favourites'),
  ]);
  return true;
}

export interface LocalStorageMetrics {
  historyCount: number;
  templateCount: number;
  favouriteCount: number;
  estimatedBytes: number;
  storageAvailable: boolean;
}

export async function getStorageMetrics(): Promise<LocalStorageMetrics> {
  const [history, templates, favourites] = await Promise.all([
    listHistoryEntries(),
    listCustomTemplates(),
    listFavourites(),
  ]);

  let prefsBytes = 0;
  try {
    const raw = window.localStorage.getItem('titlei-preferences') ?? '';
    prefsBytes = new Blob([raw]).size;
  } catch {
    prefsBytes = 0;
  }

  const dbPayload = JSON.stringify({ history, templates, favourites });
  const dbBytes = new Blob([dbPayload]).size;

  return {
    historyCount: history.length,
    templateCount: templates.length,
    favouriteCount: favourites.length,
    estimatedBytes: prefsBytes + dbBytes,
    storageAvailable: isIndexedDBAvailable(),
  };
}
