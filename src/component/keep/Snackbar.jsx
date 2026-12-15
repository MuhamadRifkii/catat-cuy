import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";

export default function Snackbar() {
  const snackbar = useAppStore((s) => s.snackbar);
  const hideSnackbar = useAppStore((s) => s.hideSnackbar);

  useEffect(() => {
    if (!snackbar) return;
    const timer = setTimeout(() => {
      hideSnackbar();
    }, 4500);
    return () => clearTimeout(timer);
  }, [snackbar, hideSnackbar]);

  return (
    <div className="fixed bottom-5 left-5 z-[70] pointer-events-none">
      <AnimatePresence>
        {snackbar && (
          <motion.div
            key={snackbar.id}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto flex items-center gap-4 px-4 py-3 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 shadow-keep-modal text-sm max-w-md"
          >
            <span className="leading-snug">{snackbar.message}</span>

            {snackbar.onUndo && (
              <button
                type="button"
                onClick={async () => {
                  await snackbar.onUndo();
                  hideSnackbar();
                }}
                className="font-semibold text-amber-400 dark:text-amber-600 hover:underline shrink-0"
              >
                {snackbar.undoLabel || "Urungkan"}
              </button>
            )}

            <button
              type="button"
              onClick={hideSnackbar}
              className="p-1 rounded-full hover:bg-white/10 dark:hover:bg-black/10 shrink-0"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
