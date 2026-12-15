import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  arrayMove,
  rectSortingStrategy,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  Lightbulb,
  Archive,
  Trash2,
  Tag,
  SearchX,
  AlertTriangle,
} from "lucide-react";
import { db } from "../../db/database";
import { useAppStore } from "../../store/useAppStore";
import {
  hydrateSessionOfflineFirst,
  initSyncListeners,
  refreshPendingCount,
  syncNow,
} from "../../services/syncEngine";
import {
  emptyTrashLocal,
  reorderNotesLocal,
} from "../../services/notesRepository";
import Topbar from "../../component/keep/Topbar";
import Sidebar from "../../component/keep/Sidebar";
import NoteComposer from "../../component/keep/NoteComposer";
import KeepNoteCard from "../../component/keep/KeepNoteCard";
import SortableNoteCard from "../../component/keep/SortableNoteCard";
import NoteEditorModal from "../../component/keep/NoteEditorModal";
import LabelManagerModal from "../../component/keep/LabelManagerModal";
import ImageLightbox from "../../component/keep/ImageLightbox";
import Snackbar from "../../component/keep/Snackbar";

export default function Home() {
  const navigate = useNavigate();
  const {
    token,
    activeView,
    activeLabelId,
    searchQuery,
    viewMode,
    activeNoteClientId,
    setActiveNoteClientId,
    labelModalOpen,
    setLabelModalOpen,
    lightbox,
    closeLightbox,
    sessionExpired,
    showSnackbar,
  } = useAppStore();

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    let cleanupListeners;
    const bootstrap = async () => {
      await hydrateSessionOfflineFirst();
      await refreshPendingCount();
      cleanupListeners = initSyncListeners();
      syncNow();
    };

    bootstrap();

    return () => {
      if (cleanupListeners) cleanupListeners();
    };
  }, [token, navigate]);

  const allNotes = useLiveQuery(() => db.notes.toArray(), [], []);
  const allImages = useLiveQuery(() => db.noteImages.toArray(), [], []);
  const allLabels = useLiveQuery(
    () => db.labels.orderBy("name").toArray(),
    [],
    []
  );

  const imagesByNote = useMemo(() => {
    const map = new Map();
    for (const img of allImages) {
      const list = map.get(img.noteClientId) || [];
      list.push(img);
      map.set(img.noteClientId, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.order || 0) - (b.order || 0));
    }
    return map;
  }, [allImages]);

  const activeLabel = useMemo(
    () => allLabels.find((l) => l.clientId === activeLabelId) || null,
    [allLabels, activeLabelId]
  );

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return allNotes
      .filter((note) => {
        if (activeView === "trash") {
          if (!note.isTrashed) return false;
        } else if (activeView === "archive") {
          if (note.isTrashed || !note.isArchived) return false;
        } else if (activeView === "label") {
          if (
            note.isTrashed ||
            !(note.labelClientIds || []).includes(activeLabelId)
          ) {
            return false;
          }
        } else {
          if (note.isTrashed || note.isArchived) return false;
        }

        if (!q) return true;
        const inTitle = (note.title || "").toLowerCase().includes(q);
        const inContent = (note.content || "").toLowerCase().includes(q);
        const inChecklist = (note.checklistItems || []).some((i) =>
          (i.text || "").toLowerCase().includes(q)
        );
        const inLabels = (note.labelClientIds || []).some((lid) => {
          const lbl = allLabels.find((l) => l.clientId === lid);
          return lbl && lbl.name.toLowerCase().includes(q);
        });
        return inTitle || inContent || inChecklist || inLabels;
      })
      .sort((a, b) => {
        const posA = typeof a.position === "number" ? a.position : 0;
        const posB = typeof b.position === "number" ? b.position : 0;
        if (posA !== posB) return posA - posB;
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      });
  }, [allNotes, activeView, activeLabelId, searchQuery, allLabels]);

  const [draggingId, setDraggingId] = useState(null);
  const [optimisticOrder, setOptimisticOrder] = useState(null); // { pinned: string[], other: string[] }
  const isAnyDragging = Boolean(draggingId);

  const pinnedNotes = useMemo(() => {
    if (activeView !== "notes" && activeView !== "label") return [];
    const base = filteredNotes.filter((n) => n.isPinned);
    if (!optimisticOrder?.pinned) return base;
    const map = new Map(filteredNotes.map((n) => [n.clientId, n]));
    const ordered = optimisticOrder.pinned
      .map((id) => map.get(id))
      .filter(Boolean);
    const seen = new Set(ordered.map((n) => n.clientId));
    for (const n of base) {
      if (!seen.has(n.clientId)) ordered.push(n);
    }
    return ordered;
  }, [filteredNotes, activeView, optimisticOrder]);

  const otherNotes = useMemo(() => {
    const base =
      activeView === "notes" || activeView === "label"
        ? filteredNotes.filter((n) => !n.isPinned)
        : filteredNotes;
    if (!optimisticOrder?.other) return base;
    const map = new Map(filteredNotes.map((n) => [n.clientId, n]));
    const ordered = optimisticOrder.other
      .map((id) => map.get(id))
      .filter(Boolean);
    const seen = new Set(ordered.map((n) => n.clientId));
    for (const n of base) {
      if (!seen.has(n.clientId)) ordered.push(n);
    }
    return ordered;
  }, [filteredNotes, activeView, optimisticOrder]);

  const activeNote = useMemo(
    () => allNotes.find((n) => n.clientId === activeNoteClientId) || null,
    [allNotes, activeNoteClientId]
  );

  const dragDisabled = activeView === "trash" || Boolean(searchQuery.trim());

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const draggingNote = useMemo(
    () => (draggingId ? allNotes.find((n) => n.clientId === draggingId) : null),
    [allNotes, draggingId]
  );

  const handleDragStart = (event) => {
    setDraggingId(event.active.id);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      setDraggingId(null);
      return;
    }

    const activeId = active.id;
    const overId = over.id;

    const inPinnedActive = pinnedNotes.some((n) => n.clientId === activeId);
    const inPinnedOver = pinnedNotes.some((n) => n.clientId === overId);

    if (inPinnedActive && inPinnedOver) {
      const oldIdx = pinnedNotes.findIndex((n) => n.clientId === activeId);
      const newIdx = pinnedNotes.findIndex((n) => n.clientId === overId);
      const reordered = arrayMove(pinnedNotes, oldIdx, newIdx).map(
        (n) => n.clientId
      );
      setOptimisticOrder({
        pinned: reordered,
        other: otherNotes.map((n) => n.clientId),
      });
      setDraggingId(null);
      await reorderNotesLocal(reordered, activeId);
      setOptimisticOrder(null);
    } else if (!inPinnedActive && !inPinnedOver) {
      const oldIdx = otherNotes.findIndex((n) => n.clientId === activeId);
      const newIdx = otherNotes.findIndex((n) => n.clientId === overId);
      if (oldIdx === -1 || newIdx === -1) {
        setDraggingId(null);
        return;
      }
      const reordered = arrayMove(otherNotes, oldIdx, newIdx).map(
        (n) => n.clientId
      );
      setOptimisticOrder({
        pinned: pinnedNotes.map((n) => n.clientId),
        other: reordered,
      });
      setDraggingId(null);
      await reorderNotesLocal(reordered, activeId);
      setOptimisticOrder(null);
    } else {
      // Dragged across Pinned <-> Others: toggle pin status & place at target index
      const nextPinned = pinnedNotes
        .map((n) => n.clientId)
        .filter((id) => id !== activeId);
      const nextOther = otherNotes
        .map((n) => n.clientId)
        .filter((id) => id !== activeId);

      const targetIds = inPinnedOver ? nextPinned : nextOther;
      const overIdx = targetIds.indexOf(overId);
      targetIds.splice(overIdx >= 0 ? overIdx : targetIds.length, 0, activeId);

      setOptimisticOrder({ pinned: nextPinned, other: nextOther });
      setDraggingId(null);
      await reorderNotesLocal(targetIds, activeId, {
        isPinned: inPinnedOver,
      });
      setOptimisticOrder(null);
    }
  };

  const sortingStrategy =
    viewMode === "list" ? verticalListSortingStrategy : rectSortingStrategy;

  const renderNotesGrid = (notesList) => {
    const ids = notesList.map((n) => n.clientId);

    if (viewMode === "list") {
      return (
        <SortableContext items={ids} strategy={sortingStrategy}>
          <div className="max-w-xl mx-auto flex flex-col gap-3">
            {notesList.map((note) => (
              <SortableNoteCard
                key={note.clientId}
                note={note}
                images={imagesByNote.get(note.clientId) || []}
                allLabels={allLabels}
                onOpen={setActiveNoteClientId}
                disabled={dragDisabled}
                isAnyDragging={isAnyDragging}
              />
            ))}
          </div>
        </SortableContext>
      );
    }

    return (
      <SortableContext items={ids} strategy={sortingStrategy}>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 items-start">
          {notesList.map((note) => (
            <SortableNoteCard
              key={note.clientId}
              note={note}
              images={imagesByNote.get(note.clientId) || []}
              allLabels={allLabels}
              onOpen={setActiveNoteClientId}
              disabled={dragDisabled}
              isAnyDragging={isAnyDragging}
            />
          ))}
        </div>
      </SortableContext>
    );
  };

  const renderEmptyState = () => {
    if (searchQuery.trim()) {
      return (
        <div className="flex flex-col items-center justify-center py-24 text-center text-neutral-500 dark:text-neutral-400">
          <SearchX className="w-16 h-16 mb-4 opacity-40" />
          <p className="text-base font-medium">
            Tidak ada catatan yang cocok dengan &quot;{searchQuery}&quot;
          </p>
        </div>
      );
    }

    const emptyConfig = {
      notes: {
        Icon: Lightbulb,
        text: "Catatan yang Anda tambahkan akan muncul di sini",
      },
      archive: {
        Icon: Archive,
        text: "Catatan yang Anda arsipkan akan muncul di sini",
      },
      trash: {
        Icon: Trash2,
        text: "Tidak ada catatan di Sampah",
      },
      label: {
        Icon: Tag,
        text: `Belum ada catatan dengan label "${activeLabel?.name || ""}"`,
      },
    }[activeView] || { Icon: Lightbulb, text: "Belum ada catatan" };

    const EmptyIcon = emptyConfig.Icon;

    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-24 text-center text-neutral-500 dark:text-neutral-400"
      >
        <EmptyIcon className="w-16 h-16 mb-4 opacity-35" />
        <p className="text-base font-medium">{emptyConfig.text}</p>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#202124] text-neutral-900 dark:text-neutral-100 flex flex-col">
      <Topbar activeLabelName={activeLabel?.name} />

      {sessionExpired && (
        <div className="bg-amber-100 dark:bg-amber-900/50 border-b border-amber-300 dark:border-amber-700 px-4 py-2.5 flex items-center justify-between gap-3 text-sm text-amber-950 dark:text-amber-100">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Sesi login Anda kedaluwarsa. Catatan offline Anda tetap aman di perangkat ini.
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="px-3 py-1 rounded-lg bg-amber-400 text-neutral-950 font-semibold text-xs shrink-0 hover:bg-amber-500"
          >
            Login Ulang
          </button>
        </div>
      )}

      <div className="flex flex-1 min-w-0">
        <Sidebar labels={allLabels} />

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-6 pb-24">
          {/* Composer on Notes & Label views */}
          {(activeView === "notes" || activeView === "label") && (
            <NoteComposer
              allLabels={allLabels}
              defaultLabelId={activeView === "label" ? activeLabelId : null}
            />
          )}

          {/* Trash Header Banner */}
          {activeView === "trash" && (
            <div className="max-w-xl mx-auto mb-6 flex items-center justify-center gap-4 text-sm text-neutral-600 dark:text-neutral-300 italic">
              <span>Catatan di Sampah dapat dipulihkan atau dihapus permanen.</span>
              {filteredNotes.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    await emptyTrashLocal();
                    showSnackbar("Sampah dikosongkan");
                  }}
                  className="not-italic font-semibold text-blue-600 dark:text-amber-400 hover:underline shrink-0"
                >
                  Kosongkan Sampah
                </button>
              )}
            </div>
          )}

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setDraggingId(null)}
          >
            <LayoutGroup>
              {filteredNotes.length === 0 ? (
                renderEmptyState()
              ) : (
                <div className="max-w-7xl mx-auto">
                  {pinnedNotes.length > 0 && (
                    <motion.section
                      layout="position"
                      transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
                      className="mb-8"
                    >
                      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3 px-1">
                        Disematkan
                      </h2>
                      {renderNotesGrid(pinnedNotes)}
                    </motion.section>
                  )}

                  {otherNotes.length > 0 && (
                    <motion.section
                      layout="position"
                      transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
                    >
                      {pinnedNotes.length > 0 && (
                        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3 px-1">
                          Lainnya
                        </h2>
                      )}
                      {renderNotesGrid(otherNotes)}
                    </motion.section>
                  )}
                </div>
              )}

              {/* Note Editor Modal */}
              <AnimatePresence>
                {activeNote && (
                  <NoteEditorModal
                    note={activeNote}
                    images={imagesByNote.get(activeNote.clientId) || []}
                    allLabels={allLabels}
                    onClose={() => setActiveNoteClientId(null)}
                  />
                )}
              </AnimatePresence>
            </LayoutGroup>

            <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" }}>
              {draggingNote ? (
                <KeepNoteCard
                  note={draggingNote}
                  images={imagesByNote.get(draggingNote.clientId) || []}
                  allLabels={allLabels}
                  isOverlay
                />
              ) : null}
            </DragOverlay>
          </DndContext>
        </main>
      </div>

      {/* Label Manager Modal */}
      <AnimatePresence>
        {labelModalOpen && (
          <LabelManagerModal
            labels={allLabels}
            onClose={() => setLabelModalOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <ImageLightbox lightbox={lightbox} onClose={closeLightbox} />
        )}
      </AnimatePresence>

      {/* Snackbar + Undo */}
      <Snackbar />
    </div>
  );
}
