"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SettingsState {
  lang: "en" | "ar";
  theme: "dark" | "light";
  setLang: (l: "en" | "ar") => void;
  setTheme: (t: "dark" | "light") => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      lang: "en",
      theme: "dark",
      setLang: (lang) => set({ lang }),
      setTheme: (theme) => set({ theme }),
    }),
    { name: "casino-settings-v1" }
  )
);
