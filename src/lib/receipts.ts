/**
 * Almacenamiento local de comprobantes de pago en IndexedDB ($0 de coste en la nube).
 * Comprime las imágenes en el navegador antes de guardarlas para ocupar muy poco espacio.
 */

const DB_NAME = 'marea-receipts';
const DB_VERSION = 1;
const STORE_NAME = 'receipts';
const MAX_DIMENSION = 1280;
const TARGET_QUALITY = 0.78;

export interface StoredReceiptRecord {
  transactionId: string;
  blob: Blob;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  createdAt: string;
}

function openReceiptsDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'transactionId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function loadImageElement(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen.'));
    };
    img.src = url;
  });
}

export async function compressReceiptImage(file: File | Blob): Promise<{
  blob: Blob;
  mimeType: string;
  width?: number;
  height?: number;
}> {
  if (typeof document === 'undefined' || !file.type.startsWith('image/')) {
    return { blob: file, mimeType: file.type || 'application/octet-stream' };
  }

  try {
    const img = await loadImageElement(file);
    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    if (!origW || !origH) {
      return { blob: file, mimeType: file.type };
    }

    const scale = Math.min(1, MAX_DIMENSION / Math.max(origW, origH));
    const width = Math.max(1, Math.round(origW * scale));
    const height = Math.max(1, Math.round(origH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { blob: file, mimeType: file.type, width: origW, height: origH };

    ctx.drawImage(img, 0, 0, width, height);

    const toBlob = (mime: string) =>
      new Promise<Blob | null>((res) => canvas.toBlob(res, mime, TARGET_QUALITY));

    const webp = await toBlob('image/webp');
    const candidate = webp && webp.size > 0 ? webp : await toBlob('image/jpeg');
    if (candidate && candidate.size > 0 && (candidate.size < file.size || scale < 1)) {
      return { blob: candidate, mimeType: candidate.type, width, height };
    }
    return { blob: file, mimeType: file.type, width: origW, height: origH };
  } catch {
    return { blob: file, mimeType: file.type || 'image/jpeg' };
  }
}

export async function saveReceipt(
  transactionId: string,
  file: File | Blob,
): Promise<StoredReceiptRecord | null> {
  const db = await openReceiptsDb();
  if (!db) return null;

  const compressed = await compressReceiptImage(file);
  const record: StoredReceiptRecord = {
    transactionId,
    blob: compressed.blob,
    mimeType: compressed.mimeType,
    size: compressed.blob.size,
    width: compressed.width,
    height: compressed.height,
    createdAt: new Date().toISOString(),
  };

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve(record);
      };
      tx.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function getReceipt(transactionId: string): Promise<StoredReceiptRecord | null> {
  const db = await openReceiptsDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(transactionId);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredReceiptRecord | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function deleteReceipt(transactionId: string): Promise<void> {
  const db = await openReceiptsDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(transactionId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function clearAllReceipts(): Promise<void> {
  const db = await openReceiptsDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export function formatReceiptSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}
