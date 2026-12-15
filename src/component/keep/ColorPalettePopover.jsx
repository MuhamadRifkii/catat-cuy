import { motion } from "framer-motion";
import { Check, DropletOff } from "lucide-react";
import { NOTE_COLORS } from "../../constants/colors";
import { useAppStore } from "../../store/useAppStore";

export default function ColorPalettePopover({
  selectedColor = "default",
  onSelect,
  positionClass = "bottom-11 left-0",
}) {
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === "dark";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: 6 }}
      transition={{ duration: 0.14 }}
      onClick={(e) => e.stopPropagation()}
      className={`absolute ${positionClass} z-50 p-2.5 rounded-2xl bg-white dark:bg-[#2d2e31] border border-neutral-200 dark:border-neutral-700 shadow-keep-modal grid grid-cols-6 gap-2 w-[236px]`}
    >
      {NOTE_COLORS.map((color) => {
        const isSelected = selectedColor === color.id;
        return (
          <button
            key={color.id}
            type="button"
            title={color.label}
            onClick={() => onSelect(color.id)}
            style={{
              backgroundColor: isDark ? color.dark : color.light,
              borderColor: isSelected
                ? "#a855f7"
                : isDark
                ? color.darkBorder
                : color.lightBorder,
            }}
            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-110 ${
              isSelected ? "ring-2 ring-purple-500/40 scale-105" : ""
            }`}
          >
            {isSelected ? (
              <Check className="w-3.5 h-3.5 text-purple-600 dark:text-purple-300" />
            ) : color.id === "default" ? (
              <DropletOff className="w-3.5 h-3.5 text-neutral-400" />
            ) : null}
          </button>
        );
      })}
    </motion.div>
  );
}
