const storeName = 'attachments';
type AttachmentArea = 'messages' | 'discussions' | 'ask-ai';

function openAttachments(area: AttachmentArea): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(`naluree.${area}`, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withAttachments<T>(area: AttachmentArea, mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openAttachments(area);
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = operation(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function saveAttachment(area: AttachmentArea, id: string, file: File) {
  await withAttachments(area, 'readwrite', (store) => store.put(file, id));
}

export async function deleteAttachment(area: AttachmentArea, id: string) {
  await withAttachments(area, 'readwrite', (store) => store.delete(id));
}

export async function readAttachment(area: AttachmentArea, id: string) {
  const file: unknown = await withAttachments(area, 'readonly', (store) => store.get(id));
  if (!(file instanceof Blob)) throw new Error('Attachment not found');
  return file;
}

export async function downloadAttachment(area: AttachmentArea, id: string, name: string) {
  const file = await readAttachment(area, id);
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

