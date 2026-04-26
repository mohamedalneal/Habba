import type { Reward } from "@/store/useRewardStore";

export type Rarity = "common" | "rare" | "epic" | "legendary";

export const RARITY_WEIGHTS: Record<Rarity, number> = {
  common: 50, rare: 30, epic: 15, legendary: 5,
};

// Nebula palette
export const RARITY_COLORS: Record<Rarity, string> = {
  common:    "#38D1F0",  // cyan
  rare:      "#A78EF5",  // purple
  epic:      "#FF6B6B",  // coral
  legendary: "#FFB347",  // amber
};

export const RARITY_GLOW: Record<Rarity, string> = {
  common:    "#38D1F0",
  rare:      "#A78EF5",
  epic:      "#FF6B6B",
  legendary: "#FFB347",
};

export const RARITY_LABELS: Record<Rarity, string> = {
  common: "Common", rare: "Rare", epic: "Epic", legendary: "Legendary",
};

// More exciting filler segments — the near-miss teases.
const FILLER_SEGMENTS = [
  { id: "f-again-1",   name: "Try Again", emoji: "😅", rarity: "common" as Rarity, isFiller: true },
  { id: "f-xp-50",     name: "+50 XP",    emoji: "⚡", rarity: "rare" as Rarity,   isFiller: true },
  { id: "f-again-2",   name: "So Close!", emoji: "😮", rarity: "common" as Rarity, isFiller: true },
  { id: "f-xp-25",     name: "+25 XP",    emoji: "✨", rarity: "common" as Rarity, isFiller: true },
];

// Nebula cycling palette — adjacent slices always contrast
const PARTY_PALETTE = [
  "#FF6B6B", "#5B8DEF", "#3ECFA0", "#FFB347",
  "#A78EF5", "#FF8FA3", "#38D1F0", "#FF6B6B",
  "#5B8DEF", "#3ECFA0", "#A78EF5", "#FFB347",
  "#38D1F0", "#FF8FA3", "#5B8DEF", "#3ECFA0",
];

export interface WheelSegment {
  id: string;
  name: string;
  emoji: string;
  rarity: Rarity;
  isFiller?: boolean;
  color: string;
  weight: number;
  categoryId?: string;
}

export function buildWheelSegments(rewards: Reward[]): WheelSegment[] {
  const userSegments: WheelSegment[] = rewards.map((r, i) => ({
    id: r.id,
    name: r.name,
    emoji: r.emoji,
    rarity: r.rarity,
    categoryId: r.categoryId,
    // Use rarity color but brighten legendary with party palette rotation.
    color: r.rarity === "legendary" ? "#facc15" : PARTY_PALETTE[i % PARTY_PALETTE.length],
    weight: RARITY_WEIGHTS[r.rarity],
  }));

  const fillers: WheelSegment[] = FILLER_SEGMENTS.map((f) => ({
    ...f,
    color: RARITY_COLORS[f.rarity],
    weight: RARITY_WEIGHTS[f.rarity],
  }));

  const all = [...userSegments, ...fillers];
  while (all.length < 6) all.push({ ...fillers[0], id: `filler-${all.length}` });
  return all.slice(0, 16);
}

export function pickWheelResult(segments: WheelSegment[], isNearMiss: boolean): number {
  const total = segments.reduce((s, seg) => s + seg.weight, 0);
  let rand = Math.random() * total;
  for (let i = 0; i < segments.length; i++) {
    rand -= segments[i].weight;
    if (rand <= 0) {
      if (isNearMiss && segments[i].isFiller) return (i + 1) % segments.length;
      return i;
    }
  }
  return 0;
}

export function shouldEarnSpin(spinChance: number): boolean {
  return Math.random() < spinChance;
}

export function getBonusXP(segment: WheelSegment): number {
  if (!segment.isFiller) return 0;
  if (segment.name.includes("50")) return 50;
  if (segment.name.includes("25")) return 25;
  return 0;
}
