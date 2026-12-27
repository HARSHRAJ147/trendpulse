// Real-world client-side persistent storage using IndexedDB
// Supports large real company CSV/Excel datasets (tens of thousands of rows)
// across page refreshes with zero backend required.

const DB_NAME = 'trendpulse_real_db';
const DB_VERSION = 1;
const STORE_NAME = 'folders';

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadAllFolders() {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? req.result : [];
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem('trendpulse_folders_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}

export async function saveFolder(folder) {
  const record = { ...folder, updatedAt: Date.now() };
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return record;
  }
}

export async function deleteFolder(id) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return false;
  }
}

export function generateBlankTemplateCSV() {
  const headers = ['Date', 'Category', 'Region', 'Revenue', 'Total_Cost', 'Orders', 'Returns', 'Profit'];
  const hint = ['YYYY-MM-DD', 'Product_or_Dept', 'Location', '0', '0', '0', '0', '0'];
  return [headers.join(','), hint.join(',')].join('\n');
}

export function exportFoldersBackupJSON(folders = []) {
  const payload = {
    app: 'TrendPulse',
    version: 1,
    exportedAt: new Date().toISOString(),
    folders,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `trendpulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function parseFoldersBackupFile(file) {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.folders) ? parsed.folders : null;
  if (!list) {
    throw new Error('Invalid backup file. Please select a TrendPulse JSON backup.');
  }
  const valid = list.filter((f) => f && f.name && Array.isArray(f.rows) && f.rows.length > 0);
  if (!valid.length) {
    throw new Error('No valid data folders found inside the backup file.');
  }
  return valid.map((f, i) => ({
    ...f,
    id: f.id || `restored-${Date.now()}-${i}`,
    updatedAt: Date.now(),
  }));
}
