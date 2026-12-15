import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Check } from "lucide-react";
import { createLabelLocal } from "../../services/notesRepository";

export default function LabelPickerPopover({
  allLabels = [],
  selectedLabelIds = [],
  onToggleLabel,
  positionClass = "bottom-11 left-0",
}) {
  const [query, setQuery] = useState("");

  const filtered = allLabels.filter((l) =>
    l.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  const exactMatch = allLabels.some(
    (l) => l.name.toLowerCase() === query.trim().toLowerCase()
  );

  const handleCreate = async () => {
    if (!query.trim()) return;
    const created = await createLabelLocal(query.trim());
    if (created) {
      onToggleLabel(created.clientId);
      setQuery("");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94, y: 6 }}
      transition={{ duration: 0.14 }}
      onClick={(e) => e.stopPropagation()}
      className={`absolute ${positionClass} z-50 w-56 rounded-2xl bg-white dark:bg-[#2d2e31] border border-neutral-200 dark:border-neutral-700 shadow-keep-modal p-2.5`}
    >
      <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2 px-1">
        Beri label catatan
      </p>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (!exactMatch && query.trim()) handleCreate();
          }
        }}
        placeholder="Cari atau buat label..."
        className="w-full text-xs px-2.5 py-1.5 rounded-lg bg-neutral-100 dark:bg-black/25 text-neutral-900 dark:text-neutral-100 outline-none mb-2"
      />

      <div className="max-h-40 overflow-y-auto flex flex-col gap-0.5">
        {filtered.map((label) => {
          const checked = selectedLabelIds.includes(label.clientId);
          return (
            <button
              key={label.clientId}
              type="button"
              onClick={() => onToggleLabel(label.clientId)}
              className="flex items-center gap-2 px-1.5 py-1.5 rounded-lg text-xs text-neutral-800 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/10 text-left"
            >
              <span
                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                  checked
                    ? "bg-amber-400 border-amber-400 text-neutral-900"
                    : "border-neutral-400 dark:border-neutral-500"
                }`}
              >
                {checked && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span className="truncate">{label.name}</span>
            </button>
          );
        })}

        {query.trim() && !exactMatch && (
          <button
            type="button"
            onClick={handleCreate}
            className="flex items-center gap-2 px-1.5 py-1.5 rounded-lg text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10 text-left mt-1"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Buat &quot;{query.trim()}&quot;</span>
          </button>
        )}
      </div>
    </motion.div>
  );
}
