import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Check, X, Tag } from "lucide-react";
import {
  createLabelLocal,
  renameLabelLocal,
  deleteLabelLocal,
} from "../../services/notesRepository";

export default function LabelManagerModal({ labels = [], onClose }) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingValue, setEditingValue] = useState("");

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await createLabelLocal(newName.trim());
    setNewName("");
  };

  const handleRename = async (clientId) => {
    if (editingValue.trim()) {
      await renameLabelLocal(clientId, editingValue.trim());
    }
    setEditingId(null);
    setEditingValue("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.94 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-sm rounded-2xl bg-white dark:bg-[#2d2e31] border border-neutral-200 dark:border-neutral-700 shadow-keep-modal overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-700 flex items-center justify-between">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Edit label
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="keep-icon-btn w-8 h-8"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 max-h-80 overflow-y-auto">
          <form onSubmit={handleCreate} className="flex items-center gap-2 mb-3">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Buat label baru..."
              className="flex-1 text-sm bg-transparent border-b border-neutral-300 dark:border-neutral-600 focus:border-amber-500 py-1.5 outline-none text-neutral-900 dark:text-neutral-100"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="keep-icon-btn w-8 h-8 disabled:opacity-40"
              title="Tambah label"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="flex flex-col gap-1">
            {labels.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 text-center py-4">
                Belum ada label. Buat label pertama Anda di atas.
              </p>
            ) : (
              labels.map((label) => {
                const isEditing = editingId === label.clientId;
                return (
                  <div
                    key={label.clientId}
                    className="flex items-center gap-2 py-1 group"
                  >
                    <button
                      type="button"
                      onClick={() => deleteLabelLocal(label.clientId)}
                      title="Hapus label"
                      className="keep-icon-btn w-8 h-8 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    {isEditing ? (
                      <input
                        type="text"
                        autoFocus
                        value={editingValue}
                        onChange={(e) => setEditingValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleRename(label.clientId);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        className="flex-1 text-sm bg-transparent border-b border-amber-500 py-1 outline-none text-neutral-900 dark:text-neutral-100"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(label.clientId);
                          setEditingValue(label.name);
                        }}
                        className="flex-1 flex items-center gap-2 text-left text-sm text-neutral-800 dark:text-neutral-200 py-1 truncate"
                      >
                        <Tag className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        <span className="truncate">{label.name}</span>
                      </button>
                    )}

                    {isEditing && (
                      <button
                        type="button"
                        onClick={() => handleRename(label.clientId)}
                        className="keep-icon-btn w-8 h-8 text-emerald-600"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="px-4 py-2.5 border-t border-neutral-200 dark:border-neutral-700 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/10"
          >
            Selesai
          </button>
        </div>
      </motion.div>
    </div>
  );
}
