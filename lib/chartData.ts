import type { Habit, HabitCompletion } from "@/store/useHabitStore";
import type { Category } from "@/lib/categories";
import { XP_PER_DIFFICULTY } from "@/lib/xpLogic";

// Build last N days as YYYY-MM-DD strings (inclusive, ending today)
export function lastNDays(n: number): string[] {
  const days: string[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split("T")[0]);
  }
  return days;
}

export function shortLabel(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// Cumulative XP per category per day
export function buildCategoryXPSeries(
  days: string[],
  habits: Habit[],
  completions: HabitCompletion[],
  categoryId: string
): { date: string; label: string; xp: number; cumXP: number }[] {
  const catHabits = habits.filter((h) => h.categoryId === categoryId);
  const xpById: Record<string, number> = {};
  for (const h of catHabits) xpById[h.id] = XP_PER_DIFFICULTY[h.difficulty];

  let cum = 0;
  return days.map((date) => {
    const dayXP = completions
      .filter((c) => c.date === date && xpById[c.habitId] !== undefined)
      .reduce((s, c) => s + (xpById[c.habitId] ?? 0), 0);
    cum += dayXP;
    return { date, label: shortLabel(date), xp: dayXP, cumXP: cum };
  });
}

// All categories combined into one dataset for comparison chart
export function buildCompareData(
  days: string[],
  habits: Habit[],
  completions: HabitCompletion[],
  categories: Category[]
): Record<string, string | number>[] {
  const cumulatives: Record<string, number> = {};
  for (const c of categories) cumulatives[c.id] = 0;

  return days.map((date) => {
    const row: Record<string, string | number> = { date, label: shortLabel(date) };
    for (const cat of categories) {
      const catHabits = habits.filter((h) => h.categoryId === cat.id);
      const xpById: Record<string, number> = {};
      for (const h of catHabits) xpById[h.id] = XP_PER_DIFFICULTY[h.difficulty];
      const dayXP = completions
        .filter((c) => c.date === date && xpById[c.habitId] !== undefined)
        .reduce((s, c) => s + (xpById[c.habitId] ?? 0), 0);
      cumulatives[cat.id] += dayXP;
      row[cat.id] = cumulatives[cat.id];
    }
    return row;
  });
}

// Weekly completion rate (0–1) for a category
export function weeklyRate(
  habits: Habit[],
  completions: HabitCompletion[],
  categoryId: string,
  days: string[]
): number {
  const catHabits = habits.filter((h) => h.categoryId === categoryId);
  if (!catHabits.length || !days.length) return 0;
  const ids = new Set(catHabits.map((h) => h.id));
  const possible = catHabits.length * days.length;
  const done = completions.filter((c) => ids.has(c.habitId) && days.includes(c.date)).length;
  return possible > 0 ? done / possible : 0;
}

// Best streak across all habits
export function overallBestStreak(completions: HabitCompletion[], habitId: string): number {
  const dates = [...new Set(completions.filter((c) => c.habitId === habitId).map((c) => c.date))].sort();
  if (!dates.length) return 0;
  let best = 1;
  let cur = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1]);
    const curr = new Date(dates[i]);
    if ((curr.getTime() - prev.getTime()) / 86400000 === 1) { cur++; best = Math.max(best, cur); }
    else cur = 1;
  }
  return best;
}
