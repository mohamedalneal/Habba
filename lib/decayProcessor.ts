"use client";
import { useHabitStore } from "@/store/useHabitStore";
import { useCategoryStore } from "@/store/useCategoryStore";
import { XP_PER_DIFFICULTY } from "./xpLogic";
import { todayStr, isScheduledOn, weekKey, daysBetween } from "./scheduleLogic";

// Walk every scheduled day since last processed; subtract XP for missed days
// (= same XP user would've earned). For weekly-N habits we check week-by-week:
// at the end of each completed week, penalize (count - doneCount) * xp.
export function processDecay() {
  const today = todayStr();
  const { lastDecayProcessedDate, setLastDecayDate, subtractXP } = useCategoryStore.getState();
  const { habits, completions } = useHabitStore.getState();

  const start = lastDecayProcessedDate ?? today; // first run = no decay (catch up starts today)

  if (start === today) {
    setLastDecayDate(today);
    return;
  }

  const rangeDays = daysBetween(start, today); // exclusive start, inclusive end

  const completedByHabit = new Map<string, Set<string>>();
  for (const c of completions) {
    if (!completedByHabit.has(c.habitId)) completedByHabit.set(c.habitId, new Set());
    completedByHabit.get(c.habitId)!.add(c.date);
  }

  // Daily & weekdays: penalize missed scheduled days.
  for (const h of habits) {
    const xp = XP_PER_DIFFICULTY[h.difficulty];
    const done = completedByHabit.get(h.id) ?? new Set();
    if (h.schedule.type === "daily" || h.schedule.type === "weekdays") {
      for (const day of rangeDays) {
        if (!isScheduledOn(h.schedule, day)) continue;
        if (done.has(day)) continue;
        subtractXP(h.categoryId, xp);
      }
    }
  }

  // Weekly-N: at the boundary of each completed week in the range, check shortfall.
  for (const h of habits) {
    if (h.schedule.type !== "weekly") continue;
    const xp = XP_PER_DIFFICULTY[h.difficulty];
    const done = completedByHabit.get(h.id) ?? new Set();
    const weeksSeen = new Set<string>();
    for (const day of rangeDays) weeksSeen.add(weekKey(day));
    const todayWeek = weekKey(today);
    for (const wk of weeksSeen) {
      if (wk === todayWeek) continue; // don't penalize current week yet
      const countInWeek = [...done].filter((d) => weekKey(d) === wk).length;
      const shortfall = Math.max(0, h.schedule.count - countInWeek);
      if (shortfall > 0) subtractXP(h.categoryId, shortfall * xp);
    }
  }

  setLastDecayDate(today);
}
