"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Check, X as XIcon, Loader2, Moon } from "lucide-react";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getTheme } from "@/lib/theme";

const PRAYER_AR: Record<string, string> = {
  Fajr: "فجر", Dhuhr: "ظهر", Asr: "عصر", Maghrib: "مغرب", Isha: "عشاء",
};
import { usePrayerStore } from "@/store/usePrayerStore";
import { useCategoryStore } from "@/store/useCategoryStore";
import {
  PRAYER_NAMES, PRAYER_META, fetchPrayerTimes, fallbackPrayerTimes,
  getCurrentAndNextPrayer, type PrayerName, type PrayerTimes,
} from "@/lib/prayerApi";
import { todayStr } from "@/lib/scheduleLogic";
import { XP_PER_DIFFICULTY } from "@/lib/xpLogic";
import { cn } from "@/lib/utils";
import confetti from "canvas-confetti";

const PRAYER_XP = XP_PER_DIFFICULTY.easy;

export function PrayerCard() {
  const {
    enabled, coords, locationLabel, cachedTimes, log,
    enable, cacheTimes, markPrayer, unmarkPrayer, lastAutoMissCheck, setAutoMissChecked,
  } = usePrayerStore();
  const { addXP, subtractXP } = useCategoryStore();

  const { theme, lang } = useSettingsStore();
  const tk = getTheme(theme);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [now, setNow] = useState(new Date());
  const prevDoneRef = useRef(0);

  const today = todayStr();
  const todayTimes: PrayerTimes | undefined = cachedTimes[today];

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    if (todayTimes) return;
    (async () => {
      setLoading(true); setErrorMsg(null);
      try {
        const t = coords ? await fetchPrayerTimes(coords.lat, coords.lon) : fallbackPrayerTimes();
        cacheTimes(t);
      } catch {
        cacheTimes(fallbackPrayerTimes());
        setErrorMsg("Couldn't fetch times — using defaults");
      } finally { setLoading(false); }
    })();
  }, [enabled, coords, todayTimes, cacheTimes]);

  useEffect(() => {
    if (!enabled || !todayTimes) return;
    const lastCheck = lastAutoMissCheck ? new Date(lastAutoMissCheck) : null;
    if (lastCheck && now.getTime() - lastCheck.getTime() < 60_000) return;
    const todayLog = log[today] ?? {};
    for (let i = 0; i < PRAYER_NAMES.length; i++) {
      const p = PRAYER_NAMES[i];
      const nextP = PRAYER_NAMES[i + 1];
      if (todayLog[p]) continue;
      const timeStr = nextP ? todayTimes.times[nextP] : "23:59";
      const [h, m] = timeStr.split(":").map(Number);
      const cutoffDate = new Date(now);
      cutoffDate.setHours(h, m, 0, 0);
      if (now >= cutoffDate) { markPrayer(today, p, "missed"); subtractXP("spiritual", PRAYER_XP); }
    }
    setAutoMissChecked(now.toISOString());
  }, [enabled, todayTimes, now, log, today, lastAutoMissCheck, markPrayer, subtractXP, setAutoMissChecked]);

  const { next, nextAt } = useMemo(() => {
    if (!todayTimes) return { next: "Fajr" as PrayerName, nextAt: new Date() };
    const r = getCurrentAndNextPrayer(todayTimes.times, now);
    return { next: r.next, nextAt: r.nextAt };
  }, [todayTimes, now]);

  const countdown = useMemo(() => {
    const ms = nextAt.getTime() - now.getTime();
    if (ms <= 0) return "now";
    const mins = Math.floor(ms / 60000);
    const h = Math.floor(mins / 60);
    return h > 0 ? `${h}h ${mins % 60}m` : `${mins}m`;
  }, [nextAt, now]);

  const todayLog = log[today] ?? {};
  const doneCount = PRAYER_NAMES.filter((p) => todayLog[p] === "done").length;
  const allDone = doneCount === 5;

  // Celebrate when all 5 complete
  useEffect(() => {
    if (doneCount === 5 && prevDoneRef.current < 5) {
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors: ["#3ECFA0", "#38D1F0", "#A78EF5", "#FF6B6B", "#fff"] });
    }
    prevDoneRef.current = doneCount;
  }, [doneCount]);

  function handleToggle(p: PrayerName) {
    const current = todayLog[p];
    if (current === "done") {
      unmarkPrayer(today, p);
      subtractXP("spiritual", PRAYER_XP);
    } else {
      markPrayer(today, p, "done");
      if (current === "missed") addXP("spiritual", PRAYER_XP);
      addXP("spiritual", PRAYER_XP);
    }
  }

  async function handleEnable() {
    setLoading(true); setErrorMsg(null);
    if (!("geolocation" in navigator)) {
      enable(null, "Fixed times"); cacheTimes(fallbackPrayerTimes()); setLoading(false); return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        enable({ lat, lon }, `Lat ${lat.toFixed(2)}, Lon ${lon.toFixed(2)}`);
        try { cacheTimes(await fetchPrayerTimes(lat, lon)); }
        catch { cacheTimes(fallbackPrayerTimes()); setErrorMsg("Fetch failed — using defaults"); }
        finally { setLoading(false); }
      },
      () => { enable(null, "Fixed times (location denied)"); cacheTimes(fallbackPrayerTimes()); setLoading(false); },
      { timeout: 8000 }
    );
  }

  if (!enabled) {
    return (
      <motion.div className="rounded-2xl p-4" style={tk.card}>
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <p className="font-semibold" style={{ color: tk.text }}>Prayer Tracker</p>
            <p className="text-xs mt-1" style={{ color: tk.textSec }}>Track your 5 daily prayers. Earn +{PRAYER_XP} XP each — lose it if missed.</p>
            <button
              onClick={handleEnable} disabled={loading}
              className="mt-3 flex items-center gap-2 px-3 py-2 rounded-xl font-semibold text-sm disabled:opacity-50"
              style={{ background: tk.surface2, color: tk.text, border: `1px solid ${tk.borderMid}` }}
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <MapPin size={14} />}
              Enable with location
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      className="rounded-2xl p-4 space-y-3 overflow-hidden"
      animate={allDone
        ? { borderColor: "#3ECFA0", background: theme === "dark" ? "rgba(62,207,160,0.12)" : "rgba(62,207,160,0.08)" }
        : { borderColor: "transparent", background: (tk.card.background as string) }}
      transition={{ duration: 0.5 }}
      style={{ ...tk.card, border: allDone ? "1px solid #3ECFA0" : undefined }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5">
              <Moon size={14} style={{ color: "#A78EF5" }} />
              <p className="font-bold" style={{ color: tk.text }}>Prayers</p>
            </div>
          <p className="text-[10px] uppercase tracking-wider" style={{ color: allDone ? "#3ECFA0" : tk.textSec }}>
            {doneCount}/5 today {allDone && "· Complete"}
          </p>
        </div>
        {!allDone && (
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider" style={{ color: tk.textMuted }}>Next</p>
            <p className="font-bold" style={{ color: tk.text }}>{lang === "ar" ? PRAYER_AR[next] : next}</p>
            <p className="text-xs" style={{ color: tk.textSec }}>in {countdown}</p>
          </div>
        )}
        {allDone && (
          <motion.p
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-sm font-semibold"
            style={{ color: "#3ECFA0" }}
          >
            All done ✓
          </motion.p>
        )}
      </div>

      {errorMsg && <p className="text-xs text-amber-400">{errorMsg}</p>}
      {loading && !todayTimes && <p className="text-xs text-gray-400">Loading times…</p>}

      {todayTimes && (
        <div className="grid grid-cols-5 gap-1.5">
          {PRAYER_NAMES.map((p) => {
            const status = todayLog[p];
            const done = status === "done";
            const missed = status === "missed";
            const isNext = p === next && !done && !missed;
            return (
              <button
                key={p}
                onClick={() => handleToggle(p)}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 px-1 rounded-xl border transition-all",
                  isNext && "ring-1 ring-blue-400"
                )}
                style={{
                  borderColor: done ? "#3ECFA066" : missed ? "#FF3B3044" : tk.borderMid,
                  background: done
                    ? theme === "dark" ? "rgba(62,207,160,0.15)" : "rgba(62,207,160,0.1)"
                    : missed
                    ? theme === "dark" ? "rgba(127,29,29,0.3)" : "rgba(239,68,68,0.08)"
                    : theme === "dark" ? "rgba(0,0,0,0.2)" : tk.surface2,
                  opacity: missed ? 0.7 : 1,
                }}
              >
                <AnimatePresence mode="wait">
                  {done ? (
                    <motion.div key="d" initial={{ scale: 0 }} animate={{ scale: 1 }}>
                      <Check size={16} style={{ color: "#3ECFA0" }} />
                    </motion.div>
                  ) : missed ? (
                    <motion.div key="m" initial={{ scale: 0 }} animate={{ scale: 1 }}>
                      <XIcon size={15} className="text-red-400" />
                    </motion.div>
                  ) : (
                    <motion.div key="idle">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ background: isNext ? "#007AFF" : tk.borderMid }}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
                <span
                  className="text-[10px] font-semibold"
                  style={{ color: done ? "#3ECFA0" : missed ? "#FF3B30" : isNext ? "#007AFF" : tk.textSec }}
                >
                  {lang === "ar" ? PRAYER_AR[p] : p}
                </span>
                <span className="text-[9px]" style={{ color: tk.textMuted }}>{todayTimes.times[p]}</span>
              </button>
            );
          })}
        </div>
      )}

      {locationLabel && <p className="text-[10px] text-center" style={{ color: tk.textMuted }}>📍 {locationLabel}</p>}
    </motion.div>
  );
}
