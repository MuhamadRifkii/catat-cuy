import { db } from "../db/database";
import { generateId } from "../utils/helper";
import { compressImageFile } from "../utils/imageCompression";
import { refreshPendingCount, scheduleSync } from "./syncEngine";

const enqueue = async (entityType, action, entityClientId, payload = {}) => {
  // Collapse duplicate pending upserts for the same note
  if (entityType === "note" && action === "upsert") {
    const existing = await db.syncQueue
      .where("entityClientId")
      .equals(entityClientId)
      .filter((q) => q.entityType === "note" && q.action === "upsert")
      .first();
    if (existing) {
      await db.syncQueue.update(existing.id, {
        payload,
        createdAt: new Date().toISOString(),
      });
      await refreshPendingCount();
      scheduleSync();
      return;
    }
  }

  await db.syncQueue.add({
    entityType,
    action,
    entityClientId,
    payload,
    createdAt: new Date().toISOString(),
  });
  await refreshPendingCount();
  scheduleSync();
};

const POSITION_GAP = 1024;

export const createNoteLocal = async ({
  title = "",
  content = "",
  noteType = "text",
  checklistItems = [],
  color = "default",
  isPinned = false,
  isArchived = false,
  labelClientIds = [],
  pendingFiles = [],
}) => {
  const now = new Date().toISOString();
  const clientId = generateId();
  const existingNotes = await db.notes.toArray();
  const minPosition = existingNotes.reduce(
    (min, n) => Math.min(min, typeof n.position === "number" ? n.position : 0),
    0
  );

  const note = {
    clientId,
    serverId: null,
    title,
    content,
    noteType,
    checklistItems,
    color,
    isPinned,
    isArchived,
    isTrashed: false,
    trashedAt: null,
    position: minPosition - POSITION_GAP,
    labelClientIds,
    createdAt: now,
    updatedAt: now,
    syncStatus: "pending",
  };

  await db.notes.put(note);
  await enqueue("note", "upsert", clientId);

  if (pendingFiles.length > 0) {
    await addImagesToNoteLocal(clientId, pendingFiles);
  }

  return note;
};

export const updateNoteLocal = async (clientId, patch) => {
  const existing = await db.notes.get(clientId);
  if (!existing) return null;

  const updated = {
    ...existing,
    ...patch,
    updatedAt: new Date().toISOString(),
    syncStatus: "pending",
  };

  await db.notes.put(updated);
  await enqueue("note", "upsert", clientId);
  return updated;
};

export const togglePinLocal = async (clientId) => {
  const note = await db.notes.get(clientId);
  if (!note) return;
  const nextPinned = !note.isPinned;
  await updateNoteLocal(clientId, {
    isPinned: nextPinned,
    isArchived: nextPinned ? false : note.isArchived,
  });
  return nextPinned;
};

export const toggleArchiveLocal = async (clientId) => {
  const note = await db.notes.get(clientId);
  if (!note) return;
  const nextArchived = !note.isArchived;
  await updateNoteLocal(clientId, {
    isArchived: nextArchived,
    isPinned: nextArchived ? false : note.isPinned,
  });
  return nextArchived;
};

export const trashNoteLocal = async (clientId) => {
  await updateNoteLocal(clientId, {
    isTrashed: true,
    isPinned: false,
    trashedAt: new Date().toISOString(),
  });
};

export const restoreNoteLocal = async (clientId) => {
  await updateNoteLocal(clientId, {
    isTrashed: false,
    trashedAt: null,
  });
};

export const deleteNotePermanentlyLocal = async (clientId) => {
  const note = await db.notes.get(clientId);
  if (!note) return;

  await db.noteImages.where("noteClientId").equals(clientId).delete();
  await db.notes.delete(clientId);

  if (note.serverId) {
    await enqueue("note", "delete", clientId, { serverId: note.serverId });
  } else {
    // Never synced to server; just remove queued upserts & uploads
    const stale = await db.syncQueue
      .where("entityClientId")
      .equals(clientId)
      .toArray();
    await db.syncQueue.bulkDelete(stale.map((s) => s.id));
    await refreshPendingCount();
  }
};

export const emptyTrashLocal = async () => {
  const trashed = await db.notes.filter((n) => n.isTrashed).toArray();
  const ids = trashed.map((n) => n.clientId);

  for (const cid of ids) {
    await db.noteImages.where("noteClientId").equals(cid).delete();
  }
  await db.notes.bulkDelete(ids);
  await enqueue("note", "emptyTrash", "trash-all");
};

export const addImagesToNoteLocal = async (noteClientId, files) => {
  const existingImages = await db.noteImages
    .where("noteClientId")
    .equals(noteClientId)
    .toArray();
  let order = existingImages.length;

  const added = [];
  for (const file of files) {
    const compressed = await compressImageFile(file);
    const imgClientId = generateId();
    const record = {
      clientId: imgClientId,
      noteClientId,
      serverId: null,
      url: null,
      publicId: null,
      mimeType: compressed.mimeType,
      width: compressed.width,
      height: compressed.height,
      size: compressed.size,
      order: order++,
      blob: compressed.blob,
      syncStatus: "pending",
    };
    await db.noteImages.put(record);
    await enqueue("image", "upload", imgClientId, { noteClientId });
    added.push(record);
  }

  await db.notes.update(noteClientId, { updatedAt: new Date().toISOString() });
  return added;
};

export const removeImageFromNoteLocal = async (noteClientId, imageClientId) => {
  const img = await db.noteImages.get(imageClientId);
  if (!img) return;
  const note = await db.notes.get(noteClientId);

  await db.noteImages.delete(imageClientId);

  if (img.serverId) {
    await enqueue("image", "delete", imageClientId, {
      noteServerId: note?.serverId,
      noteClientId,
      imageServerId: img.serverId,
    });
  } else {
    const stale = await db.syncQueue
      .where("entityClientId")
      .equals(imageClientId)
      .toArray();
    await db.syncQueue.bulkDelete(stale.map((s) => s.id));
    await refreshPendingCount();
  }
};

export const createLabelLocal = async (name) => {
  const trimmed = name.trim();
  if (!trimmed) return null;

  const existing = await db.labels
    .filter((l) => l.name.toLowerCase() === trimmed.toLowerCase())
    .first();
  if (existing) return existing;

  const clientId = generateId();
  const label = {
    clientId,
    serverId: null,
    name: trimmed,
    syncStatus: "pending",
  };
  await db.labels.put(label);
  await enqueue("label", "create", clientId, { name: trimmed });
  return label;
};

export const renameLabelLocal = async (clientId, newName) => {
  const trimmed = newName.trim();
  if (!trimmed) return;
  await db.labels.update(clientId, { name: trimmed, syncStatus: "pending" });
  await enqueue("label", "update", clientId, { name: trimmed });
};

export const deleteLabelLocal = async (clientId) => {
  const label = await db.labels.get(clientId);
  if (!label) return;

  // Remove label from all notes locally
  const notesWithLabel = await db.notes
    .filter((n) => (n.labelClientIds || []).includes(clientId))
    .toArray();
  for (const n of notesWithLabel) {
    await db.notes.update(n.clientId, {
      labelClientIds: (n.labelClientIds || []).filter((id) => id !== clientId),
    });
  }

  await db.labels.delete(clientId);
  await enqueue("label", "delete", clientId, { serverId: label.serverId });
};

export const toggleNoteLabelLocal = async (noteClientId, labelClientId) => {
  const note = await db.notes.get(noteClientId);
  if (!note) return;
  const current = note.labelClientIds || [];
  const next = current.includes(labelClientId)
    ? current.filter((id) => id !== labelClientId)
    : [...current, labelClientId];
  await updateNoteLocal(noteClientId, { labelClientIds: next });
};

export const reorderNotesLocal = async (
  orderedClientIds,
  movedClientId,
  extraPatch = {}
) => {
  const now = new Date().toISOString();

  await db.transaction("rw", db.notes, db.syncQueue, async () => {
    const notes = await db.notes.bulkGet(orderedClientIds);
    const updatedIds = [];

    const queueUpsert = async (cid) => {
      const existingQueue = await db.syncQueue
        .where("entityClientId")
        .equals(cid)
        .filter((q) => q.entityType === "note" && q.action === "upsert")
        .first();

      if (existingQueue) {
        await db.syncQueue.update(existingQueue.id, { createdAt: now });
      } else {
        await db.syncQueue.add({
          entityType: "note",
          action: "upsert",
          entityClientId: cid,
          payload: {},
          createdAt: now,
        });
      }
    };

    const targetIdx = orderedClientIds.indexOf(movedClientId);
    const movedNote = targetIdx >= 0 ? notes[targetIdx] : null;
    const prevNote = targetIdx > 0 ? notes[targetIdx - 1] : null;
    const nextNote =
      targetIdx >= 0 && targetIdx < notes.length - 1 ? notes[targetIdx + 1] : null;

    // Try O(1) single-note position calculation using midpoint / gap spacing
    let newPosition = null;
    let needsRebalance = false;

    if (movedNote) {
      if (!prevNote && !nextNote) {
        newPosition = 0;
      } else if (!prevNote && nextNote) {
        const nextPos = typeof nextNote.position === "number" ? nextNote.position : 0;
        newPosition = nextPos - POSITION_GAP;
      } else if (prevNote && !nextNote) {
        const prevPos = typeof prevNote.position === "number" ? prevNote.position : 0;
        newPosition = prevPos + POSITION_GAP;
      } else {
        const prevPos = typeof prevNote.position === "number" ? prevNote.position : 0;
        const nextPos = typeof nextNote.position === "number" ? nextNote.position : 0;
        if (nextPos - prevPos > 1) {
          newPosition = Math.floor((prevPos + nextPos) / 2);
        } else {
          // Neighbors have no integer gap left (or legacy equal positions) -> rebalance once
          needsRebalance = true;
        }
      }
    } else {
      needsRebalance = true;
    }

    if (!needsRebalance && movedNote && newPosition !== null) {
      await db.notes.update(movedClientId, {
        ...extraPatch,
        position: newPosition,
        updatedAt: now,
        syncStatus: "pending",
      });
      updatedIds.push(movedClientId);
    } else {
      // Auto-rebalance with clean 1024 spacing so future drags are O(1)
      for (let i = 0; i < orderedClientIds.length; i++) {
        const cid = orderedClientIds[i];
        const existing = notes[i];
        if (!existing) continue;

        const targetPos = i * POSITION_GAP;
        const patchForNote = cid === movedClientId ? extraPatch : {};
        const changed =
          existing.position !== targetPos ||
          Object.keys(patchForNote).some((k) => existing[k] !== patchForNote[k]);

        if (changed) {
          await db.notes.update(cid, {
            ...patchForNote,
            position: targetPos,
            updatedAt: now,
            syncStatus: "pending",
          });
          updatedIds.push(cid);
        }
      }
    }

    for (const cid of updatedIds) {
      await queueUpsert(cid);
    }
  });

  await refreshPendingCount();
  scheduleSync();
};
