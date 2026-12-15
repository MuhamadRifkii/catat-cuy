import { create } from "zustand";
import { clearLocalDatabase } from "../db/database";

const getInitialTheme = () => {
  const stored = localStorage.getItem("theme");
  if (stored === "dark" || stored === "light") return stored;
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
};

const applyThemeToDom = (theme) => {
  localStorage.setItem("theme", theme);
  if (theme === "dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
};

export const useAppStore = create((set, get) => ({
  // Auth & Session
  token: localStorage.getItem("token") || null,
  userInfo: null,

  // Navigation & Filtering
  activeView: "notes", // 'notes' | 'archive' | 'trash' | 'label'
  activeLabelId: null,
  searchQuery: "",
  viewMode: localStorage.getItem("viewMode") || "grid", // 'grid' | 'list'
  sidebarOpen: typeof window !== "undefined" ? window.innerWidth >= 1024 : true,
  labelModalOpen: false,

  // Theme
  theme: getInitialTheme(),

  // Active editor modal (shared-element layoutId)
  activeNoteClientId: null,

  // Lightbox viewer
  lightbox: null, // { images: [], index: 0 }

  // Offline & Sync status
  isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
  syncStatus: "idle", // 'idle' | 'syncing' | 'synced' | 'offline' | 'error'
  pendingSyncCount: 0,
  syncError: null,
  sessionExpired: false,

  // Snackbar with optional Undo
  snackbar: null, // { id, message, undoLabel?, onUndo? }

  setToken: (token) => {
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
    set({ token, sessionExpired: false });
  },

  setUserInfo: (userInfo) => set({ userInfo }),

  setActiveView: (view, labelId = null) =>
    set({
      activeView: view,
      activeLabelId: view === "label" ? labelId : null,
    }),

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  toggleViewMode: () => {
    const next = get().viewMode === "grid" ? "list" : "grid";
    localStorage.setItem("viewMode", next);
    set({ viewMode: next });
  },

  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setLabelModalOpen: (labelModalOpen) => set({ labelModalOpen }),

  setTheme: (theme) => {
    applyThemeToDom(theme);
    set({ theme });
  },
  toggleTheme: () => {
    const next = get().theme === "dark" ? "light" : "dark";
    applyThemeToDom(next);
    set({ theme: next });
  },

  setActiveNoteClientId: (activeNoteClientId) => set({ activeNoteClientId }),

  openLightbox: (images, index = 0) => set({ lightbox: { images, index } }),
  closeLightbox: () => set({ lightbox: null }),

  setIsOnline: (isOnline) =>
    set((s) => ({
      isOnline,
      syncStatus: !isOnline
        ? "offline"
        : s.syncStatus === "offline"
        ? "idle"
        : s.syncStatus,
    })),

  setSyncState: (partial) => set(partial),

  showSnackbar: (message, options = {}) => {
    const id = Date.now();
    set({
      snackbar: {
        id,
        message,
        undoLabel: options.onUndo ? options.undoLabel || "Urungkan" : null,
        onUndo: options.onUndo || null,
      },
    });
  },

  hideSnackbar: () => set({ snackbar: null }),

  logout: async () => {
    localStorage.removeItem("token");
    await clearLocalDatabase();
    set({
      token: null,
      userInfo: null,
      activeNoteClientId: null,
      activeView: "notes",
      activeLabelId: null,
      searchQuery: "",
      syncStatus: "idle",
      pendingSyncCount: 0,
      sessionExpired: false,
    });
  },
}));
