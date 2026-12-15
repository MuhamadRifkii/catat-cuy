import Dexie from "dexie";

export const db = new Dexie("CatatCuyOfflineDB");

db.version(1).stores({
  notes: "clientId, serverId, isPinned, isArchived, isTrashed, updatedAt, syncStatus",
  noteImages: "clientId, noteClientId, serverId, syncStatus, order",
  labels: "clientId, serverId, name, syncStatus",
  syncQueue: "++id, entityType, action, entityClientId, createdAt",
  meta: "key",
});

export const clearLocalDatabase = async () => {
  await Promise.all([
    db.notes.clear(),
    db.noteImages.clear(),
    db.labels.clear(),
    db.syncQueue.clear(),
    db.meta.clear(),
  ]);
};

export const getMeta = async (key) => {
  const row = await db.meta.get(key);
  return row ? row.value : null;
};

export const setMeta = async (key, value) => {
  await db.meta.put({ key, value });
};
