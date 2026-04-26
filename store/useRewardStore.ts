"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Rarity } from "@/lib/spinLogic";

export interface Reward {
  id: string;
  name: string;
  emoji: string;                 // user-facing icon — emoji is fine for rewards (personal)
  rarity: Rarity;
  categoryId?: string;           // optional category tag (for tier-unlock lootbox targeting)
  createdAt: number;
}

interface RewardStore {
  rewards: Reward[];
  addReward: (r: Omit<Reward, "id" | "createdAt">) => void;
  removeReward: (id: string) => void;
  updateReward: (id: string, updates: Partial<Omit<Reward, "id" | "createdAt">>) => void;
  reset: () => void;
}

export const useRewardStore = create<RewardStore>()(
  persist(
    (set) => ({
      rewards: [],
      addReward: (r) =>
        set((s) => ({
          rewards: [...s.rewards, { ...r, id: crypto.randomUUID(), createdAt: Date.now() }],
        })),
      removeReward: (id) =>
        set((s) => ({ rewards: s.rewards.filter((r) => r.id !== id) })),
      updateReward: (id, updates) =>
        set((s) => ({
          rewards: s.rewards.map((r) => (r.id === id ? { ...r, ...updates } : r)),
        })),
      reset: () => set({ rewards: [] }),
    }),
    { name: "casino-rewards-v2" }
  )
);
