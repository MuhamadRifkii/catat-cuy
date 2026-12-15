import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lightbulb,
  Tag,
  Pencil,
  Archive,
  Trash2,
} from "lucide-react";
import { useAppStore } from "../../store/useAppStore";

const SMOOTH_EASE = [0.2, 0, 0, 1];

export default function Sidebar({ labels = [] }) {
  const {
    activeView,
    activeLabelId,
    setActiveView,
    sidebarOpen,
    setSidebarOpen,
    setLabelModalOpen,
  } = useAppStore();

  const [isHovered, setIsHovered] = useState(false);

  const isDesktopExpanded = sidebarOpen || isHovered;
  const isHoverOverlay = !sidebarOpen && isHovered;

  const handleSelect = (view, labelId = null) => {
    setActiveView(view, labelId);
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const navItemClass = (isActive, expanded) =>
    `flex items-center h-12 transition-colors duration-150 cursor-pointer select-none overflow-hidden whitespace-nowrap ${
      expanded
        ? "gap-5 pl-6 pr-4 mr-2 rounded-r-full"
        : "w-12 ml-3 justify-center rounded-full"
    } ${
      isActive
        ? "bg-amber-200/80 dark:bg-[#41331c] text-neutral-900 dark:text-amber-100 font-medium"
        : "text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.06]"
    }`;

  const renderNavContent = (expanded) => (
    <nav className="py-2 flex flex-col gap-0.5">
      <button
        type="button"
        onClick={() => handleSelect("notes")}
        className={navItemClass(activeView === "notes", expanded)}
        title={!expanded ? "Catatan" : undefined}
      >
        <Lightbulb className="w-5 h-5 shrink-0" />
        {expanded && <span className="text-sm truncate">Catatan</span>}
      </button>

      {labels.map((label) => (
        <button
          key={label.clientId}
          type="button"
          onClick={() => handleSelect("label", label.clientId)}
          className={navItemClass(
            activeView === "label" && activeLabelId === label.clientId,
            expanded
          )}
          title={!expanded ? label.name : undefined}
        >
          <Tag className="w-5 h-5 shrink-0" />
          {expanded && <span className="text-sm truncate">{label.name}</span>}
        </button>
      ))}

      <button
        type="button"
        onClick={() => {
          setLabelModalOpen(true);
          if (window.innerWidth < 1024) setSidebarOpen(false);
        }}
        className={navItemClass(false, expanded)}
        title={!expanded ? "Edit label" : undefined}
      >
        <Pencil className="w-5 h-5 shrink-0" />
        {expanded && <span className="text-sm truncate">Edit label</span>}
      </button>

      <button
        type="button"
        onClick={() => handleSelect("archive")}
        className={navItemClass(activeView === "archive", expanded)}
        title={!expanded ? "Arsip" : undefined}
      >
        <Archive className="w-5 h-5 shrink-0" />
        {expanded && <span className="text-sm truncate">Arsip</span>}
      </button>

      <button
        type="button"
        onClick={() => handleSelect("trash")}
        className={navItemClass(activeView === "trash", expanded)}
        title={!expanded ? "Sampah" : undefined}
      >
        <Trash2 className="w-5 h-5 shrink-0" />
        {expanded && <span className="text-sm truncate">Sampah</span>}
      </button>
    </nav>
  );

  return (
    <>
      {/* Desktop spacer keeps main content stable during hover-expand */}
      <motion.div
        initial={false}
        animate={{ width: sidebarOpen ? 248 : 72 }}
        transition={{ duration: 0.22, ease: SMOOTH_EASE }}
        className="hidden lg:block shrink-0"
      />

      {/* Desktop interactive sidebar (pinned or hover-expanded overlay ala Google Keep) */}
      <motion.aside
        initial={false}
        animate={{ width: isDesktopExpanded ? 248 : 72 }}
        transition={{ duration: 0.2, ease: SMOOTH_EASE }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`hidden lg:block fixed left-0 top-16 h-[calc(100vh-4rem)] overflow-y-auto overflow-x-hidden bg-white dark:bg-[#202124] z-30 transition-shadow duration-200 ${
          isHoverOverlay
            ? "shadow-keep-modal border-r border-neutral-200/80 dark:border-neutral-700/80"
            : ""
        }`}
      >
        {renderNavContent(isDesktopExpanded)}
      </motion.aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-40 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.22, ease: SMOOTH_EASE }}
              className="relative w-64 max-w-[80vw] h-full bg-white dark:bg-[#202124] shadow-keep-modal pt-16 overflow-y-auto z-50"
            >
              {renderNavContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
