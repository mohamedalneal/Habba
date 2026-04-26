"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_CATEGORIES, type Category } from "@/lib/categories";
import { getTierForXP, getTierIndex } from "@/lib/xpLogic";

interface CategoryState {
  categories: Category[];
  xpByCategory: Record<string, number>;
  tierIndexByCategory: Record<string, number>;
  lastDecayProcessedDate: string | null;

  // mutations
  addCustomCategory: (c: Omit<Category, "isCustom">) => void;
  removeCategory: (id: string) => void;
  addXP: (categoryId: string, amount: number) => { leveledUp: boolean; newTierIndex: number };
  subtractXP: (categoryId: string, amount: number) => void;
  setLastDecayDate: (date: string) => void;
  reset: () => void;
}

export const useCategoryStore = create<CategoryState>()(
  persist(
    (set, get) => ({
      categories: DEFAULT_CATEGORIES,
      xpByCategory: {},
      tierIndexByCategory: {},
      lastDecayProcessedDate: null,

      addCustomCategory: (c) =>
        set((s) => ({
          categories: [...s.categories, { ...c, isCustom: true }],
        })),

      removeCategory: (id) =>
        set((s) => {
          const cat = s.categories.find((c) => c.id === id);
          if (!cat?.isCustom) return s; // only custom are removable
          const restXP = { ...s.xpByCategory };
          delete restXP[id];
          const restT = { ...s.tierIndexByCategory };
          delete restT[id];
          return {
            categories: s.categories.filter((c) => c.id !== id),
            xpByCategory: restXP,
            tierIndexByCategory: restT,
          };
        }),

      addXP: (categoryId, amount) => {
        const prev = get().xpByCategory[categoryId] ?? 0;
        const next = Math.max(0, prev + amount);
        const prevTier = getTierIndex(prev);
        const newTier = getTierIndex(next);
        set((s) => ({
          xpByCategory: { ...s.xpByCategory, [categoryId]: next },
          tierIndexByCategory: { ...s.tierIndexByCategory, [categoryId]: newTier },
        }));
        return { leveledUp: newTier > prevTier, newTierIndex: newTier };
      },

      subtractXP: (categoryId, amount) => {
        const prev = get().xpByCategory[categoryId] ?? 0;
        const next = Math.max(0, prev - amount);
        set((s) => ({
          xpByCategory: { ...s.xpByCategory, [categoryId]: next },
          tierIndexByCategory: { ...s.tierIndexByCategory, [categoryId]: getTierIndex(next) },
        }));
      },

      setLastDecayDate: (date) => set({ lastDecayProcessedDate: date }),
      reset: () =>
        set({
          categories: DEFAULT_CATEGORIES,
          xpByCategory: {},
          tierIndexByCategory: {},
          lastDecayProcessedDate: null,
        }),
    }),
    {
      name: "casino-categories-v2",
      // Always use latest colors for built-in categories so palette changes apply on load
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.categories = state.categories.map((cat) => {
          if (cat.isCustom) return cat;
          const def = DEFAULT_CATEGORIES.find((d) => d.id === cat.id);
          return def ? { ...cat, color: def.color, accent: def.accent } : cat;
        });
      },
    }
  )
);

export function getCategoryTier(xp: number) {
  return getTierForXP(xp);
}
