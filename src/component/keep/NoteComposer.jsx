import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckSquare,
  Image as ImageIcon,
  Palette,
  Pin,
  Archive,
  Tag,
  X,
} from "lucide-react";
import { getNoteColorStyle } from "../../constants/colors";
import { useAppStore } from "../../store/useAppStore";
import { createNoteLocal } from "../../services/notesRepository";
import { generateId } from "../../utils/helper";
import ColorPalettePopover from "./ColorPalettePopover";
import LabelPickerPopover from "./LabelPickerPopover";
import ChecklistEditor from "./ChecklistEditor";

const SMOOTH_EASE = [0.2, 0, 0, 1];

export default function NoteComposer({ allLabels = [], defaultLabelId = null }) {
  const theme = useAppStore((s) => s.theme);
  const showSnackbar = useAppStore((s) => s.showSnackbar);
  const isDark = theme === "dark";

  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [noteType, setNoteType] = useState("text");
  const [checklistItems, setChecklistItems] = useState([]);
  const [color, setColor] = useState("default");
  const [isPinned, setIsPinned] = useState(false);
  const [isArchived, setIsArchived] = useState(false);
  const [labelClientIds, setLabelClientIds] = useState(
    defaultLabelId ? [defaultLabelId] : []
  );
  const [pendingFiles, setPendingFiles] = useState([]);
  const [openPopover, setOpenPopover] = useState(null);

  const containerRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (defaultLabelId) {
      setLabelClientIds((prev) =>
        prev.includes(defaultLabelId) ? prev : [...prev, defaultLabelId]
      );
    }
  }, [defaultLabelId]);

  const resetComposer = () => {
    pendingFiles.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setTitle("");
    setContent("");
    setNoteType("text");
    setChecklistItems([]);
    setColor("default");
    setIsPinned(false);
    setIsArchived(false);
    setLabelClientIds(defaultLabelId ? [defaultLabelId] : []);
    setPendingFiles([]);
    setOpenPopover(null);
    setExpanded(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const hasContent =
    title.trim() ||
    content.trim() ||
    checklistItems.some((i) => i.text.trim()) ||
    pendingFiles.length > 0;

  const saveAndClose = async () => {
    if (hasContent) {
      const cleanedChecklist = checklistItems.filter((i) => i.text.trim());
      await createNoteLocal({
        title: title.trim(),
        content: content.trim(),
        noteType,
        checklistItems: cleanedChecklist,
        color,
        isPinned: isArchived ? false : isPinned,
        isArchived,
        labelClientIds,
        pendingFiles: pendingFiles.map((p) => p.file),
      });
      if (isArchived) {
        showSnackbar("Catatan disimpan ke Arsip");
      }
    }
    resetComposer();
  };

  useEffect(() => {
    if (!expanded) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        saveAndClose();
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") {
        saveAndClose();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  });

  const handleFilesSelected = (filesList) => {
    const valid = Array.from(filesList || []).filter((f) =>
      f.type.startsWith("image/")
    );
    if (!valid.length) return;

    const mapped = valid.map((file) => ({
      id: generateId(),
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setPendingFiles((prev) => [...prev, ...mapped]);
    setExpanded(true);
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles = [];
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) imageFiles.push(file);
      }
    }
    if (imageFiles.length > 0) {
      handleFilesSelected(imageFiles);
    }
  };

  const toggleChecklistMode = () => {
    if (noteType === "text") {
      const lines = content
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      setChecklistItems(
        lines.length > 0
          ? lines.map((text) => ({ id: generateId(), text, checked: false }))
          : [{ id: generateId(), text: "", checked: false }]
      );
      setContent("");
      setNoteType("checklist");
    } else {
      setContent(checklistItems.map((i) => i.text).join("\n"));
      setChecklistItems([]);
      setNoteType("text");
    }
  };

  const colorStyle = getNoteColorStyle(color, isDark);

  const selectedLabelObjects = allLabels.filter((l) =>
    labelClientIds.includes(l.clientId)
  );

  return (
    <div className="w-full max-w-xl mx-auto mb-8 px-1">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFilesSelected(e.target.files);
          e.target.value = "";
        }}
      />

      <div
        ref={containerRef}
        style={expanded ? colorStyle : undefined}
        onPaste={handlePaste}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFilesSelected(e.dataTransfer.files);
        }}
        className={`rounded-2xl border transition-[background-color,border-color,box-shadow] duration-200 ${
          expanded
            ? "shadow-keep-hover"
            : "bg-white dark:bg-[#202124] border-neutral-200 dark:border-neutral-700 shadow-keep"
        }`}
      >
        {/* Pending images preview */}
        <AnimatePresence initial={false}>
          {expanded && pendingFiles.length > 0 && (
            <motion.div
              key="composer-images"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: SMOOTH_EASE }}
              className="overflow-hidden rounded-t-2xl"
            >
              <div
                className={`grid gap-0.5 ${
                  pendingFiles.length === 1
                    ? "grid-cols-1"
                    : pendingFiles.length === 2
                    ? "grid-cols-2"
                    : "grid-cols-3"
                }`}
              >
                {pendingFiles.map((item) => (
                  <div key={item.id} className="relative h-40">
                    <img
                      src={item.previewUrl}
                      alt="Pratinjau"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(item.previewUrl);
                        setPendingFiles((prev) =>
                          prev.filter((p) => p.id !== item.id)
                        );
                      }}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expandable Title Row */}
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              key="composer-title"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18, ease: SMOOTH_EASE }}
              className="overflow-hidden"
            >
              <div className="px-4 pt-3.5 pb-1 flex items-center gap-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Judul"
                  className="flex-1 bg-transparent text-base font-semibold text-neutral-900 dark:text-neutral-100 placeholder-neutral-500 dark:placeholder-neutral-400 outline-none"
                />
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  onClick={() => setIsPinned((v) => !v)}
                  title={isPinned ? "Lepas sematan" : "Sematkan catatan"}
                  className={`keep-icon-btn ${
                    isPinned ? "text-amber-600 dark:text-amber-400" : ""
                  }`}
                >
                  <Pin
                    className={`w-4 h-4 transition-colors ${
                      isPinned ? "fill-current" : ""
                    }`}
                  />
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Input Row (always mounted as stable anchor — no squashing!) */}
        <div
          className={`px-4 flex items-start gap-2 transition-[padding] duration-200 ${
            expanded ? "py-2" : "py-2.5 items-center"
          }`}
        >
          {expanded && noteType === "checklist" ? (
            <div className="w-full">
              <ChecklistEditor
                items={checklistItems}
                onChange={setChecklistItems}
              />
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              rows={expanded ? 3 : 1}
              value={content}
              onFocus={() => {
                if (!expanded) setExpanded(true);
              }}
              onChange={(e) => {
                setContent(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = `${Math.min(
                  e.target.scrollHeight,
                  320
                )}px`;
              }}
              placeholder="Buat catatan..."
              className={`flex-1 bg-transparent text-sm outline-none resize-none leading-relaxed ${
                expanded
                  ? "text-neutral-800 dark:text-neutral-200 placeholder-neutral-500 dark:placeholder-neutral-400"
                  : "font-medium text-neutral-600 dark:text-neutral-300 placeholder-neutral-500 dark:placeholder-neutral-400 py-1 overflow-hidden"
              }`}
            />
          )}

          {!expanded && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setExpanded(true);
                  setNoteType("checklist");
                  setChecklistItems([
                    { id: generateId(), text: "", checked: false },
                  ]);
                }}
                title="Daftar centang baru"
                className="keep-icon-btn"
              >
                <CheckSquare className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Catatan baru dengan gambar"
                className="keep-icon-btn"
              >
                <ImageIcon className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Selected labels chips */}
        <AnimatePresence initial={false}>
          {expanded && selectedLabelObjects.length > 0 && (
            <motion.div
              key="composer-labels"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.16, ease: SMOOTH_EASE }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                {selectedLabelObjects.map((lbl) => (
                  <span
                    key={lbl.clientId}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-black/[0.08] dark:bg-white/[0.12] text-neutral-800 dark:text-neutral-200"
                  >
                    {lbl.name}
                    <button
                      type="button"
                      onClick={() =>
                        setLabelClientIds((prev) =>
                          prev.filter((id) => id !== lbl.clientId)
                        )
                      }
                      className="hover:text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expandable Bottom Toolbar */}
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              key="composer-toolbar"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18, ease: SMOOTH_EASE }}
              className="overflow-visible"
            >
              <div className="px-3 py-2 flex items-center justify-between gap-2 relative">
                <div className="flex items-center gap-0.5">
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
                          selectedColor={color}
                          onSelect={(c) => {
                            setColor(c);
                            setOpenPopover(null);
                          }}
                        />
                      )}
                    </AnimatePresence>
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Tambahkan gambar"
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
                      noteType === "checklist"
                        ? "bg-black/10 dark:bg-white/15"
                        : ""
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
                      title="Tambah label"
                      className="keep-icon-btn"
                    >
                      <Tag className="w-4 h-4" />
                    </button>
                    <AnimatePresence>
                      {openPopover === "label" && (
                        <LabelPickerPopover
                          allLabels={allLabels}
                          selectedLabelIds={labelClientIds}
                          onToggleLabel={(lblId) =>
                            setLabelClientIds((prev) =>
                              prev.includes(lblId)
                                ? prev.filter((id) => id !== lblId)
                                : [...prev, lblId]
                            )
                          }
                        />
                      )}
                    </AnimatePresence>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsArchived((v) => !v)}
                    title={isArchived ? "Batal arsipkan" : "Arsipkan"}
                    className={`keep-icon-btn ${
                      isArchived ? "text-amber-600 dark:text-amber-400" : ""
                    }`}
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={saveAndClose}
                  className="px-4 py-1.5 rounded-lg text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
