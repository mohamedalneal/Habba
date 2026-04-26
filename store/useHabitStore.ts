"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Schedule } from "@/lib/scheduleLogic";

export type Difficulty = "easy" | "medium" | "hard";

export interface Habit {
  id: string;
  name: string;
  iconName: string;              // Lucide icon key
  categoryId: string;
  difficulty: Difficulty;
  schedule: Schedule;
  isPrayer?: boolean;            // reserved, not used for prayer card (separate store)
  createdAt: number;
}

export interface HabitCompletion {
  habitId: string;
  date: string; // YYYY-MM-DD
  earnedSpin: boolean;
}

interface HabitStore {
  habits: Habit[];
  completions: HabitCompletion[];
  streaks: Record<string, number>;
  lastChecked: Record<string, string>;

  addHabit: (h: Omit<Habit, "id" | "createdAt">) => void;
  removeHabit: (id: string) => void;
  updateHabit: (id: string, updates: Partial<Omit<Habit, "id" | "createdAt">>) => void;
  completeHabit: (habitId: string, date: string, earnedSpin: boolean) => void;
  uncompleteHabit: (habitId: string, date: string) => void;
  isCompleted: (habitId: string, date: string) => boolean;
  reset: () => void;
}

function computeStreak(completions: HabitCompletion[], habitId: string): number {
  const dates = completions
    .filter((c) => c.habitId === habitId)
    .map((c) => c.date)
    .sort()
    .reverse();
  if (!dates.length) return 0;
  let streak = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1]);
    const curr = new Date(dates[i]);
    const diff = (prev.getTime() - curr.getTime()) / 86400000;
    if (diff === 1) streak++;
    else break;
  }
  return streak;
}

export const useHabitStore = create<HabitStore>()(
  persist(
    (set, get) => ({
      habits: [],
      completions: [],
      streaks: {},
      lastChecked: {},

      addHabit: (h) =>
        set((s) => ({
          habits: [...s.habits, { ...h, id: crypto.randomUUID(), createdAt: Date.now() }],
        })),
      removeHabit: (id) =>
        set((s) => ({
          habits: s.habits.filter((h) => h.id !== id),
          completions: s.completions.filter((c) => c.habitId !== id),
        })),
      updateHabit: (id, updates) =>
        set((s) => ({
          habits: s.habits.map((h) => (h.id === id ? { ...h, ...updates } : h)),
        })),
      completeHabit: (habitId, date, earnedSpin) =>
        set((s) => {
          if (s.completions.some((c) => c.habitId === habitId && c.date === date)) return s;
          const completions = [...s.completions, { habitId, date, earnedSpin }];
          return {
            completions,
            streaks: { ...s.streaks, [habitId]: computeStreak(completions, habitId) },
            lastChecked: { ...s.lastChecked, [habitId]: date },
          };
        }),
      uncompleteHabit: (habitId, date) =>
        set((s) => {
          const completions = s.completions.filter(
            (c) => !(c.habitId === habitId && c.date === date)
          );
          return {
            completions,
            streaks: { ...s.streaks, [habitId]: computeStreak(completions, habitId) },
          };
        }),
      isCompleted: (habitId, date) =>
        get().completions.some((c) => c.habitId === habitId && c.date === date),
      reset: () => set({ habits: [], completions: [], streaks: {}, lastChecked: {} }),
    }),
    { name: "casino-habits-v2" }
  )
);
