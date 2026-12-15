import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Pin,
  Palette,
  Image as ImageIcon,
  Archive,
  ArchiveRestore,
  Trash2,
  RotateCcw,
  Tag,
  Check,
  CloudUpload,
} from "lucide-react";
import { getNoteColorStyle } from "../../constants/colors";
import { useAppStore } from "../../store/useAppStore";
import {
  togglePinLocal,
  toggleArchiveLocal,
  trashNoteLocal,
  restoreNoteLocal,
  deleteNotePermanentlyLocal,
  updateNoteLocal,
  addImagesToNoteLocal,
  toggleNoteLabelLocal,
} from "../../services/notesRepository";
import NoteImageGrid from "./NoteImageGrid";
import ColorPalettePopover from "./ColorPalettePopover";
import LabelPickerPopover from "./LabelPickerPopover";

export default function KeepNoteCard({
  note,
  images = [],
  allLabels = [],
  onOpen,
  isOverlay = false,
  disableLayoutAnimation = false,
}) {
  const theme = useAppStore((s) => s.theme);
  const showSnackbar = useAppStore((s) => s.showSnackbar);
  const openLightbox = useAppStore((s) => s.openLightbox);
  const isDark = theme === "dark";

  const [openPopover, setOpenPopover] = useState(null);
  const fileInputRef = useRef(null);

  const colorStyle = getNoteColorStyle(note.color, isDark);
  const noteLabels = allLabels.filter((l) =>
    (note.labelClientIds || []).includes(l.clientId)
  );

  const uncheckedItems = (note.checklistItems || []).filter((i) => !i.checked);
  const checkedItems = (note.checklistItems || []).filter((i) => i.checked);

  const handleToggleChecklistItem = async (e, itemId) => {
    e.stopPropagation();
    const next = (note.checklistItems || []).map((item) =>
      item.id === itemId ? { ...item, checked: !item.checked } : item
    );
    await updateNoteLocal(note.clientId, { checklistItems: next });
  };

  const handleArchive = async (e) => {
    e.stopPropagation();
    const wasArchived = note.isArchived;
    await toggleArchiveLocal(note.clientId);
    showSnackbar(
      wasArchived ? "Catatan dibatalkan dari arsip" : "Catatan diarsipkan",
      {
        onUndo: () => toggleArchiveLocal(note.clientId),
      }
    );
  };

  const handleTrash = async (e) => {
    e.stopPropagation();
    await trashNoteLocal(note.clientId);
    showSnackbar("Catatan dipindahkan ke Sampah", {
      onUndo: () => restoreNoteLocal(note.clientId),
    });
  };

  const handleRestore = async (e) => {
    e.stopPropagation();
    await restoreNoteLocal(note.clientId);
    showSnackbar("Catatan dipulihkan");
  };

  const handlePermanentDelete = async (e) => {
    e.stopPropagation();
    await deleteNotePermanentlyLocal(note.clientId);
    showSnackbar("Catatan dihapus permanen");
  };

  const handleQuickImageAdd = async (filesList) => {
    const valid = Array.from(filesList || []).filter((f) =>
      f.type.startsWith("image/")
    );
    if (!valid.length) return;
    await addImagesToNoteLocal(note.clientId, valid);
  };

  return (
    <motion.article
      layout={isOverlay || disableLayoutAnimation ? false : "position"}
      layoutId={
        isOverlay || disableLayoutAnimation
          ? undefined
          : `note-card-${note.clientId}`
      }
      initial={isOverlay ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        layout: { duration: 0.24, ease: [0.2, 0, 0, 1] },
        opacity: { duration: 0.16 },
      }}
      onClick={() => !isOverlay && onOpen && onOpen(note.clientId)}
      onMouseLeave={() => setOpenPopover(null)}
      style={colorStyle}
      className={`group relative rounded-2xl border transition-shadow duration-200 overflow-visible ${
        isOverlay
          ? "shadow-keep-modal cursor-grabbing ring-2 ring-amber-400/70"
          : "hover:shadow-keep-hover cursor-pointer"
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          handleQuickImageAdd(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Top Image Collage */}
      {images.length > 0 && (
        <div className="rounded-t-[15px] overflow-hidden">
          <NoteImageGrid
            images={images}
            compact
            onOpenLightbox={openLightbox}
          />
        </div>
      )}

      {/* Pin Button */}
      {!note.isTrashed && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.82 }}
          onClick={(e) => {
            e.stopPropagation();
            togglePinLocal(note.clientId);
          }}
          title={note.isPinned ? "Lepas sematan" : "Sematkan catatan"}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-all z-10 ${
            note.isPinned
              ? "opacity-100 bg-black/10 dark:bg-white/15 text-neutral-900 dark:text-amber-300"
              : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 bg-white/75 dark:bg-black/40 text-neutral-600 dark:text-neutral-200 hover:bg-black/15"
          }`}
        >
          <Pin
            className={`w-4 h-4 transition-colors ${
              note.isPinned ? "fill-current" : ""
            }`}
          />
        </motion.button>
      )}

      {/* Body */}
      <div className="px-4 pt-3.5 pb-2">
        {note.title && (
          <h3 className="text-[15px] font-semibold text-neutral-900 dark:text-neutral-100 pr-7 leading-snug break-words">
            {note.title}
          </h3>
        )}

        {note.noteType === "checklist" && (note.checklistItems || []).length > 0 ? (
          <div className="mt-2 flex flex-col gap-1">
            {uncheckedItems.slice(0, 6).map((item) => (
              <div
                key={item.id}
                onClick={(e) => handleToggleChecklistItem(e, item.id)}
                className="flex items-start gap-2 text-sm text-neutral-800 dark:text-neutral-200"
              >
                <span className="mt-0.5 w-4 h-4 rounded border border-neutral-500 dark:border-neutral-400 shrink-0 flex items-center justify-center hover:border-neutral-900 dark:hover:border-white" />
                <span className="line-clamp-2 break-words">{item.text}</span>
              </div>
            ))}
            {uncheckedItems.length > 6 && (
              <span className="text-xs text-neutral-500 dark:text-neutral-400 pl-6">
                +{uncheckedItems.length - 6} item lainnya
              </span>
            )}
            {checkedItems.length > 0 && (
              <div className="pt-1.5 mt-1 border-t border-black/10 dark:border-white/10 text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>{checkedItems.length} item selesai</span>
              </div>
            )}
          </div>
        ) : note.content ? (
          <p className="mt-1.5 text-sm text-neutral-700 dark:text-neutral-200 whitespace-pre-wrap break-words line-clamp-[10] leading-relaxed">
            {note.content}
          </p>
        ) : null}

        {/* Labels */}
        {noteLabels.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-3">
            {noteLabels.map((lbl) => (
              <span
                key={lbl.clientId}
                className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-black/[0.08] dark:bg-white/[0.12] text-neutral-800 dark:text-neutral-200 max-w-[140px] truncate"
              >
                {lbl.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Pending Sync Indicator (bottom-right, zero layout shift) */}
      {note.syncStatus === "pending" && (
        <span
          title="Belum tersinkron ke server"
          className="absolute bottom-3 right-3 inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300"
        >
          <CloudUpload className="w-3.5 h-3.5" />
        </span>
      )}

      {/* Action Bar */}
      <div
        className={`px-2 pb-2 pt-1 flex items-center justify-between transition-opacity duration-150 ${
          openPopover
            ? "opacity-100"
            : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
        }`}
      >
        {note.isTrashed ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePermanentDelete}
              title="Hapus permanen"
              className="keep-icon-btn w-8 h-8 hover:text-red-600"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRestore}
              title="Pulihkan catatan"
              className="keep-icon-btn w-8 h-8 hover:text-emerald-600"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-0.5 relative">
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenPopover((p) => (p === "color" ? null : "color"));
                }}
                title="Warna latar"
                className="keep-icon-btn w-8 h-8"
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
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              title="Tambah gambar"
              className="keep-icon-btn w-8 h-8"
            >
              <ImageIcon className="w-4 h-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenPopover((p) => (p === "label" ? null : "label"));
                }}
                title="Label"
                className="keep-icon-btn w-8 h-8"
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
              onClick={handleArchive}
              title={note.isArchived ? "Batal arsipkan" : "Arsipkan"}
              className="keep-icon-btn w-8 h-8"
            >
              {note.isArchived ? (
                <ArchiveRestore className="w-4 h-4" />
              ) : (
                <Archive className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleTrash}
              title="Hapus"
              className="keep-icon-btn w-8 h-8 hover:text-red-500"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </motion.article>
  );
}
