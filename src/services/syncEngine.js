import { db, getMeta, setMeta } from "../db/database";
import { useAppStore } from "../store/useAppStore";
import { apiRequest } from "../utils/api";
import { stripHtmlToPlainText } from "../utils/helper";

let isSyncingLock = false;
let syncTimer = null;

export const refreshPendingCount = async () => {
  const count = await db.syncQueue.count();
  useAppStore.getState().setSyncState({ pendingSyncCount: count });
  return count;
};

export const scheduleSync = (delayMs = 400) => {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncNow();
  }, delayMs);
};

const mergeServerNoteToLocal = async (serverNote) => {
  const clientId = serverNote.clientId || `server-${serverNote.id}`;
  const existing =
    (await db.notes.get(clientId)) ||
    (await db.notes.where("serverId").equals(serverNote.id).first());

  const localClientId = existing ? existing.clientId : clientId;

  // If local note has unsynced edits newer than server, keep local content
  if (
    existing &&
    existing.syncStatus === "pending" &&
    new Date(existing.updatedAt) > new Date(serverNote.updatedAt)
  ) {
    await db.notes.update(localClientId, { serverId: serverNote.id });
    return;
  }

  const labelClientIds = (serverNote.labels || []).map(
    (l) => l.clientId || `server-lbl-${l.id}`
  );

  await db.notes.put({
    clientId: localClientId,
    serverId: serverNote.id,
    title: serverNote.title || "",
    content: stripHtmlToPlainText(serverNote.content || ""),
    noteType: serverNote.noteType || "text",
    checklistItems: Array.isArray(serverNote.checklistItems)
      ? serverNote.checklistItems
      : [],
    color: serverNote.color || "default",
    isPinned: Boolean(serverNote.isPinned),
    isArchived: Boolean(serverNote.isArchived),
    isTrashed: Boolean(serverNote.isTrashed),
    trashedAt: serverNote.trashedAt || null,
    position: serverNote.position || 0,
    labelClientIds,
    createdAt: serverNote.createdAt,
    updatedAt: serverNote.updatedAt,
    syncStatus: "synced",
  });

  // Reconcile server images for this note
  const serverImages = serverNote.images || [];
  const localImages = await db.noteImages
    .where("noteClientId")
    .equals(localClientId)
    .toArray();

  const serverImgClientIds = new Set();

  for (const sImg of serverImages) {
    const imgClientId = sImg.clientId || `server-img-${sImg.id}`;
    serverImgClientIds.add(imgClientId);
    const localImg = localImages.find(
      (li) => li.clientId === imgClientId || li.serverId === sImg.id
    );

    await db.noteImages.put({
      clientId: localImg ? localImg.clientId : imgClientId,
      noteClientId: localClientId,
      serverId: sImg.id,
      url: sImg.url,
      publicId: sImg.publicId,
      mimeType: sImg.mimeType,
      width: sImg.width,
      height: sImg.height,
      size: sImg.size,
      order: sImg.order || 0,
      blob: localImg?.blob || null,
      syncStatus: "synced",
    });
  }

  // Remove synced local images that no longer exist on server
  for (const lImg of localImages) {
    if (
      lImg.syncStatus === "synced" &&
      !serverImgClientIds.has(lImg.clientId) &&
      !serverImages.some((si) => si.id === lImg.serverId)
    ) {
      await db.noteImages.delete(lImg.clientId);
    }
  }
};

const mergeServerLabelsToLocal = async (serverLabels) => {
  if (!Array.isArray(serverLabels)) return;
  for (const sLbl of serverLabels) {
    const clientId = sLbl.clientId || `server-lbl-${sLbl.id}`;
    const existing =
      (await db.labels.get(clientId)) ||
      (await db.labels.where("serverId").equals(sLbl.id).first());

    if (existing && existing.syncStatus === "pending") {
      await db.labels.update(existing.clientId, { serverId: sLbl.id });
      continue;
    }

    await db.labels.put({
      clientId: existing ? existing.clientId : clientId,
      serverId: sLbl.id,
      name: sLbl.name,
      syncStatus: "synced",
    });
  }
};

export const hydrateSessionOfflineFirst = async () => {
  const store = useAppStore.getState();
  const token = store.token;
  if (!token) return null;

  // 1. Load cached user profile immediately from IndexedDB
  const cachedUser = await getMeta("userInfo");
  if (cachedUser) {
    store.setUserInfo(cachedUser);
  }

  // 2. If online, verify & refresh profile in background
  if (navigator.onLine) {
    try {
      const data = await apiRequest("/api/v2/auth/get-user", { token });
      if (data.user) {
        await setMeta("userInfo", data.user);
        store.setUserInfo(data.user);
        return data.user;
      }
    } catch (error) {
      if (error.status === 401) {
        store.setSyncState({ sessionExpired: true });
      }
      // If network error, silently stay in offline mode with cachedUser
    }
  }

  return cachedUser;
};

export const syncNow = async ({ forceFullPull = false } = {}) => {
  const store = useAppStore.getState();
  const token = store.token;

  if (!token) return;
  if (!navigator.onLine) {
    store.setSyncState({ isOnline: false, syncStatus: "offline" });
    await refreshPendingCount();
    return;
  }
  if (isSyncingLock) return;

  isSyncingLock = true;
  store.setSyncState({ syncStatus: "syncing", syncError: null });

  try {
    const queueItems = await db.syncQueue.orderBy("id").toArray();

    // 1. Process label mutations first
    const labelItems = queueItems.filter((q) => q.entityType === "label");
    for (const item of labelItems) {
      try {
        if (item.action === "create") {
          const res = await apiRequest("/api/v2/labels", {
            method: "POST",
            token,
            body: {
              name: item.payload.name,
              clientId: item.entityClientId,
            },
          });
          if (res.label) {
            await db.labels.update(item.entityClientId, {
              serverId: res.label.id,
              syncStatus: "synced",
            });
          }
        } else if (item.action === "update") {
          const lbl = await db.labels.get(item.entityClientId);
          const idOrClient = lbl?.serverId || item.entityClientId;
          await apiRequest(`/api/v2/labels/${idOrClient}`, {
            method: "PUT",
            token,
            body: { name: item.payload.name },
          });
          if (lbl) {
            await db.labels.update(item.entityClientId, {
              syncStatus: "synced",
            });
          }
        } else if (item.action === "delete") {
          const idOrClient = item.payload?.serverId || item.entityClientId;
          await apiRequest(`/api/v2/labels/${idOrClient}`, {
            method: "DELETE",
            token,
          }).catch((e) => {
            if (e.status !== 404) throw e;
          });
        }
        await db.syncQueue.delete(item.id);
      } catch (err) {
        if (err.isNetworkError || err.status === 401) throw err;
        await db.syncQueue.delete(item.id);
      }
    }

    // 2. Batch sync note mutations + delta pull
    const noteItems = queueItems.filter((q) => q.entityType === "note");
    const allLabels = await db.labels.toArray();
    const labelMap = new Map(allLabels.map((l) => [l.clientId, l.serverId || l.clientId]));

    // Deduplicate consecutive upserts for the same noteClientId
    const mutations = [];
    const processedNoteQueueIds = [];

    for (const item of noteItems) {
      processedNoteQueueIds.push(item.id);
      if (item.action === "upsert") {
        const note = await db.notes.get(item.entityClientId);
        if (!note) continue;
        mutations.push({
          type: "upsert",
          payload: {
            id: note.serverId || undefined,
            clientId: note.clientId,
            title: note.title || "",
            content: note.content || "",
            noteType: note.noteType || "text",
            checklistItems: note.checklistItems || [],
            color: note.color || "default",
            isPinned: Boolean(note.isPinned),
            isArchived: Boolean(note.isArchived),
            isTrashed: Boolean(note.isTrashed),
            trashedAt: note.trashedAt || null,
            position: note.position || 0,
            labelIds: (note.labelClientIds || []).map(
              (cid) => labelMap.get(cid) || cid
            ),
            updatedAt: note.updatedAt,
          },
        });
      } else if (item.action === "delete") {
        mutations.push({
          type: "delete",
          payload: {
            id: item.payload?.serverId,
            clientId: item.entityClientId,
          },
        });
      } else if (item.action === "emptyTrash") {
        mutations.push({ type: "emptyTrash", payload: {} });
      }
    }

    const lastSyncedAt = forceFullPull ? null : await getMeta("lastSyncedAt");

    const syncRes = await apiRequest("/api/v2/notes/sync", {
      method: "POST",
      token,
      body: { mutations, lastSyncedAt },
    });

    // Clear processed note queue entries
    if (processedNoteQueueIds.length > 0) {
      await db.syncQueue.bulkDelete(processedNoteQueueIds);
    }

    // Mark synced results and reconcile serverId
    for (const r of syncRes.results || []) {
      if (r.type === "upsert" && r.clientId && r.serverId) {
        const local = await db.notes.get(r.clientId);
        if (local) {
          await db.notes.update(r.clientId, {
            serverId: r.serverId,
            syncStatus: "synced",
          });
        }
      }
    }

    if (syncRes.labels) {
      await mergeServerLabelsToLocal(syncRes.labels);
    }

    if (Array.isArray(syncRes.notes)) {
      for (const sNote of syncRes.notes) {
        await mergeServerNoteToLocal(sNote);
      }
    }

    // 3. Process image uploads & deletes
    const imageItems = queueItems.filter((q) => q.entityType === "image");
    for (const item of imageItems) {
      try {
        if (item.action === "upload") {
          const img = await db.noteImages.get(item.entityClientId);
          if (!img || !img.blob) {
            await db.syncQueue.delete(item.id);
            continue;
          }
          const parentNote = await db.notes.get(img.noteClientId);
          if (!parentNote) {
            await db.syncQueue.delete(item.id);
            continue;
          }

          const noteIdentifier = parentNote.serverId || parentNote.clientId;
          const formData = new FormData();
          const ext = img.mimeType?.includes("webp") ? "webp" : "jpg";
          formData.append("image", img.blob, `${img.clientId}.${ext}`);
          formData.append("clientId", img.clientId);
          formData.append("order", String(img.order || 0));

          const uploadRes = await apiRequest(
            `/api/v2/notes/${noteIdentifier}/images`,
            {
              method: "POST",
              token,
              body: formData,
              isFormData: true,
              timeoutMs: 45000,
            }
          );

          if (uploadRes.image) {
            await db.noteImages.update(img.clientId, {
              serverId: uploadRes.image.id,
              url: uploadRes.image.url,
              publicId: uploadRes.image.publicId,
              syncStatus: "synced",
            });
          }
          await db.syncQueue.delete(item.id);
        } else if (item.action === "delete") {
          const { noteServerId, noteClientId, imageServerId } =
            item.payload || {};
          const noteIdentifier = noteServerId || noteClientId;
          const imgIdentifier = imageServerId || item.entityClientId;
          if (noteIdentifier) {
            await apiRequest(
              `/api/v2/notes/${noteIdentifier}/images/${imgIdentifier}`,
              {
                method: "DELETE",
                token,
              }
            ).catch((e) => {
              if (e.status !== 404) throw e;
            });
          }
          await db.syncQueue.delete(item.id);
        }
      } catch (err) {
        if (err.isNetworkError || err.status === 401) throw err;
        // If Cloudinary is not configured yet (503), keep image locally & show clear warning
        if (err.status === 503) {
          store.showSnackbar(err.message);
          break;
        }
        await db.syncQueue.delete(item.id);
      }
    }

    if (syncRes.serverTime) {
      await setMeta("lastSyncedAt", syncRes.serverTime);
    }

    const remaining = await refreshPendingCount();
    store.setSyncState({
      syncStatus: remaining === 0 ? "synced" : "idle",
      syncError: null,
      sessionExpired: false,
    });
  } catch (error) {
    if (error.status === 401) {
      store.setSyncState({
        syncStatus: "error",
        sessionExpired: true,
        syncError: "Sesi login kedaluwarsa. Data offline aman—silakan login ulang.",
      });
    } else if (error.isNetworkError) {
      store.setSyncState({
        syncStatus: "offline",
        isOnline: false,
      });
    } else {
      store.setSyncState({
        syncStatus: "error",
        syncError: error.message || "Gagal menyinkronkan",
      });
    }
    await refreshPendingCount();
  } finally {
    isSyncingLock = false;
  }
};

export const initSyncListeners = () => {
  const handleOnline = () => {
    useAppStore.getState().setIsOnline(true);
    syncNow();
  };

  const handleOffline = () => {
    useAppStore.getState().setIsOnline(false);
  };

  const handleVisibility = () => {
    if (document.visibilityState === "visible" && navigator.onLine) {
      syncNow();
    }
  };

  window.addEventListener("online", handleOnline);
  window.addEventListener("offline", handleOffline);
  document.addEventListener("visibilitychange", handleVisibility);

  return () => {
    window.removeEventListener("online", handleOnline);
    window.removeEventListener("offline", handleOffline);
    document.removeEventListener("visibilitychange", handleVisibility);
  };
};
