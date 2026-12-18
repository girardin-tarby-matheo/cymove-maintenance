import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ViewMode } from "../lib/types";

type AppState = {
  title: string;
  viewMode: ViewMode;
  setTitle: (title: string) => void;
  setViewMode: (viewMode: ViewMode) => void;
};

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      title: "Cymove Maintenance",
      viewMode: "home",
      setTitle: (title) => set({ title }),
      setViewMode: (viewMode) => set({ viewMode }),
    }),
    { name: "cymove-maintenance" },
  ),
);
