"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface SpinTicket {
  id: string;
  earnedAt: number;
  isBonus: boolean;
  source?: "habit" | "tier-unlock" | "streak";
  categoryId?: string;           // for tier-unlock spins — can influence reward pool
}

export interface SpinHistory {
  id: string;
  spinAt: number;
  reward: string;
  emoji: string;
  rarity: string;
  bonusXP: number;
}

interface ProgressStore {
  spinTickets: SpinTicket[];
  spinHistory: SpinHistory[];
  bonusRoundsUsed: string[];                       // keys like `${habitId}:${milestone}`
  tierUnlocksClaimed: Record<string, number[]>;    // categoryId -> [tier indices claimed]

  addSpinTicket: (opts?: { isBonus?: boolean; source?: SpinTicket["source"]; categoryId?: string }) => void;
  consumeSpinTicket: () => SpinTicket | null;
  recordSpin: (reward: string, emoji: string, rarity: string, bonusXP: number) => void;
  markBonusRoundUsed: (key: string) => void;
  hasBonusRoundUsed: (key: string) => boolean;
  claimTierUnlock: (categoryId: string, tierIndex: number) => boolean; // true if first time
  reset: () => void;
}

export const useProgressStore = create<ProgressStore>()(
  persist(
    (set, get) => ({
      spinTickets: [],
      spinHistory: [],
      bonusRoundsUsed: [],
      tierUnlocksClaimed: {},

      addSpinTicket: (opts = {}) =>
        set((s) => ({
          spinTickets: [
            ...s.spinTickets,
            {
              id: crypto.randomUUID(),
              earnedAt: Date.now(),
              isBonus: opts.isBonus ?? false,
              source: opts.source,
              categoryId: opts.categoryId,
            },
          ],
        })),
      consumeSpinTicket: () => {
        const { spinTickets } = get();
        if (!spinTickets.length) return null;
        const ticket = spinTickets[0];
        set((s) => ({ spinTickets: s.spinTickets.slice(1) }));
        return ticket;
      },
      recordSpin: (reward, emoji, rarity, bonusXP) => {
        set((s) => ({
          spinHistory: [
            { id: crypto.randomUUID(), spinAt: Date.now(), reward, emoji, rarity, bonusXP },
            ...s.spinHistory,
          ].slice(0, 50),
        }));
      },
      markBonusRoundUsed: (key) =>
        set((s) =>
          s.bonusRoundsUsed.includes(key)
            ? s
            : { bonusRoundsUsed: [...s.bonusRoundsUsed, key] }
        ),
      hasBonusRoundUsed: (key) => get().bonusRoundsUsed.includes(key),
      claimTierUnlock: (categoryId, tierIndex) => {
        const current = get().tierUnlocksClaimed[categoryId] ?? [];
        if (current.includes(tierIndex)) return false;
        set((s) => ({
          tierUnlocksClaimed: {
            ...s.tierUnlocksClaimed,
            [categoryId]: [...current, tierIndex],
          },
        }));
        return true;
      },
      reset: () =>
        set({ spinTickets: [], spinHistory: [], bonusRoundsUsed: [], tierUnlocksClaimed: {} }),
    }),
    { name: "casino-progress-v2" }
  )
);
