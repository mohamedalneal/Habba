"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Zap, Sun, Moon, Flame, CheckCheck, X } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  LineChart, Line, Legend,
} from "recharts";
import type { Category } from "@/lib/categories";
import { CatIcon } from "@/lib/categories";
import type { Habit } from "@/store/useHabitStore";
import { useHabitStore } from "@/store/useHabitStore";
import { useProgressStore } from "@/store/useProgressStore";
import { useCategoryStore } from "@/store/useCategoryStore";
import { useRewardStore } from "@/store/useRewardStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getTheme } from "@/lib/theme";
import type { ThemeTokens } from "@/lib/theme";
import { t, CAT_NAMES, type Lang } from "@/lib/i18n";
import { HabitCard } from "@/components/HabitCard";
import { BonusRoundModal } from "@/components/BonusRoundModal";
import { PrayerCard } from "@/components/PrayerCard";
import { RingProgress } from "@/components/RingProgress";
import { XP_PER_DIFFICULTY, getStreakMilestone, getTierForXP, TIERS } from "@/lib/xpLogic";
import { processDecay } from "@/lib/decayProcessor";
import { todayStr, isScheduledOn, weekKey } from "@/lib/scheduleLogic";
import { lastNDays, buildCompareData, weeklyRate, shortLabel } from "@/lib/chartData";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  playHabitComplete, playAllDone, playWin, playJackpot,
  playSlotStart, playSlotTick, playReelStop, getMuted, toggleMute,
  startAmbient, updateAmbientMute,
} from "@/lib/sounds";

export default function Dashboard() {
  const [welcomed, setWelcomed] = useState<boolean | null>(null);
  const { lang, theme } = useSettingsStore();
  const tk = getTheme(theme);

  useEffect(() => {
    setWelcomed(!!localStorage.getItem("welcomed"));
  }, []);

  function handleStart() {
    localStorage.setItem("welcomed", "1");
    startAmbient();
    setWelcomed(true);
  }

  if (welcomed === null) return null;
  if (!welcomed) return <WelcomeScreen onStart={handleStart} lang={lang} tk={tk} />;

  return <App onMount={startAmbient} />;
}

function App({ onMount }: { onMount?: () => void }) {
  const { habits, streaks, isCompleted, completeHabit, uncompleteHabit, completions } = useHabitStore();
  const { spinTickets, addSpinTicket, markBonusRoundUsed, hasBonusRoundUsed, claimTierUnlock } = useProgressStore();
  const { categories, xpByCategory, addXP, subtractXP } = useCategoryStore();
  const { lang, theme, setLang, setTheme } = useSettingsStore();
  const tk = getTheme(theme);

  const [bonusMilestone, setBonusMilestone] = useState<{ habitId: string; streak: number } | null>(null);
  const [recentSpin, setRecentSpin] = useState<string | null>(null);
  const [tierUp, setTierUp] = useState<{ categoryId: string; tierName: string } | null>(null);
  const [slotOpen, setSlotOpen] = useState(false);
  const today = todayStr();
  const [slotPlayedToday, setSlotPlayedToday] = useState(() =>
    typeof window !== "undefined" && localStorage.getItem("slotPlayedDate") === today
  );

  useEffect(() => {
    processDecay();
    // For returning users: audio context may be suspended until first tap
    const resume = () => { onMount?.(); document.removeEventListener("touchstart", resume); document.removeEventListener("click", resume); };
    document.addEventListener("touchstart", resume, { once: true });
    document.addEventListener("click", resume, { once: true });
  }, []);

  const todayHabits = habits.filter((h) => {
    if (h.schedule.type === "daily") return true;
    if (h.schedule.type === "weekdays") return isScheduledOn(h.schedule, today);
    if (h.schedule.type === "weekly") {
      const wk = weekKey(today);
      const done = completions.filter((c) => c.habitId === h.id && weekKey(c.date) === wk).length;
      return done < h.schedule.count;
    }
    return true;
  });

  function handleToggle(habitId: string) {
    const habit = habits.find((h) => h.id === habitId);
    if (!habit) return;
    const xpGain = XP_PER_DIFFICULTY[habit.difficulty];
    const done = isCompleted(habitId, today);

    if (done) {
      uncompleteHabit(habitId, today);
      subtractXP(habit.categoryId, xpGain);
      return;
    }

    const { leveledUp, newTierIndex } = addXP(habit.categoryId, xpGain);
    const cat = categories.find((c) => c.id === habit.categoryId);
    const catColor = cat?.color ?? "#007AFF";

    addSpinTicket({ source: "habit", categoryId: habit.categoryId });
    setRecentSpin(habitId);
    completeHabit(habitId, today, true);
    playHabitComplete();

    confetti({
      particleCount: 55, spread: 60, origin: { y: 0.55 },
      colors: [catColor, "#ffffff", catColor], startVelocity: 32, ticks: 140,
    });

    if (leveledUp) {
      const claimed = claimTierUnlock(habit.categoryId, newTierIndex);
      if (claimed) {
        addSpinTicket({ isBonus: true, source: "tier-unlock", categoryId: habit.categoryId });
        setTierUp({ categoryId: habit.categoryId, tierName: TIERS[newTierIndex].name });
      }
    }

    const newStreak = (streaks[habitId] ?? 0) + 1;
    const milestone = getStreakMilestone(newStreak);
    const key = `${habitId}:${milestone}`;
    if (milestone && !hasBonusRoundUsed(key)) setBonusMilestone({ habitId, streak: milestone });
  }

  function handleBonusClaim() {
    if (!bonusMilestone) return;
    const habit = habits.find((h) => h.id === bonusMilestone.habitId);
    addSpinTicket({ isBonus: true, source: "streak", categoryId: habit?.categoryId });
    markBonusRoundUsed(`${bonusMilestone.habitId}:${bonusMilestone.streak}`);
    setBonusMilestone(null);
  }

  const completedToday = todayHabits.filter((h) => isCompleted(h.id, today)).length;
  const totalXP = Object.values(xpByCategory).reduce((a, b) => a + Math.max(0, b), 0);
  const totalTier = getTierForXP(totalXP);
  const dailyPct = todayHabits.length > 0 ? completedToday / todayHabits.length : 0;
  const bestStreak = Object.values(streaks).length > 0
    ? Math.max(0, ...Object.values(streaks).map((v) => v ?? 0))
    : 0;
  const level = Math.floor(totalXP / 100) + 1;

  const last7 = useMemo(() => lastNDays(7), []);
  const weeklyDone = completions.filter((c) => last7.includes(c.date)).length;
  const weeklyPossible = habits.length * 7;
  const weeklyPct = weeklyPossible > 0 ? Math.min(1, weeklyDone / weeklyPossible) : 0;
  const compareData = useMemo(
    () => buildCompareData(last7, habits, completions, categories),
    [last7, habits, completions, categories]
  );

  // Per-day completion data for the bar chart
  const dayChartData = useMemo(() => last7.map((date) => {
    const scheduled = habits.filter((h) => {
      if (h.schedule.type === "daily") return true;
      if (h.schedule.type === "weekdays") return isScheduledOn(h.schedule, date);
      return true;
    });
    const done = completions.filter((c) => c.date === date && scheduled.some((h) => h.id === c.habitId)).length;
    const pct = scheduled.length > 0 ? Math.round((done / scheduled.length) * 100) : 0;
    return { label: shortLabel(date), done, total: scheduled.length, pct };
  }), [last7, habits, completions]);

  return (
    <div className="pb-28 relative">
      {/* Ambient background glow */}
      {theme === "dark" && (
        <div className="fixed inset-0 pointer-events-none z-0" style={{
          background: `radial-gradient(ellipse 70% 35% at 90% 0%, ${tk.accent}12 0%, transparent 60%),
                       radial-gradient(ellipse 55% 30% at 5% 88%, ${tk.accent2}0E 0%, transparent 55%)`,
        }} />
      )}

      {/* ── Header ── */}
      <div className="relative z-10 px-4 pt-6 pb-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: tk.textSec }}>
              {new Date().toLocaleDateString(lang === "ar" ? "ar-SA" : "en-US", { weekday: "long", month: "long", day: "numeric" })}
            </p>
            <h1 className="text-[22px] font-extrabold leading-tight tracking-tight" style={{ color: tk.text }}>
              {t(lang, "today")}
            </h1>
            <p className="text-[13px] mt-0.5" style={{ color: tk.textSec }}>
              {completedToday} {t(lang, "habitsCenter")} {t(lang, "doneCenter")}
            </p>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => setLang(lang === "en" ? "ar" : "en")}
              className="flex items-center rounded-full overflow-hidden text-[11px] font-black border"
              style={{ background: tk.surface2, borderColor: tk.borderMid }}
            >
              <span className="px-2.5 py-1.5 transition-all" style={{ background: lang === "en" ? tk.accent : "transparent", color: lang === "en" ? "#fff" : tk.textSec }}>EN</span>
              <span className="px-2.5 py-1.5 transition-all" style={{ background: lang === "ar" ? tk.accent : "transparent", color: lang === "ar" ? "#fff" : tk.textSec }}>AR</span>
            </button>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="w-8 h-8 rounded-full flex items-center justify-center border"
              style={{ background: tk.surface2, borderColor: tk.borderMid }}
            >
              {theme === "dark" ? <Sun size={14} style={{ color: tk.accent }} /> : <Moon size={14} className="text-indigo-500" />}
            </button>
            <MuteButton tk={tk} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full" style={{ background: `${totalTier.color}18`, border: `1px solid ${totalTier.color}35` }}>
            <p className="text-[13px] font-black leading-none" style={{ color: totalTier.color }}>{level}</p>
            <p className="text-[11px] font-semibold" style={{ color: totalTier.color }}>{totalTier.emoji} {totalTier.name}</p>
          </div>
        </div>
      </div>

      {/* ── Domain hub ── */}
      <div className="relative z-10">
        <DomainHub
          categories={categories}
          xpByCategory={xpByCategory}
          todayHabits={todayHabits}
          isCompleted={isCompleted}
          today={today}
          completedToday={completedToday}
          dailyPct={dailyPct}
          lang={lang}
          tk={tk}
          slotPlayedToday={slotPlayedToday}
          onSlotOpen={() => setSlotOpen(true)}
        />
      </div>

      {/* ── Daily progress bar ── */}
      <div className="relative z-10 px-4 mb-2">
        <div className="flex justify-between items-baseline mb-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: tk.textMuted }}>Daily</p>
          <p className="text-[11px] font-bold" style={{ color: tk.textSec }}>{Math.round(dailyPct * 100)}%</p>
        </div>
        <div className="h-[5px] rounded-full overflow-hidden" style={{ background: tk.surface2 }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: `linear-gradient(90deg, ${tk.accent}, ${tk.accent2})`, boxShadow: `0 0 8px ${tk.accent}50` }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.round(dailyPct * 100)}%` }}
            transition={{ type: "spring", stiffness: 50, damping: 15 }}
          />
        </div>
      </div>

      {/* ── Weekly progress bar ── */}
      <div className="relative z-10 px-4 mb-4">
        <div className="flex justify-between items-baseline mb-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: tk.textMuted }}>This week</p>
          <p className="text-[11px] font-bold" style={{ color: tk.textSec }}>{Math.round(weeklyPct * 100)}%</p>
        </div>
        <div className="h-[3px] rounded-full overflow-hidden" style={{ background: tk.surface2 }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: `linear-gradient(90deg, ${tk.accent2}, #3ECFA0)`, boxShadow: `0 0 6px ${tk.accent2}50` }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.round(weeklyPct * 100)}%` }}
            transition={{ type: "spring", stiffness: 50, damping: 15 }}
          />
        </div>
      </div>

      {/* ── Stats row — 2 neutral chips ── */}
      <div className="relative z-10 grid grid-cols-2 gap-2 px-4 mb-4">
        <NeutralChip value={`${bestStreak}d`} label={t(lang, "dayStreak")} icon="flame" tk={tk} />
        <NeutralChip value={`${completedToday}/${todayHabits.length}`} label={t(lang, "habitsDone")} icon="check" tk={tk} />
      </div>

      {/* ── Week journal ── */}
      <WeekJournal habits={habits} completions={completions} last7={last7} tk={tk} />

      {/* ── Spin CTA ── */}
      {spinTickets.length > 0 && (
        <motion.div className="relative z-10 px-4 mb-4" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
          <Link
            href="/wheel"
            className="flex items-center justify-center gap-2 w-full py-4 font-black text-sm uppercase tracking-widest text-white transition-all active:scale-[0.97]"
            style={{ borderRadius: 999, background: `linear-gradient(90deg, ${tk.accent}, ${tk.accent2})`, boxShadow: `0 0 24px ${tk.accent}44`, letterSpacing: "0.12em" }}
          >
            🎰 {t(lang, "spinWheel")}
            <span className="rounded-full px-2 py-0.5 text-xs font-black" style={{ background: "rgba(255,255,255,0.25)", color: "#fff" }}>{spinTickets.length}</span>
          </Link>
        </motion.div>
      )}

      {/* ── Today's tasks strip ── */}
      {todayHabits.length > 0 && (
        <div className="relative z-10">
          <TodayStrip
            todayHabits={todayHabits}
            isCompleted={isCompleted}
            today={today}
            categories={categories}
            onToggle={handleToggle}
            tk={tk}
          />
        </div>
      )}

      {/* ── Category cards ── */}
      <div className="relative z-10 px-4 space-y-2">
        {habits.length === 0 ? (
          <div className="text-center py-12 space-y-3">
            <div className="text-5xl">📋</div>
            <p className="text-sm" style={{ color: tk.textSec }}>{t(lang, "noHabits")}</p>
            <Link href="/habits" className="inline-block px-4 py-2 rounded-xl text-sm font-medium" style={{ background: tk.surface2, color: tk.text }}>
              {t(lang, "addFirst")}
            </Link>
          </div>
        ) : (
          categories.map((cat) => {
            const allCatHabits = habits.filter((h) => h.categoryId === cat.id);
            const rate = weeklyRate(allCatHabits, completions, cat.id, last7);
            return (
              <CategoryWeekCard
                key={cat.id}
                category={cat}
                habits={allCatHabits}
                todayHabits={todayHabits.filter((h) => h.categoryId === cat.id)}
                weekRate={rate}
                today={today}
                streaks={streaks}
                isCompleted={isCompleted}
                recentSpin={recentSpin}
                onToggle={handleToggle}
                lang={lang}
                tk={tk}
              />
            );
          })
        )}
      </div>

      {/* ── Embedded progress chart ── */}
      {habits.length > 0 && categories.length > 0 && (
        <div className="relative z-10 px-4 mt-4">
          <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: tk.textMuted }}>XP Growth · 7 days</p>
          <div className="rounded-2xl p-4" style={tk.card}>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={compareData} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={tk.borderMid} />
                <XAxis dataKey="label" tick={{ fill: tk.textSec, fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: tk.textSec, fontSize: 9 }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ background: tk.surface, border: `1px solid ${tk.borderMid}`, borderRadius: 10, fontSize: 11 }}
                  labelStyle={{ color: tk.textSec }}
                />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10, paddingTop: 6 }} />
                {categories.map((cat) => (
                  <Line key={cat.id} type="monotone" dataKey={cat.id} name={cat.name} stroke={cat.color} strokeWidth={1.5} dot={false} isAnimationActive={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ── Daily completion bar chart ── */}
      {habits.length > 0 && (
        <div className="relative z-10 px-4 mt-4">
          <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: tk.textMuted }}>Daily Completion · 7 days</p>
          <div className="rounded-2xl p-4" style={tk.card}>
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={dayChartData} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={tk.borderMid} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: tk.textSec, fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: tk.textSec, fontSize: 9 }} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" />
                <Tooltip
                  contentStyle={{ background: tk.surface, border: `1px solid ${tk.borderMid}`, borderRadius: 10, fontSize: 11 }}
                  labelStyle={{ color: tk.textSec }}
                  formatter={(val, _name, props) => [
                    `${val ?? 0}% (${(props.payload as { done: number; total: number }).done}/${(props.payload as { done: number; total: number }).total})`,
                    "Completed",
                  ]}
                />
                <Bar dataKey="pct" radius={[4, 4, 0, 0]} maxBarSize={32}
                  fill="url(#barGrad)"
                />
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={tk.accent} stopOpacity={0.9} />
                    <stop offset="100%" stopColor={tk.accent2} stopOpacity={0.7} />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ── Prayer card ── */}
      <div className="relative z-10 px-4 mt-4">
        <PrayerCard />
      </div>

      <BonusRoundModal
        milestone={bonusMilestone?.streak ?? null}
        onClose={() => setBonusMilestone(null)}
        onClaim={handleBonusClaim}
      />

      {tierUp && (
        <TierUnlockModal
          categoryName={categories.find((c) => c.id === tierUp.categoryId)?.name ?? ""}
          color={categories.find((c) => c.id === tierUp.categoryId)?.color ?? "#facc15"}
          tierName={tierUp.tierName}
          onClose={() => setTierUp(null)}
        />
      )}

      <DailySlotModal
        open={slotOpen}
        onClose={() => setSlotOpen(false)}
        onSpun={() => { localStorage.setItem("slotPlayedDate", today); setSlotPlayedToday(true); }}
      />
    </div>
  );
}

// ── Welcome screen ────────────────────────────────────────────────────────────

function OrganicWave() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let frame = 0;
    let raf: number;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    function draw() {
      const W = canvas.width;
      const H = canvas.height;
      const t = frame * 0.009;
      const s = (sp: number, ph = 0) => Math.sin(t * sp + ph);
      const c = (sp: number, ph = 0) => Math.cos(t * sp + ph);

      // ── Background ──
      ctx.fillStyle = "#070112";
      ctx.fillRect(0, 0, W, H);

      // Animated control offsets (each on its own slow cycle)
      const a1 = s(0.55, 0.0), a2 = c(0.62, 1.2), a3 = s(0.48, 2.5), a4 = c(0.57, 0.8);

      // The crest: the bright pink meeting point of both wave faces
      const cx = W * (0.53 + 0.05 * s(0.50));
      const cy = H * (0.44 + 0.06 * c(0.43));

      // ── UPPER-LEFT WAVE FACE ──────────────────────────────────────────────
      // Visualise it as the lit face of a dune/hill sweeping from the left.
      // Ridge (outer/top edge of the lit face) arcs from left → up high → down to crest.
      // Base  (inner/bottom edge) is a shallower parallel arc → back to crest.
      const ulRx = -W * 0.18, ulRy = H * (0.52 + 0.04 * s(0.38));
      const ulBx = -W * 0.18, ulBy = H * (0.76 + 0.03 * s(0.32, 1));

      ctx.save();
      ctx.beginPath();
      // Ridge: left → high arch → crest
      ctx.moveTo(ulRx, ulRy);
      ctx.bezierCurveTo(
        W * (0.02 + 0.025 * a1), H * (0.17 + 0.03 * a2),
        W * (0.26 + 0.02  * a3), H * (0.08 + 0.03 * a4),
        W * (0.39 + 0.02  * a2), H * (0.21 + 0.03 * a1)
      );
      ctx.bezierCurveTo(
        W * (0.45 + 0.015 * a4), H * (0.31 + 0.025 * a3),
        W * (0.50 + 0.01  * a1), H * (0.38 + 0.02  * a2),
        cx, cy
      );
      // Base: crest → lower shallower arc → back to left
      ctx.bezierCurveTo(
        W * (0.45 + 0.015 * a3), H * (0.54 + 0.03 * a4),
        W * (0.27 + 0.02  * a2), H * (0.61 + 0.025 * a1),
        W * (0.07 + 0.02  * a4), H * (0.68 + 0.02  * a3)
      );
      ctx.bezierCurveTo(
        W * (-0.04 + 0.01 * a1), H * (0.73 + 0.02 * a2),
        ulBx + W * 0.04, ulBy,
        ulBx, ulBy
      );
      ctx.closePath();

      const ulFill = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.72);
      ulFill.addColorStop(0,    "rgba(210, 18, 80,  0.50)");
      ulFill.addColorStop(0.10, "rgba(180, 10, 68,  0.36)");
      ulFill.addColorStop(0.28, "rgba(120, 26, 118, 0.22)");
      ulFill.addColorStop(0.52, "rgba(62,  28, 120, 0.12)");
      ulFill.addColorStop(0.78, "rgba(28,  12, 72,  0.05)");
      ulFill.addColorStop(1,    "rgba(8,   3,  28,  0)");
      ctx.fillStyle = ulFill;
      ctx.fill();
      ctx.restore();

      // Ridge highlight — specular edge along the upper-left crest line
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ulRx, ulRy);
      ctx.bezierCurveTo(
        W * (0.02 + 0.025 * a1), H * (0.17 + 0.03 * a2),
        W * (0.26 + 0.02  * a3), H * (0.08 + 0.03 * a4),
        W * (0.39 + 0.02  * a2), H * (0.21 + 0.03 * a1)
      );
      ctx.bezierCurveTo(
        W * (0.45 + 0.015 * a4), H * (0.31 + 0.025 * a3),
        W * (0.50 + 0.01  * a1), H * (0.38 + 0.02  * a2),
        cx, cy
      );
      const rg1 = ctx.createLinearGradient(ulRx, ulRy, cx, cy);
      rg1.addColorStop(0,   "rgba(100, 72, 170, 0.10)");
      rg1.addColorStop(0.6, "rgba(165, 95, 200, 0.18)");
      rg1.addColorStop(1,   "rgba(230, 45, 110,  0.38)");
      ctx.strokeStyle = rg1;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // ── LOWER-RIGHT WAVE FACE ─────────────────────────────────────────────
      // The mirror dune: crest fans out to the lower-right.
      const lrRx = W * 1.18, lrRy = H * (0.50 + 0.03 * a2);
      const lrBx = W * 1.18, lrBy = H * (0.70 + 0.03 * a1);

      ctx.save();
      ctx.beginPath();
      // Ridge: crest → sweeps right
      ctx.moveTo(cx, cy);
      ctx.bezierCurveTo(
        W * (0.60 + 0.015 * a2), H * (0.50 + 0.025 * a1),
        W * (0.73 + 0.02  * a4), H * (0.56 + 0.03  * a3),
        lrRx, lrRy
      );
      // Base: right edge → shallower arc back to near-crest
      ctx.lineTo(lrBx, lrBy);
      ctx.bezierCurveTo(
        W * (0.79 + 0.02 * a3), H * (0.75 + 0.03 * a4),
        W * (0.63 + 0.015 * a2), H * (0.67 + 0.025 * a1),
        cx + W * 0.01, cy + H * 0.022
      );
      ctx.closePath();

      const lrFill = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.72);
      lrFill.addColorStop(0,    "rgba(255, 22, 96,  0.92)");
      lrFill.addColorStop(0.07, "rgba(225, 12, 82,  0.72)");
      lrFill.addColorStop(0.20, "rgba(160, 32, 132, 0.48)");
      lrFill.addColorStop(0.42, "rgba(82,  34, 142, 0.26)");
      lrFill.addColorStop(0.68, "rgba(38,  18, 95,  0.10)");
      lrFill.addColorStop(1,    "rgba(8,   3,  28,  0)");
      ctx.fillStyle = lrFill;
      ctx.fill();
      ctx.restore();

      // Ridge highlight — lower-right crest edge
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.bezierCurveTo(
        W * (0.60 + 0.015 * a2), H * (0.50 + 0.025 * a1),
        W * (0.73 + 0.02  * a4), H * (0.56 + 0.03  * a3),
        lrRx, lrRy
      );
      const rg2 = ctx.createLinearGradient(cx, cy, lrRx, lrRy);
      rg2.addColorStop(0,   "rgba(230, 45, 110,  0.38)");
      rg2.addColorStop(0.45, "rgba(155, 88, 200, 0.18)");
      rg2.addColorStop(1,   "rgba(80,  60,  148, 0.08)");
      ctx.strokeStyle = rg2;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // ── ATMOSPHERE ────────────────────────────────────────────────────────
      // Lavender haze where the upper-left wave originates
      const atm1 = ctx.createRadialGradient(W * 0.08, H * 0.12, 0, W * 0.08, H * 0.12, W * 0.52);
      atm1.addColorStop(0, "rgba(90, 58, 170, 0.24)");
      atm1.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = atm1;
      ctx.fillRect(0, 0, W, H);

      // Lavender haze lower-right (where the wave exits)
      const atm2 = ctx.createRadialGradient(W * 0.9, H * 0.82, 0, W * 0.9, H * 0.82, W * 0.48);
      atm2.addColorStop(0, "rgba(55, 38, 115, 0.20)");
      atm2.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = atm2;
      ctx.fillRect(0, 0, W, H);

      // ── VIGNETTE ─────────────────────────────────────────────────────────
      const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.16, W / 2, H / 2, H * 0.90);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(4,1,12,0.88)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      frame++;
      raf = requestAnimationFrame(draw);
    }

    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
    />
  );
}

function WelcomeScreen({ onStart, lang }: { onStart: () => void; lang: Lang; tk: ThemeTokens }) {
  return (
    <motion.div
      className="fixed inset-0 flex flex-col items-center justify-center px-8 text-center z-50 overflow-hidden"
      style={{ background: "#090414" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1 }}
    >
      {/* Living organism canvas background */}
      <OrganicWave />

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.8, ease: "easeOut" }}
        className="relative z-10 mb-10"
      >
        <p
          className="select-none leading-none"
          style={{
            fontFamily: "var(--font-nunito), var(--font-geist), sans-serif",
            fontSize: 76,
            fontWeight: 800,
            letterSpacing: "-0.03em",
            color: "#EAE8FF",
            textShadow: "0 0 60px rgba(255,18,100,0.20), 0 0 120px rgba(180,120,255,0.12)",
          }}
        >
          habba
        </p>
      </motion.div>

      {/* Tagline */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.65, duration: 0.6 }}
        className="relative z-10 mb-16 max-w-xs"
      >
        <p className="text-base font-medium leading-snug" style={{ color: "#C8C4E8" }}>
          {t(lang, "welcomeHeadline1")}<br />{t(lang, "welcomeHeadline2")}
        </p>
      </motion.div>

      {/* CTA */}
      <motion.button
        onClick={onStart}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.85, duration: 0.5 }}
        whileTap={{ scale: 0.96 }}
        className="relative z-10 w-full max-w-xs py-4 rounded-full font-black text-white text-sm uppercase tracking-widest"
        style={{
          background: "linear-gradient(135deg, #FF1264 0%, #5B8DEF 100%)",
          boxShadow: "0 0 40px rgba(255,18,100,0.35), 0 8px 32px rgba(0,0,0,0.5)",
          letterSpacing: "0.14em",
        }}
      >
        Build your system
      </motion.button>
    </motion.div>
  );
}

// ── Domain hub ────────────────────────────────────────────────────────────────

function DomainHub({
  categories, xpByCategory, todayHabits, isCompleted, today, completedToday, dailyPct, lang, tk, slotPlayedToday, onSlotOpen,
}: {
  categories: Category[];
  xpByCategory: Record<string, number>;
  todayHabits: Habit[];
  isCompleted: (id: string, date: string) => boolean;
  today: string;
  completedToday: number;
  dailyPct: number;
  lang: Lang;
  tk: ThemeTokens;
  slotPlayedToday: boolean;
  onSlotOpen: () => void;
}) {
  const W = 288;
  const orbitR = 88;
  const cx = W / 2;
  const cy = W / 2;
  const ringSize = 58;
  const centerSize = 82;
  const n = categories.length;
  const isAllDone = dailyPct === 1 && todayHabits.length > 0;

  return (
    <div className="flex flex-col items-center py-2">
      <AnimatePresence mode="wait">
        {isAllDone ? (
          <motion.div
            key="complete"
            initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}
            transition={{ type: "spring", damping: 16, stiffness: 120 }}
            onAnimationStart={() => playAllDone()}
            className="flex flex-col items-center gap-3 py-4"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", damping: 12, stiffness: 100, delay: 0.1 }}
              className="rounded-full flex items-center justify-center"
              style={{ width: 160, height: 160, background: "transparent", border: "3px solid #3ECFA0", boxShadow: "0 0 40px #3ECFA044, inset 0 0 40px #3ECFA010" }}
            >
              <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
                <path d="M14 38L28 52L58 22" stroke="#3ECFA0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="flex flex-col items-center gap-1">
              <p className="text-2xl font-extrabold tracking-tight" style={{ color: "#3ECFA0" }}>Complete</p>
              <p className="text-sm" style={{ color: tk.textSec }}>You did good today</p>
            </motion.div>
            {!slotPlayedToday && (
              <motion.button
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                onClick={onSlotOpen}
                className="px-8 py-3 font-black text-sm uppercase tracking-widest text-white transition-all active:scale-95"
                style={{ borderRadius: 999, background: `linear-gradient(90deg, #3ECFA0, ${tk.accent2})`, boxShadow: "0 0 20px #3ECFA044" }}
              >
                🎰 Play Daily Slot
              </motion.button>
            )}
          </motion.div>
        ) : (
          <motion.div key="normal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <div className="relative" style={{ width: W, height: W }}>
              <svg className="absolute inset-0 pointer-events-none" width={W} height={W}>
                {categories.map((cat, i) => {
                  const a = (-90 + i * (360 / n)) * (Math.PI / 180);
                  return (
                    <line key={cat.id} x1={cx} y1={cy}
                      x2={cx + orbitR * Math.cos(a)} y2={cy + orbitR * Math.sin(a)}
                      stroke={`${cat.color}18`} strokeWidth={1} strokeDasharray="3 5"
                    />
                  );
                })}
              </svg>
              {categories.map((cat, i) => {
                const a = (-90 + i * (360 / n)) * (Math.PI / 180);
                const x = cx + orbitR * Math.cos(a);
                const y = cy + orbitR * Math.sin(a);
                const catHabits = todayHabits.filter((h) => h.categoryId === cat.id);
                const catDone = catHabits.filter((h) => isCompleted(h.id, today)).length;
                const catTotal = catHabits.length;
                const pct = catTotal > 0 ? catDone / catTotal : 0;
                const hasHabits = catTotal > 0;
                const drifts = [
                  { x: [0, 3, -2, 1, -3, 0], y: [0, -2, 3, -1, 2, 0], dur: 7.0 },
                  { x: [0, -2, 4, -3, 1, 0], y: [0, 3, -1, 2, -3, 0], dur: 8.5 },
                  { x: [0, 2, -3, 4, -1, 0], y: [0, -3, 1, -2, 3, 0], dur: 6.5 },
                  { x: [0, -3, 1, -2, 3, 0], y: [0, 2, -3, 1, -1, 0], dur: 9.0 },
                  { x: [0, 1, -4, 2, -2, 0], y: [0, -1, 2, -3, 1, 0], dur: 7.5 },
                  { x: [0, -1, 3, -1, 2, 0], y: [0, 3, -2, 3, -1, 0], dur: 8.0 },
                  { x: [0, 4, -1, 3, -2, 0], y: [0, -2, 4, -1, 2, 0], dur: 6.0 },
                ];
                const drift = drifts[i % drifts.length];
                const displayName = CAT_NAMES[cat.id]?.[lang] ?? cat.name;
                return (
                  <motion.div
                    key={cat.id}
                    className="absolute flex flex-col items-center gap-0.5"
                    style={{ left: x - ringSize / 2, top: y - ringSize / 2 }}
                    animate={{
                      x: drift.x,
                      y: drift.y,
                      scale: [1, 1.22, 0.91, 1.13, 0.97, 1],
                    }}
                    transition={{
                      x: { duration: drift.dur, repeat: Infinity, ease: "easeInOut", delay: i * 0.5 },
                      y: { duration: drift.dur, repeat: Infinity, ease: "easeInOut", delay: i * 0.5 },
                      scale: {
                        duration: 0.52,
                        repeat: Infinity,
                        repeatDelay: 0.85,
                        ease: "easeOut",
                        delay: i * 0.13,
                        times: [0, 0.14, 0.30, 0.50, 0.76, 1],
                      },
                    }}
                  >
                    <RingProgress pct={pct} color={cat.color} size={ringSize} strokeWidth={4} trackColor={tk.surface2}>
                      <CatIcon name={cat.iconName} size={20} style={{ color: hasHabits ? cat.color : `${cat.color}55` }} strokeWidth={hasHabits ? 2 : 1.5} />
                    </RingProgress>
                    <p className="text-[9px] font-bold uppercase tracking-wide leading-none text-center"
                      style={{ color: hasHabits ? cat.color : `${cat.color}55`, maxWidth: ringSize + 12 }}>
                      {displayName.slice(0, 7)}
                    </p>
                  </motion.div>
                );
              })}
              <div className="absolute" style={{ left: cx - centerSize / 2, top: cy - centerSize / 2 }}>
                <RingProgress pct={dailyPct} color={tk.accent} size={centerSize} strokeWidth={5} trackColor={tk.borderMid}>
                  <div className="flex flex-col items-center leading-none gap-0.5">
                    <p className="text-xl font-black" style={{ color: tk.text }}>{completedToday}</p>
                    <p className="text-[8px] uppercase tracking-widest font-semibold" style={{ color: tk.textSec }}>{t(lang, "habitsCenter")}</p>
                    <p className="text-[8px] uppercase tracking-widest" style={{ color: tk.textMuted }}>{t(lang, "doneCenter")}</p>
                  </div>
                </RingProgress>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Week journal ──────────────────────────────────────────────────────────────

function WeekJournal({
  habits, completions, last7, tk,
}: {
  habits: Habit[];
  completions: { habitId: string; date: string }[];
  last7: string[];
  tk: ThemeTokens;
}) {
  const today = todayStr();
  const days = last7.map((date) => {
    const scheduled = habits.filter((h) => {
      if (h.schedule.type === "daily") return true;
      if (h.schedule.type === "weekdays") return isScheduledOn(h.schedule, date);
      return true;
    });
    const done = completions.filter((c) => c.date === date && scheduled.some((h) => h.id === c.habitId)).length;
    const pct = scheduled.length > 0 ? done / scheduled.length : null;
    const isToday = date === today;
    const isPast = date < today;
    const label = new Date(date + "T00:00:00").toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
    return { date, pct, isToday, isPast, label, done, total: scheduled.length };
  });

  return (
    <div className="relative z-10 px-4 mb-4">
      <p className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: tk.textMuted }}>My Journal</p>
      <div className="flex gap-2 justify-between">
        {days.map(({ date, pct, isToday, isPast, label, done, total }) => {
          const allDone = pct !== null && pct >= 1;
          const partial = pct !== null && pct > 0 && pct < 1;
          const missed = isPast && (pct === null || pct === 0);

          return (
            <div key={date} className="flex flex-col items-center gap-1.5 flex-1">
              <span className="text-[9px] font-bold tracking-wider" style={{ color: isToday ? tk.text : tk.textMuted }}>
                {label}
              </span>
              <div
                className="flex items-center justify-center"
                style={{
                  width: 36, height: 36, borderRadius: "50%",
                  background: allDone ? "#3ECFA0" : partial ? "transparent" : "transparent",
                  border: allDone
                    ? "none"
                    : partial
                    ? "2px solid #FFB347"
                    : `2px solid ${isToday ? tk.borderMid : missed ? tk.borderMid : tk.borderMid}`,
                  boxShadow: allDone ? "0 0 10px #3ECFA055" : isToday ? `0 0 8px ${tk.accent}22` : "none",
                  opacity: !isToday && missed ? 0.35 : 1,
                }}
              >
                {allDone ? (
                  <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
                    <path d="M1.5 6L5.5 10L14.5 1.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : partial ? (
                  <span className="text-[10px] font-bold" style={{ color: "#FFB347" }}>{done}</span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Today strip ───────────────────────────────────────────────────────────────

function TodayStrip({
  todayHabits, isCompleted, today, categories, onToggle, tk,
}: {
  todayHabits: Habit[];
  isCompleted: (id: string, date: string) => boolean;
  today: string;
  categories: Category[];
  onToggle: (id: string) => void;
  tk: ThemeTokens;
}) {
  const pending = todayHabits.filter((h) => !isCompleted(h.id, today));

  if (todayHabits.length === 0) return null;

  return (
    <div className="mb-4">
      <p className="px-4 text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: tk.textMuted }}>
        Today · {pending.length} left
      </p>
      <div className="grid grid-cols-3 gap-2 px-4">
        <AnimatePresence>
          {pending.map((habit) => {
            const cat = categories.find((c) => c.id === habit.categoryId);
            const color = cat?.color ?? "#8E8E93";
            return (
              <motion.button
                key={habit.id}
                layout
                onClick={() => onToggle(habit.id)}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ scale: 1.35, opacity: 0 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="relative flex flex-col items-center gap-2 py-4 px-2 rounded-2xl active:scale-95"
                style={{ ...tk.card, border: `1px solid ${color}30` }}
                whileTap={{ scale: 0.93 }}
              >
                {/* Ripple hint */}
                <div className="absolute inset-0 rounded-2xl" style={{ background: `radial-gradient(circle at center, ${color}08 0%, transparent 70%)` }} />
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}20` }}>
                  <CatIcon name={habit.iconName} size={18} style={{ color }} />
                </div>
                <span className="text-[11px] font-semibold text-center leading-tight line-clamp-2 w-full" style={{ color: tk.text }}>
                  {habit.name}
                </span>
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full" style={{ background: color }} />
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>

      {pending.length === 0 && todayHabits.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-4 py-3 text-center">
          <p className="text-sm font-semibold" style={{ color: "#3ECFA0" }}>All done for today 🎉</p>
        </motion.div>
      )}

      <div className="px-4 mt-3">
        <div style={{ borderRadius: 999, padding: 1, background: `linear-gradient(90deg, ${tk.accent}, ${tk.accent2})` }}>
          <Link
            href="/habits"
            className="flex items-center justify-center gap-2 w-full py-3.5 font-bold text-sm uppercase tracking-widest transition-all"
            style={{ borderRadius: 999, background: tk.bg, color: tk.accent, letterSpacing: "0.12em" }}
          >
            <span className="font-light text-lg leading-none">+</span>
            <span>Add Habit</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

// ── Neutral chip ──────────────────────────────────────────────────────────────

function NeutralChip({ value, label, icon, tk }: { value: string; label: string; icon: "flame" | "check"; tk: ThemeTokens }) {
  return (
    <div className="rounded-xl p-3 flex items-center gap-3 relative overflow-hidden" style={{ ...tk.card, border: `1px solid ${tk.borderMid}` }}>
      <div style={{ color: tk.textSec }}>
        {icon === "flame" ? <Flame size={18} strokeWidth={1.5} /> : <CheckCheck size={18} strokeWidth={1.5} />}
      </div>
      <div>
        <p className="text-[16px] font-black leading-none" style={{ color: tk.text }}>{value}</p>
        <p className="text-[9px] font-bold uppercase tracking-widest mt-1" style={{ color: tk.textSec }}>{label}</p>
      </div>
    </div>
  );
}

// ── Mute button ───────────────────────────────────────────────────────────────

function MuteButton({ tk }: { tk: ThemeTokens }) {
  const [muted, setMutedState] = useState(getMuted);
  return (
    <button
      onClick={() => { const next = toggleMute(); setMutedState(next); updateAmbientMute(); }}
      className="w-8 h-8 rounded-full flex items-center justify-center border text-base"
      style={{ background: tk.surface2, borderColor: tk.borderMid }}
      title={muted ? "Unmute" : "Mute"}
    >
      {muted ? "🔇" : "🔊"}
    </button>
  );
}

// ── Category week card ────────────────────────────────────────────────────────

function CategoryWeekCard({
  category, habits, todayHabits, weekRate: rate, today, streaks, isCompleted, recentSpin, onToggle, lang, tk,
}: {
  category: Category;
  habits: Habit[];
  todayHabits: Habit[];
  weekRate: number;
  today: string;
  streaks: Record<string, number>;
  isCompleted: (id: string, date: string) => boolean;
  recentSpin: string | null;
  onToggle: (id: string) => void;
  lang: Lang;
  tk: ThemeTokens;
}) {
  const [open, setOpen] = useState(false);
  const hasHabits = habits.length > 0;
  const displayName = CAT_NAMES[category.id]?.[lang] ?? category.name;
  const doneToday = todayHabits.filter((h) => isCompleted(h.id, today)).length;

  return (
    <motion.div
      layout
      className="rounded-xl overflow-hidden"
      style={{
        ...tk.card,
        borderLeft: `3px solid ${hasHabits ? category.color : tk.borderMid}`,
        opacity: hasHabits ? 1 : 0.45,
      }}
    >
      <button className="w-full flex items-center gap-3 px-3 py-2.5 text-left" onClick={() => hasHabits && setOpen((v) => !v)}>
        {/* Icon */}
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: `${category.color}${hasHabits ? "22" : "11"}` }}
        >
          <CatIcon name={category.iconName} size={16} style={{ color: hasHabits ? category.color : tk.textMuted }} strokeWidth={2} />
        </div>

        {/* Info + bar */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[12px] font-black uppercase tracking-wider" style={{ color: hasHabits ? category.color : tk.textMuted }}>
              {displayName}
            </p>
            <p className="text-[10px]" style={{ color: tk.textSec }}>
              {hasHabits ? `${Math.round(rate * 100)}% wk` : "No habits"}
            </p>
          </div>
          {/* Weekly progress bar */}
          <div className="h-[3px] rounded-full overflow-hidden" style={{ background: tk.borderMid }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: hasHabits ? `linear-gradient(90deg, ${category.color}, ${category.accent})` : tk.borderMid }}
              animate={{ width: hasHabits ? `${rate * 100}%` : "0%" }}
              transition={{ type: "spring", stiffness: 50, damping: 15 }}
            />
          </div>
        </div>

        {/* Chevron */}
        {hasHabits && (
          <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} className="flex-shrink-0">
            <ChevronDown size={14} style={{ color: tk.textSec }} />
          </motion.div>
        )}
      </button>

      {/* Expandable */}
      <AnimatePresence>
        {open && hasHabits && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }} className="overflow-hidden"
          >
            <div className="px-3 pb-3 pt-1 space-y-2 border-t" style={{ borderColor: `${category.color}18` }}>
              {todayHabits.length === 0 ? (
                <div className="py-3 text-center space-y-2">
                  <p className="text-xs" style={{ color: tk.textMuted }}>{t(lang, "noHabitsToday")}</p>
                  <Link href="/habits" className="inline-block text-xs font-bold px-3 py-1.5 rounded-lg" style={{ background: `${category.color}18`, color: category.color }}>
                    + {t(lang, "addHabit")}
                  </Link>
                </div>
              ) : (
                todayHabits.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    completed={isCompleted(habit.id, today)}
                    streak={streaks[habit.id] ?? 0}
                    onToggle={() => onToggle(habit.id)}
                    earnedSpin={recentSpin === habit.id}
                  />
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Daily slot modal ──────────────────────────────────────────────────────────

const SLOT_ICONS = ["Star", "Zap", "Flame", "Target", "Trophy", "Sparkles", "Globe"] as const;
type SlotIcon = typeof SLOT_ICONS[number];
const SLOT_COLORS: Record<SlotIcon, string> = {
  Star:     "#FFB347",
  Zap:      "#FF6B6B",
  Flame:    "#FF8FA3",
  Target:   "#3ECFA0",
  Trophy:   "#A78EF5",
  Sparkles: "#5B8DEF",
  Globe:    "#38D1F0",
};
const JACKPOT_ICON: SlotIcon = "Star";

function DailySlotModal({ open, onClose, onSpun }: { open: boolean; onClose: () => void; onSpun: () => void }) {
  const { rewards } = useRewardStore();
  const { theme } = useSettingsStore();
  const tk = getTheme(theme);

  const [reels, setReels] = useState<[SlotIcon[], SlotIcon[], SlotIcon[]]>([
    ["Star", "Zap", "Flame"], ["Target", "Trophy", "Sparkles"], ["Globe", "Star", "Zap"],
  ]);
  const [spinning, setSpinning] = useState([false, false, false]);
  const [spunToday, setSpunToday] = useState(false);
  const [result, setResult] = useState<null | { win: boolean; legendary: boolean; label: string; reward?: { name: string; emoji: string } }>(null);

  useEffect(() => {
    if (open) {
      setReels([["Star", "Zap", "Flame"], ["Target", "Trophy", "Sparkles"], ["Globe", "Star", "Zap"]]);
      setSpinning([false, false, false]);
      setSpunToday(false);
      setResult(null);
    }
  }, [open]);

  function pickIcon(): SlotIcon { return SLOT_ICONS[Math.floor(Math.random() * SLOT_ICONS.length)]; }

  function spinReels() {
    if (spinning.some(Boolean) || spunToday) return;
    const forceJackpot = Math.random() < 0.03;
    const finalMids: [SlotIcon, SlotIcon, SlotIcon] = forceJackpot
      ? [JACKPOT_ICON, JACKPOT_ICON, JACKPOT_ICON]
      : [pickIcon(), pickIcon(), pickIcon()];
    const delays = [1000 + Math.random() * 500, 1400 + Math.random() * 600, 1800 + Math.random() * 400] as [number, number, number];
    setSpinning([true, true, true]);
    setResult(null);
    playSlotStart();

    delays.forEach((delay, idx) => {
      const intervalId = setInterval(() => {
        setReels((prev) => { const n = [...prev] as [SlotIcon[], SlotIcon[], SlotIcon[]]; n[idx] = [pickIcon(), pickIcon(), pickIcon()]; return n; });
        playSlotTick();
      }, 80);
      setTimeout(() => {
        clearInterval(intervalId);
        playReelStop(idx);
        setSpinning((prev) => { const n = [...prev] as [boolean, boolean, boolean]; n[idx] = false; return n; });
        setReels((prev) => { const n = [...prev] as [SlotIcon[], SlotIcon[], SlotIcon[]]; n[idx] = [pickIcon(), finalMids[idx], pickIcon()]; return n; });
        if (idx === 2) {
          setSpunToday(true);
          onSpun();
          const [a, b, c] = finalMids;
          const isMatch = a === b && b === c;
          const isJackpot = isMatch && a === JACKPOT_ICON;
          if (isJackpot) {
            const r = rewards.find((r) => r.rarity === "legendary") ?? rewards[0];
            setResult({ win: true, legendary: true, label: "JACKPOT!", reward: r ? { name: r.name, emoji: r.emoji } : undefined });
            playJackpot();
            confetti({ particleCount: 200, spread: 120, origin: { y: 0.4 }, colors: ["#FFB347", "#FF6B6B", "#fff"] });
          } else if (isMatch) {
            const pool = rewards.filter((r) => r.rarity !== "legendary");
            const r = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : rewards[Math.floor(Math.random() * rewards.length)];
            setResult({ win: true, legendary: false, label: "You win!", reward: r ? { name: r.name, emoji: r.emoji } : undefined });
            playWin();
            confetti({ particleCount: 100, spread: 80, origin: { y: 0.4 }, colors: ["#3ECFA0", "#5B8DEF", "#fff"] });
          } else {
            setResult({ win: false, legendary: false, label: "Almost — try again tomorrow" });
          }
        }
      }, delay);
    });
  }

  if (!open) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.80)" }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="relative w-full max-w-sm rounded-3xl overflow-hidden"
            style={{ background: tk.surface, border: `1px solid ${tk.borderMid}` }}
            initial={{ scale: 0.85, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.85, y: 40 }}
            transition={{ type: "spring", damping: 18, stiffness: 120 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: tk.textSec }}>Daily</p>
                <p className="text-lg font-black" style={{ color: tk.text }}>Slot Machine</p>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: tk.surface2, color: tk.textSec }}
              >
                <X size={14} />
              </button>
            </div>

            <div className="px-5 pb-5">
              {/* Reel window */}
              <div
                className="relative rounded-2xl overflow-hidden"
                style={{ background: tk.bg, border: `1.5px solid ${tk.borderMid}` }}
              >
                {/* Center indicator line */}
                <div
                  className="absolute left-3 right-3 z-10 pointer-events-none rounded-full"
                  style={{
                    top: "50%", transform: "translateY(-50%)", height: 2,
                    background: `linear-gradient(90deg, transparent, ${tk.accent}, ${tk.accent2}, transparent)`,
                  }}
                />
                <div className="grid grid-cols-3" style={{ borderColor: tk.borderMid }}>
                  {reels.map((reel, ri) => (
                    <div
                      key={ri}
                      className="flex flex-col items-center justify-around py-3 overflow-hidden"
                      style={{ height: 160, borderRight: ri < 2 ? `1px solid ${tk.borderMid}` : "none" }}
                    >
                      {reel.map((icon, si) => {
                        const isMid = si === 1;
                        const iconColor = SLOT_COLORS[icon];
                        return (
                          <motion.div
                            key={`${ri}-${si}-${icon}`}
                            className="flex items-center justify-center rounded-xl"
                            style={{
                              width: isMid ? 52 : 36, height: isMid ? 52 : 36,
                              background: isMid ? `${iconColor}18` : "transparent",
                              opacity: isMid ? 1 : 0.25,
                            }}
                            animate={spinning[ri] ? { y: [0, -6, 6, 0] } : {}}
                            transition={{ duration: 0.1, repeat: spinning[ri] ? Infinity : 0 }}
                          >
                            <CatIcon name={icon} size={isMid ? 24 : 16} style={{ color: iconColor }} strokeWidth={isMid ? 1.5 : 1.5} />
                          </motion.div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Result */}
              <AnimatePresence>
                {result && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="mt-3 rounded-2xl p-4 text-center space-y-1"
                    style={{
                      background: result.win
                        ? result.legendary ? `${tk.accent}18` : `#3ECFA018`
                        : tk.surface2,
                      border: `1px solid ${result.win ? (result.legendary ? tk.accent : "#3ECFA0") : tk.borderMid}`,
                    }}
                  >
                    <p className="font-black text-base" style={{ color: result.win ? (result.legendary ? tk.accent : "#3ECFA0") : tk.textSec }}>
                      {result.label}
                    </p>
                    {result.win && result.reward && (
                      <p className="text-sm" style={{ color: tk.text }}>{result.reward.emoji} {result.reward.name}</p>
                    )}
                    {result.win && !result.reward && (
                      <p className="text-xs" style={{ color: tk.textSec }}>Add rewards to claim prizes!</p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Spin button */}
              <button
                onClick={spinReels}
                disabled={spinning.some(Boolean) || spunToday}
                className="mt-3 w-full py-4 rounded-full font-black text-sm uppercase tracking-widest text-white transition-all active:scale-[0.97]"
                style={{
                  background: spinning.some(Boolean) || spunToday
                    ? tk.surface2
                    : `linear-gradient(90deg, ${tk.accent}, ${tk.accent2})`,
                  color: spinning.some(Boolean) || spunToday ? tk.textSec : "#fff",
                  letterSpacing: "0.14em",
                  opacity: spinning.some(Boolean) || spunToday ? 0.6 : 1,
                }}
              >
                {spinning.some(Boolean) ? "Spinning..." : spunToday ? "Come back tomorrow" : "SPIN"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Tier unlock modal ─────────────────────────────────────────────────────────

function TierUnlockModal({ categoryName, color, tierName, onClose }: { categoryName: string; color: string; tierName: string; onClose: () => void }) {
  return (
    <motion.div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose}>
      <motion.div
        className="bg-gradient-to-br from-gray-900 to-black rounded-3xl p-8 max-w-sm w-full text-center space-y-4 border-2"
        style={{ borderColor: color }}
        initial={{ scale: 0.7, rotate: -6 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", damping: 12 }}
        onClick={(e) => e.stopPropagation()}
      >
        <motion.div className="text-6xl" animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }} transition={{ repeat: Infinity, duration: 2 }}>🎁</motion.div>
        <p className="text-xs font-bold uppercase tracking-widest" style={{ color }}>Tier Unlocked!</p>
        <h2 className="text-3xl font-extrabold text-white">{categoryName} → {tierName}</h2>
        <p className="text-gray-400 text-sm">A lootbox spin has been added to your queue!</p>
        <button onClick={onClose} className="w-full py-3 rounded-2xl font-bold text-black" style={{ background: color }}>Awesome!</button>
      </motion.div>
    </motion.div>
  );
}
