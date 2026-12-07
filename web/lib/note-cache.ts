const DB_NAME = "syncpad";
const STORE = "notes";

function openCache() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readNoteCache(documentId: string) {
  if (typeof indexedDB === "undefined") return null;
  try {
    const database = await openCache();
    return await new Promise<string | null>((resolve, reject) => {
      const request = database.transaction(STORE).objectStore(STORE).get(documentId);
      request.onsuccess = () => {
        const value = request.result;
        resolve(typeof value === "string" && value.length > 0 ? value : null);
      };
      request.onerror = () => reject(request.error);
    });
  } catch {
    return null;
  }
}

export async function writeNoteCache(documentId: string, state: string) {
  if (typeof indexedDB === "undefined" || !state) return;
  try {
    const database = await openCache();
    await new Promise<void>((resolve, reject) => {
      const request = database.transaction(STORE, "readwrite").objectStore(STORE).put(state, documentId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    // A missed cache only makes the next open wait for the saved copy.
  }
}
