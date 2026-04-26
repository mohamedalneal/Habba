"use client";
import { useState, useMemo } from "react";
import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import { motion } from "framer-motion";
import { useHabitStore } from "@/store/useHabitStore";
import { useCategoryStore } from "@/store/useCategoryStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getTheme } from "@/lib/theme";
import { CatIcon, type Category } from "@/lib/categories";
import { getTierForXP, getProgress } from "@/lib/xpLogic";
import {
  lastNDays, buildCategoryXPSeries, buildCompareData, weeklyRate, overallBestStreak,
} from "@/lib/chartData";
import { cn } from "@/lib/utils";
import CalendarPage from "@/app/calendar/page";

const RANGE_OPTIONS = [7, 14, 30] as const;
type Range = (typeof RANGE_OPTIONS)[number];
type Tab = "overview" | "graphs" | "calendar";

export default function ProgressPage() {
  const [tab, setTab] = useState<Tab>("overview");
  const [range, setRange] = useState<Range>(30);
  const { habits, completions, streaks } = useHabitStore();
  const { categories, xpByCategory } = useCategoryStore();
  const { theme } = useSettingsStore();
  const tk = getTheme(theme);

  const days = useMemo(() => lastNDays(range), [range]);
  const totalXP = Object.values(xpByCategory).reduce((a, b) => a + Math.max(0, b), 0);
  const totalTier = getTierForXP(totalXP);
  const bestStreak = useMemo(() => Math.max(0, ...Object.values(streaks)), [streaks]);
  const last7 = useMemo(() => lastNDays(7), []);
  const thisWeekRate = useMemo(() => {
    if (!habits.length) return 0;
    const possible = habits.length * 7;
    const done = completions.filter((c) => last7.includes(c.date)).length;
    return possible > 0 ? done / possible : 0;
  }, [habits, completions, last7]);

  const compareData = useMemo(
    () => buildCompareData(days, habits, completions, categories),
    [days, habits, completions, categories]
  );

  const TAB_ITEMS: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "graphs",   label: "Graphs" },
    { id: "calendar", label: "Calendar" },
  ];

  return (
    <div className="pb-28">
      {/* Header */}
      <div className="px-4 pt-6 pb-2 space-y-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: tk.textSec }}>Analytics</p>
          <h1 className="text-[22px] font-extrabold tracking-tight" style={{ color: tk.text }}>Progress</h1>
        </div>

        {/* Tab selector */}
        <div className="flex rounded-2xl p-1" style={{ background: tk.surface2, border: `1px solid ${tk.border}` }}>
          {TAB_ITEMS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex-1 py-2 rounded-xl text-sm font-semibold transition-all"
              style={
                tab === t.id
                  ? { background: `linear-gradient(135deg, ${tk.accent}22, ${tk.accent2}22)`, color: tk.text, border: `1px solid ${tk.accent}40` }
                  : { color: tk.textSec }
              }
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Range selector */}
      {tab !== "calendar" && (
        <div className="px-4 pb-3 flex gap-2">
          {RANGE_OPTIONS.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className="px-4 py-1.5 rounded-full text-xs font-bold border transition-all"
              style={
                range === r
                  ? { borderColor: tk.accent, background: `${tk.accent}18`, color: tk.accent }
                  : { borderColor: tk.borderMid, color: tk.textSec }
              }
            >
              {r}d
            </button>
          ))}
        </div>
      )}

      {/* ── Overview ── */}
      {tab === "overview" && (
        <div className="px-4 space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <StatCard label="Total XP"    value={totalXP.toLocaleString()} sub={`${totalTier.emoji} ${totalTier.name}`} color={totalTier.color} tk={tk} />
            <StatCard label="Best Streak" value={`${bestStreak}d`}          sub="🔥"         color={tk.accent}  tk={tk} />
            <StatCard label="This Week"   value={`${Math.round(thisWeekRate * 100)}%`} sub="completion" color="#3ECFA0" tk={tk} />
          </div>

          <div className="md:grid md:grid-cols-[280px_1fr] md:gap-4 space-y-4 md:space-y-0">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider font-semibold" style={{ color: tk.textMuted }}>Categories</p>
              {categories.map((cat) => {
                const xp = Math.max(0, xpByCategory[cat.id] ?? 0);
                const tier = getTierForXP(xp);
                const { pct } = getProgress(xp);
                const rate = weeklyRate(habits, completions, cat.id, last7);
                return (
                  <CategoryRow key={cat.id} category={cat} xp={xp} tier={tier.name} tierEmoji={tier.emoji} pct={pct} weekRate={rate} tk={tk} />
                );
              })}
            </div>

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider font-semibold" style={{ color: tk.textMuted }}>XP Gained · last {range} days</p>
              {categories.map((cat) => {
                const series = buildCategoryXPSeries(days, habits, completions, cat.id);
                const hasData = series.some((s) => s.xp > 0);
                return (
                  <div key={cat.id} className="rounded-xl p-3" style={tk.card}>
                    <div className="flex items-center gap-2 mb-2">
                      <CatIcon name={cat.iconName} size={14} style={{ color: cat.color }} />
                      <span className="text-xs font-semibold" style={{ color: cat.color }}>{cat.name}</span>
                      <span className="ml-auto text-xs" style={{ color: tk.textSec }}>{xpByCategory[cat.id] ?? 0} XP total</span>
                    </div>
                    {hasData ? (
                      <ResponsiveContainer width="100%" height={52}>
                        <AreaChart data={series} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id={`grad-${cat.id}`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor={cat.color} stopOpacity={0.45} />
                              <stop offset="95%" stopColor={cat.color} stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <Area type="monotone" dataKey="xp" stroke={cat.color} strokeWidth={2} fill={`url(#grad-${cat.id})`} dot={false} isAnimationActive={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-[52px] flex items-center justify-center">
                        <span className="text-xs" style={{ color: tk.textMuted }}>No data yet</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Graphs ── */}
      {tab === "graphs" && (
        <div className="px-4 space-y-6">
          <div className="rounded-2xl p-4 space-y-3" style={tk.card}>
            <p className="text-sm font-bold" style={{ color: tk.text }}>All Categories — Cumulative XP</p>
            <p className="text-xs" style={{ color: tk.textSec }}>Compare growth across all {categories.length} habits over {range} days</p>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={compareData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={tk.borderMid} />
                <XAxis dataKey="label" tick={{ fill: tk.textSec, fontSize: 10 }} tickLine={false} axisLine={false} interval={Math.floor(days.length / 4)} />
                <YAxis tick={{ fill: tk.textSec, fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: tk.surface, border: `1px solid ${tk.borderMid}`, borderRadius: 12 }} labelStyle={{ color: tk.textSec, fontSize: 11 }} itemStyle={{ fontSize: 12 }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                {categories.map((cat) => (
                  <Line key={cat.id} type="monotone" dataKey={cat.id} name={cat.name} stroke={cat.color} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider font-semibold mb-3" style={{ color: tk.textMuted }}>Individual Progression</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {categories.map((cat) => {
                const series = buildCategoryXPSeries(days, habits, completions, cat.id);
                const totalCatXP = series[series.length - 1]?.cumXP ?? 0;
                const hasData = series.some((s) => s.xp > 0);
                return <CategoryChart key={cat.id} category={cat} series={series} totalXP={totalCatXP} hasData={hasData} range={range} tk={tk} />;
              })}
            </div>
          </div>
        </div>
      )}

      {tab === "calendar" && <CalendarPage />}
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, color, tk }: { label: string; value: string; sub: string; color: string; tk: ReturnType<typeof getTheme> }) {
  return (
    <div className="rounded-xl p-3 space-y-1 relative overflow-hidden" style={tk.card}>
      <p className="text-[10px] uppercase tracking-wider" style={{ color: tk.textSec }}>{label}</p>
      <p className="text-xl font-extrabold" style={{ color }}>{value}</p>
      <p className="text-[10px]" style={{ color: tk.textSec }}>{sub}</p>
      <div className="absolute bottom-0 left-0 right-0 h-[2px]" style={{ background: `linear-gradient(90deg, ${color}, transparent)`, opacity: 0.5 }} />
    </div>
  );
}

function CategoryRow({ category, xp, tier, tierEmoji, pct, weekRate, tk }: {
  category: Category; xp: number; tier: string; tierEmoji: string; pct: number; weekRate: number; tk: ReturnType<typeof getTheme>;
}) {
  return (
    <div
      className="flex items-center gap-3 rounded-xl p-3"
      style={{ ...tk.card, borderLeft: `3px solid ${category.color}` }}
    >
      <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${category.color}22`, color: category.color }}>
        <CatIcon name={category.iconName} size={18} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <p className="text-sm font-semibold truncate" style={{ color: category.color }}>{category.name}</p>
          <p className="text-[10px] ml-2 flex-shrink-0" style={{ color: tk.textSec }}>{tierEmoji} {tier}</p>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: tk.borderMid }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: `linear-gradient(90deg, ${category.color}, ${category.accent})`, boxShadow: `0 0 6px ${category.color}60` }}
            initial={{ width: 0 }}
            animate={{ width: `${pct * 100}%` }}
            transition={{ type: "spring", stiffness: 60, damping: 15 }}
          />
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-xs font-bold" style={{ color: tk.text }}>{xp}</p>
        <p className="text-[10px]" style={{ color: tk.textSec }}>XP</p>
        <p className="text-[10px] mt-0.5" style={{ color: weekRate > 0.6 ? "#3ECFA0" : weekRate > 0.3 ? "#FFB347" : tk.textMuted }}>
          {Math.round(weekRate * 100)}% wk
        </p>
      </div>
    </div>
  );
}

function CategoryChart({ category, series, totalXP, hasData, range, tk }: {
  category: Category; series: ReturnType<typeof buildCategoryXPSeries>; totalXP: number; hasData: boolean; range: number; tk: ReturnType<typeof getTheme>;
}) {
  return (
    <div className="rounded-2xl p-4 space-y-2" style={{ ...tk.card, borderTop: `2px solid ${category.color}` }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CatIcon name={category.iconName} size={16} style={{ color: category.color }} />
          <p className="text-sm font-bold" style={{ color: category.color }}>{category.name}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-extrabold" style={{ color: tk.text }}>{totalXP}</p>
          <p className="text-[10px]" style={{ color: tk.textSec }}>XP · {range}d</p>
        </div>
      </div>

      {hasData ? (
        <ResponsiveContainer width="100%" height={140}>
          <AreaChart data={series} margin={{ top: 4, right: 0, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id={`fill-${category.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={category.color} stopOpacity={0.4} />
                <stop offset="95%" stopColor={category.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={tk.borderMid} vertical={false} />
            <XAxis dataKey="label" tick={{ fill: tk.textSec, fontSize: 9 }} tickLine={false} axisLine={false} interval={Math.floor(series.length / 3)} />
            <YAxis tick={{ fill: tk.textSec, fontSize: 9 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: tk.surface, border: `1px solid ${category.color}55`, borderRadius: 10, fontSize: 11 }} labelStyle={{ color: tk.textSec }} formatter={(val) => [`${val != null ? val : 0} XP`, "Earned"]} />
            <Area type="monotone" dataKey="cumXP" stroke={category.color} strokeWidth={2} fill={`url(#fill-${category.id})`} dot={false} activeDot={{ r: 4, fill: category.color }} isAnimationActive />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-[140px] flex items-center justify-center rounded-xl border border-dashed" style={{ borderColor: tk.borderMid }}>
          <p className="text-xs" style={{ color: tk.textMuted }}>Complete habits to see progress</p>
        </div>
      )}
    </div>
  );
}
