import { Link } from "react-router-dom";
import { StickyNote, Sun, Moon } from "lucide-react";
import { useAppStore } from "../store/useAppStore";

export default function Navbar() {
  const { theme, toggleTheme } = useAppStore();

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#202124]/95 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-700/80 px-4 sm:px-6 flex items-center justify-between">
      <Link to="/" className="flex items-center gap-2.5">
        <span className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
          Catat Cuy
        </span>
      </Link>

      <button
        type="button"
        onClick={toggleTheme}
        title={theme === "dark" ? "Mode Terang" : "Mode Gelap"}
        className="keep-icon-btn"
      >
        {theme === "dark" ? (
          <Sun className="w-5 h-5 text-amber-400" />
        ) : (
          <Moon className="w-5 h-5" />
        )}
      </button>
    </header>
  );
}
