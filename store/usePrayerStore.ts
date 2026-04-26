"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PrayerName, PrayerTimes } from "@/lib/prayerApi";

export type PrayerLog = Record<string, Partial<Record<PrayerName, "done" | "missed">>>;
//                     date(YYYY-MM-DD) -> per-prayer status

interface PrayerState {
  enabled: boolean;
  coords: { lat: number; lon: number } | null;
  locationLabel: string | null;
  cachedTimes: Record<string, PrayerTimes>; // date -> times
  log: PrayerLog;
  lastAutoMissCheck: string | null;         // ISO timestamp

  enable: (coords: { lat: number; lon: number } | null, label: string | null) => void;
  disable: () => void;
  cacheTimes: (t: PrayerTimes) => void;
  markPrayer: (date: string, prayer: PrayerName, status: "done" | "missed") => void;
  unmarkPrayer: (date: string, prayer: PrayerName) => void;
  setAutoMissChecked: (iso: string) => void;
  reset: () => void;
}

export const usePrayerStore = create<PrayerState>()(
  persist(
    (set) => ({
      enabled: false,
      coords: null,
      locationLabel: null,
      cachedTimes: {},
      log: {},
      lastAutoMissCheck: null,

      enable: (coords, label) =>
        set({ enabled: true, coords, locationLabel: label }),
      disable: () => set({ enabled: false }),
      cacheTimes: (t) =>
        set((s) => ({ cachedTimes: { ...s.cachedTimes, [t.date]: t } })),
      markPrayer: (date, prayer, status) =>
        set((s) => ({
          log: { ...s.log, [date]: { ...(s.log[date] ?? {}), [prayer]: status } },
        })),
      unmarkPrayer: (date, prayer) =>
        set((s) => {
          const day = { ...(s.log[date] ?? {}) };
          delete day[prayer];
          return { log: { ...s.log, [date]: day } };
        }),
      setAutoMissChecked: (iso) => set({ lastAutoMissCheck: iso }),
      reset: () =>
        set({
          enabled: false,
          coords: null,
          locationLabel: null,
          cachedTimes: {},
          log: {},
          lastAutoMissCheck: null,
        }),
    }),
    { name: "casino-prayers-v2" }
  )
);
