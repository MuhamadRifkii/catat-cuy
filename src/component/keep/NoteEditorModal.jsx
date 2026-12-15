import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Pin,
  Palette,
  Image as ImageIcon,
  CheckSquare,
  Tag,
  Archive,
  ArchiveRestore,
  Trash2,
  RotateCcw,
  X,
} from "lucide-react";
import { getNoteColorStyle } from "../../constants/colors";
import { useAppStore } from "../../store/useAppStore";
import {
  updateNoteLocal,
  togglePinLocal,
  toggleArchiveLocal,
  trashNoteLocal,
  restoreNoteLocal,
  deleteNotePermanentlyLocal,
  addImagesToNoteLocal,
  removeImageFromNoteLocal,
  toggleNoteLabelLocal,
} from "../../services/notesRepository";
import { formatEditedTime, generateId } from "../../utils/helper";
import NoteImageGrid from "./NoteImageGrid";
import ColorPalettePopover from "./ColorPalettePopover";
import LabelPickerPopover from "./LabelPickerPopover";
import ChecklistEditor from "./ChecklistEditor";

export default function NoteEditorModal({
  note,
  images = [],
  allLabels = [],
  onClose,
}) {
  const theme = useAppStore((s) => s.theme);
  const showSnackbar = useAppStore((s) => s.showSnackbar);
  const openLightbox = useAppStore((s) => s.openLightbox);
  const isDark = theme === "dark";

  const [title, setTitle] = useState(note.title || "");
  const [content, setContent] = useState(note.content || "");
  const [noteType, setNoteType] = useState(note.noteType || "text");
  const [checklistItems, setChecklistItems] = useState(
    note.checklistItems || []
  );
  const [openPopover, setOpenPopover] = useState(null);

  const fileInputRef = useRef(null);
  const saveTimeoutRef = useRef(null);

  // Sync external updates (e.g. from another tab/sync) when switching notes
  useEffect(() => {
    setTitle(note.title || "");
    setContent(note.content || "");
    setNoteType(note.noteType || "text");
    setChecklistItems(note.checklistItems || []);
  }, [note.clientId]);

  const flushSave = (patch = {}) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    const nextTitle = patch.title !== undefined ? patch.title : title;
    const nextContent = patch.content !== undefined ? patch.content : content;
    const nextType = patch.noteType !== undefined ? patch.noteType : noteType;
    const nextChecklist =
      patch.checklistItems !== undefined
        ? patch.checklistItems
        : checklistItems;

    if (
      nextTitle !== note.title ||
      nextContent !== note.content ||
      nextType !== note.noteType ||
      JSON.stringify(nextChecklist) !== JSON.stringify(note.checklistItems)
    ) {
      updateNoteLocal(note.clientId, {
        title: nextTitle,
        content: nextContent,
        noteType: nextType,
        checklistItems: nextChecklist,
      });
    }
  };

  const scheduleAutoSave = (patch) => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      flushSave(patch);
    }, 350);
  };

  const handleClose = () => {
    flushSave();
    onClose();
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  });

  const handleAddImages = async (filesList) => {
    const valid = Array.from(filesList || []).filter((f) =>
      f.type.startsWith("image/")
    );
    if (!valid.length) return;
    await addImagesToNoteLocal(note.clientId, valid);
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files = [];
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length > 0) {
      handleAddImages(files);
    }
  };

  const toggleChecklistMode = () => {
    if (noteType === "text") {
      const lines = content
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const nextItems =
        lines.length > 0
          ? lines.map((text) => ({ id: generateId(), text, checked: false }))
          : [{ id: generateId(), text: "", checked: false }];
      setChecklistItems(nextItems);
      setContent("");
      setNoteType("checklist");
      flushSave({ noteType: "checklist", checklistItems: nextItems, content: "" });
    } else {
      const nextContent = checklistItems.map((i) => i.text).join("\n");
      setContent(nextContent);
      setChecklistItems([]);
      setNoteType("text");
      flushSave({ noteType: "text", content: nextContent, checklistItems: [] });
    }
  };

  const colorStyle = getNoteColorStyle(note.color, isDark);
  const noteLabels = allLabels.filter((l) =>
    (note.labelClientIds || []).includes(l.clientId)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      onClick={handleClose}
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
      />

      {/* Modal Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
        style={colorStyle}
        onClick={(e) => e.stopPropagation()}
        onPaste={handlePaste}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!note.isTrashed) handleAddImages(e.dataTransfer.files);
        }}
        className="relative z-10 w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border shadow-keep-modal overflow-visible"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            handleAddImages(e.target.files);
            e.target.value = "";
          }}
        />

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 rounded-t-2xl">
          {images.length > 0 && (
            <NoteImageGrid
              images={images}
              editable={!note.isTrashed}
              onDeleteImage={(img) =>
                removeImageFromNoteLocal(note.clientId, img.clientId)
              }
              onOpenLightbox={openLightbox}
            />
          )}

          <div className="p-4 sm:p-5">
            <div className="flex items-start gap-2">
              <input
                type="text"
                readOnly={note.isTrashed}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  scheduleAutoSave({ title: e.target.value });
                }}
                placeholder="Judul"
                className="flex-1 bg-transparent text-lg sm:text-xl font-semibold text-neutral-900 dark:text-neutral-100 placeholder-neutral-500 dark:placeholder-neutral-400 outline-none"
              />

              {!note.isTrashed && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  onClick={() => togglePinLocal(note.clientId)}
                  title={note.isPinned ? "Lepas sematan" : "Sematkan catatan"}
                  className={`keep-icon-btn shrink-0 ${
                    note.isPinned ? "text-amber-600 dark:text-amber-400" : ""
                  }`}
                >
                  <Pin
                    className={`w-5 h-5 transition-colors ${
                      note.isPinned ? "fill-current" : ""
                    }`}
                  />
                </motion.button>
              )}
            </div>

            <div className="mt-3">
              {noteType === "checklist" ? (
                <ChecklistEditor
                  items={checklistItems}
                  readOnly={note.isTrashed}
                  onChange={(nextItems) => {
                    setChecklistItems(nextItems);
                    scheduleAutoSave({ checklistItems: nextItems });
                  }}
                />
              ) : (
                <textarea
                  readOnly={note.isTrashed}
                  rows={6}
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    scheduleAutoSave({ content: e.target.value });
                  }}
                  placeholder="Catatan..."
                  className="w-full min-h-[160px] bg-transparent text-sm sm:text-[15px] text-neutral-800 dark:text-neutral-200 placeholder-neutral-500 dark:placeholder-neutral-400 outline-none resize-y leading-relaxed"
                />
              )}
            </div>

            {/* Label chips */}
            {noteLabels.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-4">
                {noteLabels.map((lbl) => (
                  <span
                    key={lbl.clientId}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-black/[0.08] dark:bg-white/[0.12] text-neutral-800 dark:text-neutral-200"
                  >
                    {lbl.name}
                    {!note.isTrashed && (
                      <button
                        type="button"
                        onClick={() =>
                          toggleNoteLabelLocal(note.clientId, lbl.clientId)
                        }
                        className="hover:text-red-500"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-4 text-right text-xs text-neutral-500 dark:text-neutral-400">
              {formatEditedTime(note.updatedAt)}
            </div>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="px-3 sm:px-4 py-2.5 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
          {note.isTrashed ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await deleteNotePermanentlyLocal(note.clientId);
                  showSnackbar("Catatan dihapus permanen");
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="w-4 h-4" />
                Hapus permanen
              </button>
              <button
                type="button"
                onClick={async () => {
                  await restoreNoteLocal(note.clientId);
                  showSnackbar("Catatan dipulihkan");
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
              >
                <RotateCcw className="w-4 h-4" />
                Pulihkan
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-0.5 relative">
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenPopover((p) => (p === "color" ? null : "color"))
                  }
                  title="Opsi warna"
                  className="keep-icon-btn"
                >
                  <Palette className="w-4 h-4" />
                </button>
                <AnimatePresence>
                  {openPopover === "color" && (
                    <ColorPalettePopover
                      selectedColor={note.color}
                      onSelect={(c) => {
                        updateNoteLocal(note.clientId, { color: c });
                        setOpenPopover(null);
                      }}
                    />
                  )}
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Tambah gambar"
                className="keep-icon-btn"
              >
                <ImageIcon className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={toggleChecklistMode}
                title={
                  noteType === "checklist"
                    ? "Ubah ke teks biasa"
                    : "Ubah ke daftar centang"
                }
                className={`keep-icon-btn ${
                  noteType === "checklist" ? "bg-black/10 dark:bg-white/15" : ""
                }`}
              >
                <CheckSquare className="w-4 h-4" />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenPopover((p) => (p === "label" ? null : "label"))
                  }
                  title="Label"
                  className="keep-icon-btn"
                >
                  <Tag className="w-4 h-4" />
                </button>
                <AnimatePresence>
                  {openPopover === "label" && (
                    <LabelPickerPopover
                      allLabels={allLabels}
                      selectedLabelIds={note.labelClientIds || []}
                      onToggleLabel={(lblId) =>
                        toggleNoteLabelLocal(note.clientId, lblId)
                      }
                    />
                  )}
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={async () => {
                  const wasArchived = note.isArchived;
                  await toggleArchiveLocal(note.clientId);
                  showSnackbar(
                    wasArchived
                      ? "Catatan dibatalkan dari arsip"
                      : "Catatan diarsipkan",
                    { onUndo: () => toggleArchiveLocal(note.clientId) }
                  );
                  handleClose();
                }}
                title={note.isArchived ? "Batal arsipkan" : "Arsipkan"}
                className="keep-icon-btn"
              >
                {note.isArchived ? (
                  <ArchiveRestore className="w-4 h-4" />
                ) : (
                  <Archive className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={async () => {
                  await trashNoteLocal(note.clientId);
                  showSnackbar("Catatan dipindahkan ke Sampah", {
                    onUndo: () => restoreNoteLocal(note.clientId),
                  });
                  onClose();
                }}
                title="Hapus"
                className="keep-icon-btn hover:text-red-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-1.5 rounded-lg text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-black/[0.08] dark:hover:bg-white/[0.1] transition-colors"
          >
            Tutup
          </button>
        </div>
      </motion.div>
    </div>
  );
}
