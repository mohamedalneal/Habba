export const XP_PER_DIFFICULTY = { easy: 10, medium: 20, hard: 35 } as const;
export type Difficulty = keyof typeof XP_PER_DIFFICULTY;

export interface Tier {
  name: string;
  emoji: string;
  color: string;
  minXP: number;
  spinChance: number;
}

export const TIERS: Tier[] = [
  { name: "Bronze",   emoji: "🥉", color: "#cd7f32", minXP: 0,    spinChance: 0.40 },
  { name: "Silver",   emoji: "🥈", color: "#c0c0c0", minXP: 500,  spinChance: 0.50 },
  { name: "Gold",     emoji: "🥇", color: "#ffd700", minXP: 1500, spinChance: 0.60 },
  { name: "Platinum", emoji: "💠", color: "#e5e4e2", minXP: 3500, spinChance: 0.70 },
  { name: "Diamond",  emoji: "💎", color: "#b9f2ff", minXP: 7500, spinChance: 0.80 },
];

export function getTierForXP(xp: number): Tier {
  const safe = Math.max(0, xp);
  let current = TIERS[0];
  for (const t of TIERS) if (safe >= t.minXP) current = t;
  return current;
}

export function getTierIndex(xp: number): number {
  return TIERS.indexOf(getTierForXP(xp));
}

export function getProgress(xp: number): { currentXP: number; neededXP: number; pct: number } {
  const safe = Math.max(0, xp);
  const tier = getTierForXP(safe);
  const idx = TIERS.indexOf(tier);
  const next = TIERS[idx + 1];
  if (!next) return { currentXP: safe - tier.minXP, neededXP: 0, pct: 1 };
  const currentXP = safe - tier.minXP;
  const neededXP = next.minXP - tier.minXP;
  return { currentXP, neededXP, pct: Math.min(1, currentXP / neededXP) };
}

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];
export function getStreakMilestone(streak: number): number | null {
  return STREAK_MILESTONES.includes(streak) ? streak : null;
}
