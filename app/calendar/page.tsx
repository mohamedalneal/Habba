"use client";
import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Check, X } from "lucide-react";
import { useHabitStore, type Habit } from "@/store/useHabitStore";
import { useCategoryStore } from "@/store/useCategoryStore";
import { CatIcon, type Category } from "@/lib/categories";
import { todayStr, parseDate } from "@/lib/scheduleLogic";
import { cn } from "@/lib/utils";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function isoToDate(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function dateToIso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Monday-based week start
function getWeekStart(d: Date): Date {
  const day = d.getDay(); // 0=Sun
  const diff = (day === 0 ? -6 : 1 - day);
  const start = new Date(d);
  start.setDate(d.getDate() + diff);
  return start;
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

// ── Calendar page ─────────────────────────────────────────────────────────────
export default function CalendarPage() {
  const [view, setView] = useState<"week" | "month">("week");
  const [anchor, setAnchor] = useState(new Date()); // week start or month reference
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const { habits, completions } = useHabitStore();
  const { categories } = useCategoryStore();
  const today = todayStr();

  // Build completion lookup: date → Set<habitId>
  const completedByDate = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const c of completions) {
      if (!map.has(c.date)) map.set(c.date, new Set());
      map.get(c.date)!.add(c.habitId);
    }
    return map;
  }, [completions]);

  function getCategoryColor(habitId: string) {
    const h = habits.find((h) => h.id === habitId);
    return categories.find((c) => c.id === h?.categoryId)?.color ?? "#6b7280";
  }

  // ── Week view ───────────────────────────────────────────────────────────────
  const weekStart = getWeekStart(anchor);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  function prevWeek() { setAnchor(addDays(weekStart, -7)); }
  function nextWeek() { setAnchor(addDays(weekStart, 7)); }

  // ── Month view ──────────────────────────────────────────────────────────────
  const monthYear = anchor.getFullYear();
  const monthIdx = anchor.getMonth();
  const firstDay = new Date(monthYear, monthIdx, 1);
  const lastDay = new Date(monthYear, monthIdx + 1, 0);
  // Pad to Monday
  const startPad = (firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1);
  const calStart = addDays(firstDay, -startPad);
  const totalCells = Math.ceil((startPad + lastDay.getDate()) / 7) * 7;
  const calDays = Array.from({ length: totalCells }, (_, i) => addDays(calStart, i));

  function prevMonth() { setAnchor(new Date(monthYear, monthIdx - 1, 1)); }
  function nextMonth() { setAnchor(new Date(monthYear, monthIdx + 1, 1)); }

  const selectedDayHabits = selectedDay ? (completedByDate.get(selectedDay) ?? new Set()) : null;

  return (
    <div className="p-4 space-y-4 pb-28">
      <div className="pt-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">📅 Calendar</h1>
        <div className="flex bg-gray-800 rounded-xl p-1 gap-1">
          {(["week", "month"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "px-3 py-1 rounded-lg text-sm font-semibold capitalize transition-all",
                view === v ? "bg-yellow-500 text-black" : "text-gray-400"
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === "week" ? (
        <WeekView
          weekDays={weekDays}
          today={today}
          habits={habits}
          completedByDate={completedByDate}
          categories={categories}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
          onPrev={prevWeek}
          onNext={nextWeek}
          weekStart={weekStart}
        />
      ) : (
        <MonthView
          calDays={calDays}
          monthIdx={monthIdx}
          monthYear={monthYear}
          today={today}
          completedByDate={completedByDate}
          habits={habits}
          categories={categories}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
          onPrev={prevMonth}
          onNext={nextMonth}
        />
      )}

      {/* Day detail panel */}
      <AnimatePresence>
        {selectedDay && (
          <motion.div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setSelectedDay(null)}
          >
            <motion.div
              className="bg-gray-900 rounded-t-3xl w-full max-w-lg mx-auto p-5 pb-10 border-t border-gray-700 max-h-[70vh] overflow-y-auto"
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider">
                    {isoToDate(selectedDay).toLocaleDateString("en-US", { weekday: "long" })}
                  </p>
                  <h3 className="text-lg font-bold text-white">
                    {isoToDate(selectedDay).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                  </h3>
                </div>
                <button onClick={() => setSelectedDay(null)}>
                  <X size={20} className="text-gray-400" />
                </button>
              </div>

              {habits.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-6">No habits added yet.</p>
              ) : (
                <div className="space-y-2">
                  {habits.map((h) => {
                    const done = completedByDate.get(selectedDay)?.has(h.id) ?? false;
                    const cat = categories.find((c) => c.id === h.categoryId);
                    return (
                      <div
                        key={h.id}
                        className="flex items-center gap-3 rounded-xl p-3 border border-gray-800 bg-gray-900/50"
                        style={{ borderLeftColor: cat?.color, borderLeftWidth: 3 }}
                      >
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ background: `${cat?.color}22`, color: cat?.color }}
                        >
                          <CatIcon name={h.iconName} size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">{h.name}</p>
                          <p className="text-xs text-gray-500">{cat?.name}</p>
                        </div>
                        <div className={cn(
                          "w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0",
                          done ? "bg-green-500" : "bg-gray-800 border border-gray-700"
                        )}>
                          {done && <Check size={14} className="text-white" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Week view ─────────────────────────────────────────────────────────────────
function WeekView({
  weekDays, today, habits, completedByDate, categories,
  selectedDay, onSelectDay, onPrev, onNext, weekStart,
}: {
  weekDays: Date[];
  today: string;
  habits: Habit[];
  completedByDate: Map<string, Set<string>>;
  categories: Category[];
  selectedDay: string | null;
  onSelectDay: (d: string) => void;
  onPrev: () => void;
  onNext: () => void;
  weekStart: Date;
}) {
  const weekEnd = addDays(weekStart, 6);
  const label = weekStart.getMonth() === weekEnd.getMonth()
    ? `${MONTH_NAMES[weekStart.getMonth()]} ${weekStart.getDate()}–${weekEnd.getDate()}, ${weekStart.getFullYear()}`
    : `${MONTH_NAMES[weekStart.getMonth()]} ${weekStart.getDate()} – ${MONTH_NAMES[weekEnd.getMonth()]} ${weekEnd.getDate()}`;

  return (
    <div className="space-y-3">
      {/* Nav */}
      <div className="flex items-center justify-between">
        <button onClick={onPrev} className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700">
          <ChevronLeft size={18} className="text-gray-300" />
        </button>
        <p className="text-sm font-semibold text-gray-200">{label}</p>
        <button onClick={onNext} className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700">
          <ChevronRight size={18} className="text-gray-300" />
        </button>
      </div>

      {/* Day column headers */}
      <div className="grid grid-cols-7 gap-1">
        {weekDays.map((d, i) => {
          const iso = dateToIso(d);
          const isToday = iso === today;
          const done = completedByDate.get(iso)?.size ?? 0;
          const total = habits.length;
          return (
            <button
              key={iso}
              onClick={() => onSelectDay(iso)}
              className={cn(
                "flex flex-col items-center py-2 rounded-xl transition-all border",
                selectedDay === iso ? "border-yellow-400 bg-yellow-500/10" : "border-transparent hover:border-gray-700"
              )}
            >
              <span className="text-[10px] text-gray-500 font-medium">{DAY_LABELS[i]}</span>
              <span className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold mt-1",
                isToday ? "bg-yellow-500 text-black" : "text-gray-300"
              )}>
                {d.getDate()}
              </span>
              {total > 0 && (
                <div className="mt-1 w-full px-1">
                  <div className="h-1 bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-green-500 transition-all"
                      style={{ width: `${(done / total) * 100}%` }}
                    />
                  </div>
                </div>
              )}
              <span className="text-[9px] text-gray-600 mt-0.5">{done}/{total}</span>
            </button>
          );
        })}
      </div>

      {/* Habit rows */}
      {habits.length > 0 && (
        <div className="bg-gray-900/50 rounded-2xl border border-gray-800 overflow-hidden">
          {habits.map((h, hIdx) => {
            const cat = categories.find((c) => c.id === h.categoryId);
            return (
              <div
                key={h.id}
                className={cn("flex items-center", hIdx < habits.length - 1 && "border-b border-gray-800/60")}
              >
                {/* Habit label */}
                <div
                  className="flex items-center gap-2 px-3 py-2.5 w-[110px] flex-shrink-0 border-r border-gray-800/60"
                  style={{ borderLeftColor: cat?.color, borderLeftWidth: 3 }}
                >
                  <CatIcon name={h.iconName} size={13} style={{ color: cat?.color }} />
                  <span className="text-xs text-gray-300 truncate">{h.name}</span>
                </div>

                {/* Day cells */}
                <div className="flex flex-1">
                  {weekDays.map((d) => {
                    const iso = dateToIso(d);
                    const done = completedByDate.get(iso)?.has(h.id) ?? false;
                    const isPast = iso < today;
                    return (
                      <div
                        key={iso}
                        className="flex-1 flex items-center justify-center py-2.5 border-r border-gray-800/30 last:border-r-0"
                      >
                        {done ? (
                          <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
                            <Check size={11} className="text-white" />
                          </div>
                        ) : isPast ? (
                          <div className="w-5 h-5 rounded-full bg-gray-800/80 flex items-center justify-center">
                            <X size={10} className="text-gray-600" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full border border-gray-700" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {habits.length === 0 && (
        <p className="text-center text-gray-500 text-sm py-8">No habits yet — add some to track them here.</p>
      )}
    </div>
  );
}

// ── Month view ────────────────────────────────────────────────────────────────
function MonthView({
  calDays, monthIdx, monthYear, today, completedByDate, habits, categories,
  selectedDay, onSelectDay, onPrev, onNext,
}: {
  calDays: Date[];
  monthIdx: number;
  monthYear: number;
  today: string;
  completedByDate: Map<string, Set<string>>;
  habits: Habit[];
  categories: Category[];
  selectedDay: string | null;
  onSelectDay: (d: string) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const totalHabits = habits.length;

  return (
    <div className="space-y-3">
      {/* Nav */}
      <div className="flex items-center justify-between">
        <button onClick={onPrev} className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700">
          <ChevronLeft size={18} className="text-gray-300" />
        </button>
        <p className="text-sm font-semibold text-gray-200">{MONTH_NAMES[monthIdx]} {monthYear}</p>
        <button onClick={onNext} className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700">
          <ChevronRight size={18} className="text-gray-300" />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 gap-1">
        {DAY_LABELS.map((l) => (
          <p key={l} className="text-center text-[10px] font-semibold text-gray-500 uppercase">{l}</p>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {calDays.map((d) => {
          const iso = dateToIso(d);
          const inMonth = d.getMonth() === monthIdx;
          const isToday = iso === today;
          const doneCount = completedByDate.get(iso)?.size ?? 0;
          const pct = totalHabits > 0 ? doneCount / totalHabits : 0;
          const isSelected = selectedDay === iso;

          // Get unique category colors of completed habits on this day
          const completedIds = completedByDate.get(iso) ?? new Set();
          const dotColors = [...new Set(
            [...completedIds].map((id) => {
              const h = habits.find((h) => h.id === id);
              return categories.find((c) => c.id === h?.categoryId)?.color ?? "#6b7280";
            })
          )].slice(0, 4);

          return (
            <button
              key={iso}
              onClick={() => inMonth && onSelectDay(iso)}
              disabled={!inMonth}
              className={cn(
                "aspect-square rounded-xl flex flex-col items-center justify-start pt-1.5 pb-1 transition-all border",
                !inMonth && "opacity-25 cursor-default",
                isToday && "ring-2 ring-yellow-500",
                isSelected ? "border-yellow-400 bg-yellow-500/10" : "border-transparent",
                inMonth && !isSelected && "hover:border-gray-700"
              )}
            >
              <span className={cn(
                "text-xs font-semibold",
                isToday ? "text-yellow-400" : inMonth ? "text-gray-200" : "text-gray-600"
              )}>
                {d.getDate()}
              </span>

              {/* Completion fill bar */}
              {inMonth && totalHabits > 0 && doneCount > 0 && (
                <div className="w-4 h-1 bg-gray-800 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full rounded-full bg-green-500"
                    style={{ width: `${pct * 100}%` }}
                  />
                </div>
              )}

              {/* Category color dots */}
              {inMonth && dotColors.length > 0 && (
                <div className="flex gap-0.5 mt-1 flex-wrap justify-center">
                  {dotColors.map((color, i) => (
                    <div key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2 pt-1">
        {categories.map((c) => (
          <div key={c.id} className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ background: c.color }} />
            <span className="text-[10px] text-gray-500">{c.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
