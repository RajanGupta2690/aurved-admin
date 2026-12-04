export interface SampleDocument {
  id: string;
  name: string;
}

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('aurved-demo-application-files', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('documents');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveSampleDocuments(files: File[]): Promise<SampleDocument[]> {
  const allowed = new Map([['pdf', 'application/pdf'], ['png', 'image/png'], ['jpg', 'image/jpeg'], ['jpeg', 'image/jpeg']]);
  if (!files.length || files.length > 5) throw new Error('Attach between one and five sample files.');
  const db = await database();
  try {
    const entries = files.map((file) => {
      const type = allowed.get(file.name.slice(file.name.lastIndexOf('.') + 1).toLowerCase());
      if (!type || (file.type && file.type !== type) || file.size > 5 * 1024 * 1024 || file.size === 0) {
        throw new Error('Use non-empty PDF, PNG or JPEG sample files up to 5 MB each.');
      }
      const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, '0')).join('');
      return { document: { id, name: file.name }, file: new Blob([file], { type }) };
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('documents', 'readwrite');
      for (const { document, file } of entries) tx.objectStore('documents').put(file, document.id);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    return entries.map((entry) => entry.document);
  } finally {
    db.close();
  }
}

export async function readSampleDocument(id: string): Promise<Blob | undefined> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction('documents', 'readonly').objectStore('documents').get(id);
      request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : undefined);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export function clearSampleDocuments() {
  if (typeof indexedDB !== 'undefined') indexedDB.deleteDatabase('aurved-demo-application-files');
}
