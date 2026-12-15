import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  Search,
  X,
  LayoutGrid,
  Rows3,
  Sun,
  Moon,
  Cloud,
  CloudOff,
  RefreshCw,
  AlertCircle,
  StickyNote,
  LogOut,
  User,
} from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import { getInitials } from "../../utils/helper";
import { syncNow } from "../../services/syncEngine";

export default function Topbar({ activeLabelName }) {
  const {
    userInfo,
    activeView,
    searchQuery,
    setSearchQuery,
    viewMode,
    toggleViewMode,
    toggleSidebar,
    theme,
    toggleTheme,
    isOnline,
    syncStatus,
    pendingSyncCount,
    syncError,
    logout,
  } = useAppStore();

  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const profileRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate("/login");
  };

  const viewTitle =
    activeView === "archive"
      ? "Arsip"
      : activeView === "trash"
      ? "Sampah"
      : activeView === "label"
      ? activeLabelName || "Label"
      : "Catat Cuy";

  const renderSyncIndicator = () => {
    if (!isOnline || syncStatus === "offline") {
      return (
        <button
          type="button"
          onClick={() => syncNow()}
          title={
            pendingSyncCount > 0
              ? `Mode Offline (${pendingSyncCount} perubahan menunggu sinkronisasi)`
              : "Mode Offline — Perubahan tersimpan lokal"
          }
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 transition-colors"
        >
          <CloudOff className="w-4 h-4" />
          <span className="hidden sm:inline">
            Offline{pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ""}
          </span>
        </button>
      );
    }

    if (syncStatus === "syncing") {
      return (
        <button
          type="button"
          disabled
          title="Menyinkronkan catatan..."
          className="keep-icon-btn text-amber-600 dark:text-amber-400"
        >
          <RefreshCw className="w-4 h-4 animate-spin" />
        </button>
      );
    }

    if (syncStatus === "error") {
      return (
        <button
          type="button"
          onClick={() => syncNow()}
          title={syncError || "Gagal sinkronisasi. Klik untuk coba lagi."}
          className="keep-icon-btn text-red-500"
        >
          <AlertCircle className="w-5 h-5" />
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => syncNow({ forceFullPull: true })}
        title="Semua perubahan tersinkronkan. Klik untuk muat ulang."
        className="keep-icon-btn text-emerald-600 dark:text-emerald-400"
      >
        <Cloud className="w-5 h-5" />
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#202124]/95 shadow-md backdrop-blur-md border-b border-neutral-200 dark:border-neutral-700/80 px-3 sm:px-4 flex items-center justify-between gap-2">
      {/* Left: Hamburger + Brand */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Toggle menu"
          className="keep-icon-btn shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-neutral-800 dark:text-neutral-100 truncate">
            {viewTitle}
          </h1>
        </div>
      </div>

      {/* Center: Desktop Search Bar */}
      <div className="hidden md:flex flex-1 max-w-2xl mx-4">
        <div className="relative w-full group">
          <Search className="w-4 h-4 text-neutral-500 dark:text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Telusuri catatan..."
            className="w-full h-11 pl-11 pr-10 rounded-xl bg-neutral-100 dark:bg-[#2d2e31] text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-500 dark:placeholder-neutral-400 outline-none border border-transparent focus:bg-white dark:focus:bg-[#202124] focus:border-neutral-300 dark:focus:border-neutral-600 focus:shadow-keep transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-neutral-500 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Mobile search trigger */}
        <button
          type="button"
          onClick={() => setMobileSearchOpen((v) => !v)}
          aria-label="Cari"
          className="keep-icon-btn md:hidden"
        >
          <Search className="w-5 h-5" />
        </button>

        {renderSyncIndicator()}

        <button
          type="button"
          onClick={toggleViewMode}
          title={viewMode === "grid" ? "Tampilan Daftar" : "Tampilan Grid"}
          className="keep-icon-btn hidden sm:flex"
        >
          {viewMode === "grid" ? (
            <Rows3 className="w-5 h-5" />
          ) : (
            <LayoutGrid className="w-5 h-5" />
          )}
        </button>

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

        {/* Profile Menu */}
        <div className="relative ml-1" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((v) => !v)}
            className="w-9 h-9 rounded-full bg-amber-400 text-neutral-900 font-semibold text-sm flex items-center justify-center ring-2 ring-transparent hover:ring-amber-300/60 transition-all"
            title={userInfo?.name || "Akun"}
          >
            {getInitials(userInfo?.name)}
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: -6 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#2d2e31] border border-neutral-200 dark:border-neutral-700 shadow-keep-modal p-2 z-50"
              >
                <div className="px-3 py-2.5 border-b border-neutral-200 dark:border-neutral-700">
                  <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                    {userInfo?.name || "Pengguna"}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {userInfo?.email || "Mode Offline"}
                  </p>
                </div>

                <div className="pt-1.5 flex flex-col gap-0.5">
                  <Link
                    to="/profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
                  >
                    <User className="w-4 h-4" />
                    <span>Kelola Profil</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors text-left w-full"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile expandable search bar */}
      <AnimatePresence>
        {mobileSearchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-x-0 top-0 h-16 bg-white dark:bg-[#202124] px-3 flex items-center gap-2 z-40 md:hidden border-b border-neutral-200 dark:border-neutral-700"
          >
            <Search className="w-5 h-5 text-neutral-500 shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Telusuri catatan..."
              className="flex-1 bg-transparent text-sm text-neutral-900 dark:text-neutral-100 outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setMobileSearchOpen(false);
              }}
              className="keep-icon-btn"
            >
              <X className="w-5 h-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
