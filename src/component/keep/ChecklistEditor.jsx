import { useRef } from "react";
import { Plus, X, Check } from "lucide-react";
import { generateId } from "../../utils/helper";

export default function ChecklistEditor({ items = [], onChange, readOnly = false }) {
  const inputRefs = useRef({});

  const unchecked = items.filter((item) => !item.checked);
  const checked = items.filter((item) => item.checked);

  const updateItem = (id, patch) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeItem = (id) => {
    onChange(items.filter((item) => item.id !== id));
  };

  const addItem = (text = "") => {
    const newId = generateId();
    onChange([...items, { id: newId, text, checked: false }]);
    setTimeout(() => {
      inputRefs.current[newId]?.focus();
    }, 20);
  };

  const renderRow = (item) => (
    <div
      key={item.id}
      className="flex items-start gap-2.5 group/item py-1"
    >
      <button
        type="button"
        disabled={readOnly}
        onClick={() => updateItem(item.id, { checked: !item.checked })}
        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
          item.checked
            ? "bg-neutral-600 dark:bg-neutral-400 border-neutral-600 dark:border-neutral-400 text-white dark:text-neutral-900"
            : "border-neutral-500 dark:border-neutral-400 hover:border-neutral-800 dark:hover:border-neutral-200"
        }`}
      >
        {item.checked && <Check className="w-3 h-3 stroke-[3]" />}
      </button>

      <input
        ref={(el) => {
          if (el) inputRefs.current[item.id] = el;
        }}
        type="text"
        readOnly={readOnly}
        value={item.text}
        onChange={(e) => updateItem(item.id, { text: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            addItem("");
          } else if (e.key === "Backspace" && !item.text && items.length > 1) {
            e.preventDefault();
            removeItem(item.id);
          }
        }}
        placeholder="Item daftar..."
        className={`flex-1 bg-transparent text-sm outline-none ${
          item.checked
            ? "line-through text-neutral-500 dark:text-neutral-400"
            : "text-neutral-900 dark:text-neutral-100"
        }`}
      />

      {!readOnly && (
        <button
          type="button"
          onClick={() => removeItem(item.id)}
          className="opacity-0 group-hover/item:opacity-100 focus:opacity-100 p-0.5 rounded-full text-neutral-500 hover:bg-black/10 dark:hover:bg-white/10 transition-opacity"
          aria-label="Hapus item"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-0.5">
      {unchecked.map(renderRow)}

      {!readOnly && (
        <button
          type="button"
          onClick={() => addItem("")}
          className="flex items-center gap-2.5 py-1.5 text-sm text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors text-left"
        >
          <Plus className="w-4 h-4" />
          <span>Item daftar</span>
        </button>
      )}

      {checked.length > 0 && (
        <div className="mt-2 pt-2 border-t border-black/10 dark:border-white/10">
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">
            {checked.length} item selesai
          </p>
          {checked.map(renderRow)}
        </div>
      )}
    </div>
  );
}
