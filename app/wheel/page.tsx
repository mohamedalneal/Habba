"use client";
import { useRef, useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence, useAnimation } from "framer-motion";
import confetti from "canvas-confetti";
import { useRewardStore } from "@/store/useRewardStore";
import { useProgressStore } from "@/store/useProgressStore";
import { useCategoryStore } from "@/store/useCategoryStore";
import { useHabitStore } from "@/store/useHabitStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getTheme } from "@/lib/theme";
import {
  buildWheelSegments, pickWheelResult, getBonusXP,
  type WheelSegment, RARITY_COLORS, RARITY_LABELS,
} from "@/lib/spinLogic";
import { cn } from "@/lib/utils";
import { playWheelSpin, playWheelLand, playWin, playJackpot } from "@/lib/sounds";
import Link from "next/link";

// ── Wheel component ───────────────────────────────────────────────────────────
function SpinWheel({
  segments,
  spinRef,
}: {
  segments: WheelSegment[];
  spinRef: React.MutableRefObject<((idx: number) => Promise<void>) | null>;
}) {
  const controls = useAnimation();
  const rotRef = useRef(0);
  const spinning = useRef(false);

  const spin = useCallback(
    async (targetIndex: number) => {
      if (spinning.current) return;
      spinning.current = true;
      const sliceAngle = 360 / segments.length;
      const targetDeg = 360 - (targetIndex * sliceAngle + sliceAngle / 2);
      const delta = ((targetDeg - rotRef.current) % 360 + 360) % 360;
      const finalAngle = rotRef.current + 6 * 360 + delta;
      rotRef.current = finalAngle;
      await controls.start({
        rotate: finalAngle,
        transition: { duration: 5, ease: [0.17, 0.67, 0.35, 1.0] },
      });
      spinning.current = false;
    },
    [controls, segments.length]
  );

  useEffect(() => {
    spinRef.current = spin;
  }, [spin, spinRef]);

  const size = 310;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 14;
  const total = segments.length;

  // Scale font/emoji size to segment count
  const emojiFontSize = total > 12 ? 13 : total > 8 ? 16 : 20;

  return (
    <div className="relative flex flex-col items-center">
      {/* Ambient glow behind wheel */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: size + 40,
          height: size + 40,
          top: 20,
          left: -20,
          background: "radial-gradient(ellipse at center, rgba(255,107,107,0.10) 0%, rgba(91,141,239,0.06) 50%, transparent 70%)",
          filter: "blur(20px)",
        }}
      />

      {/* Pointer */}
      <div className="relative z-10 mb-[-12px]" style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))" }}>
        <svg width={22} height={24} viewBox="0 0 22 24">
          <polygon points="11,24 0,0 22,0" fill="#ffffff" opacity={0.96} />
        </svg>
      </div>

      <motion.svg
        width={size}
        height={size}
        animate={controls}
        style={{ transformOrigin: "center" }}
        className="relative"
      >
        <defs>
          {segments.map((seg, i) => {
            // Radial gradient: bright color at 30% → slightly darker at 100%
            const darkened = seg.color + "BB";
            return (
              <radialGradient key={`grad-${i}`} id={`wg-${i}`} cx="30%" cy="30%" r="85%">
                <stop offset="0%" stopColor={seg.color} stopOpacity={1} />
                <stop offset="100%" stopColor={darkened} stopOpacity={1} />
              </radialGradient>
            );
          })}
        </defs>

        {/* Outer border ring */}
        <circle cx={cx} cy={cy} r={r + 12} fill="#0F0F24" />
        <circle cx={cx} cy={cy} r={r + 12} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth={1} />
        <circle cx={cx} cy={cy} r={r + 7}  fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth={6} />

        {segments.map((seg, i) => {
          const startAngle = ((i / total) * 360 - 90) * (Math.PI / 180);
          const endAngle   = (((i + 1) / total) * 360 - 90) * (Math.PI / 180);
          const x1 = cx + r * Math.cos(startAngle);
          const y1 = cy + r * Math.sin(startAngle);
          const x2 = cx + r * Math.cos(endAngle);
          const y2 = cy + r * Math.sin(endAngle);
          const largeArc = 1 / total > 0.5 ? 1 : 0;
          const path = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;

          const midAngle = ((i + 0.5) / total) * 360 - 90;
          const midRad   = midAngle * (Math.PI / 180);
          const emojiR = r * 0.62;
          const ex = cx + emojiR * Math.cos(midRad);
          const ey = cy + emojiR * Math.sin(midRad);
          const rot = midAngle + 90;

          return (
            <g key={seg.id}>
              <path
                d={path}
                fill={`url(#wg-${i})`}
                stroke="rgba(15,15,36,0.45)"
                strokeWidth={1}
              />
              <text
                x={ex} y={ey}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={emojiFontSize}
                transform={`rotate(${rot}, ${ex}, ${ey})`}
                style={{ pointerEvents: "none" }}
              >
                {seg.emoji}
              </text>
            </g>
          );
        })}

        {/* Center cap */}
        <circle cx={cx} cy={cy} r={26} fill="#0F0F24" stroke="rgba(255,255,255,0.12)" strokeWidth={1.5} />
        <circle cx={cx} cy={cy} r={22} fill="#191932" />
        <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize={16} fill="rgba(255,255,255,0.7)">
          ✦
        </text>
      </motion.svg>
    </div>
  );
}

// ── Confetti helpers ──────────────────────────────────────────────────────────
function fireConfetti(rarity: string) {
  const base = { spread: 60, startVelocity: 40, ticks: 180, origin: { y: 0.5 } };
  const palette =
    rarity === "legendary"
      ? ["#FF9500", "#FFB340", "#FFCC00"]
      : rarity === "epic"
      ? ["#FF3B30", "#FF6961", "#FF2D55"]
      : rarity === "rare"
      ? ["#5856D6", "#7B7BE8", "#32ADE6"]
      : ["#32ADE6", "#5AC8FA", "#007AFF"];

  const intensity = rarity === "legendary" ? 3 : rarity === "epic" ? 2 : 1;
  for (let i = 0; i < intensity; i++) {
    setTimeout(() => {
      confetti({ ...base, particleCount: 60, colors: palette, origin: { x: 0.25, y: 0.6 } });
      confetti({ ...base, particleCount: 60, colors: palette, origin: { x: 0.75, y: 0.6 } });
    }, i * 220);
  }
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function WheelPage() {
  const { rewards } = useRewardStore();
  const { spinTickets, consumeSpinTicket, recordSpin, spinHistory } = useProgressStore();
  const { addXP, xpByCategory } = useCategoryStore();
  const { streaks } = useHabitStore();
  const { theme } = useSettingsStore();
  const tk = getTheme(theme);

  const [result, setResult] = useState<WheelSegment | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const spinRef = useRef<((idx: number) => Promise<void>) | null>(null);

  const totalXP = Object.values(xpByCategory).reduce((a, b) => a + b, 0);
  const segments = buildWheelSegments(rewards);
  const hasTickets = spinTickets.length > 0;
  const nextTicket = spinTickets[0];
  const isBonus = nextTicket?.isBonus ?? false;
  const isTierUnlock = nextTicket?.source === "tier-unlock";
  const maxStreak = Math.max(0, ...Object.values(streaks));

  async function handleSpin() {
    if (spinning || !hasTickets) return;
    const ticket = consumeSpinTicket();
    if (!ticket) return;

    setSpinning(true);
    setShowResult(false);
    setResult(null);
    playWheelSpin();

    const nearMissChance = ticket.isBonus || ticket.source === "tier-unlock" ? 0.7 : 0.35;
    const nearMiss = Math.random() < nearMissChance;
    let targetIdx = pickWheelResult(segments, nearMiss);

    if (ticket.source === "tier-unlock") {
      const realIdx = segments.findIndex((s) => !s.isFiller);
      if (realIdx >= 0) {
        const catIdx = segments.findIndex((s) => !s.isFiller && s.categoryId === ticket.categoryId);
        targetIdx = catIdx >= 0 ? catIdx : realIdx;
      }
    }

    const seg = segments[targetIdx];
    await spinRef.current?.(targetIdx);

    const bonusXP = getBonusXP(seg);
    recordSpin(seg.name, seg.emoji, seg.rarity, bonusXP);
    if (bonusXP > 0) addXP(ticket.categoryId ?? "mental", bonusXP);

    setResult(seg);
    setSpinning(false);
    setShowResult(true);
    if (!seg.isFiller) {
      fireConfetti(seg.rarity);
      seg.rarity === "legendary" ? playJackpot() : playWin();
    } else {
      playWheelLand();
    }
  }

  return (
    <div className="p-4 space-y-5 pb-28">
      {/* Header */}
      <div className="pt-4">
        <h1 className="text-2xl font-bold" style={{ color: tk.text }}>Reward Wheel</h1>
        <p className="text-sm mt-1" style={{ color: tk.textSec }}>
          {hasTickets
            ? `${spinTickets.length} spin${spinTickets.length !== 1 ? "s" : ""} available${isTierUnlock ? " · Tier unlock" : isBonus ? " · Bonus spin" : ""}`
            : "Complete habits to earn spins"}
        </p>
      </div>

      {/* Stats */}
      <div className="flex gap-2">
        {[
          { label: "Total XP", value: totalXP, color: "#FF9500" },
          { label: "Rewards", value: rewards.length, color: "#007AFF" },
          { label: "Best Streak", value: `${maxStreak}d`, color: "#FF3B30" },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="flex-1 rounded-2xl p-3 text-center"
            style={tk.card}
          >
            <p className="text-[10px] uppercase tracking-wider mb-1" style={{ color: tk.textSec }}>{label}</p>
            <p className="font-bold text-base" style={{ color }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Wheel or empty state */}
      {segments.length < 3 || rewards.length === 0 ? (
        <div
          className="rounded-3xl p-12 text-center space-y-4"
          style={tk.card}
        >
          <p className="text-4xl">🎁</p>
          <p style={{ color: tk.textSec }}>Add rewards to spin the wheel</p>
          <div style={{ display: "inline-block", borderRadius: 999, padding: 1, background: `linear-gradient(90deg, ${tk.accent}, ${tk.accent2})` }}>
            <Link
              href="/rewards"
              className="block px-6 py-2.5 font-semibold text-sm uppercase tracking-widest"
              style={{ borderRadius: 999, background: tk.bg, color: tk.accent }}
            >
              Add Rewards
            </Link>
          </div>
        </div>
      ) : (
        <div
          className="rounded-3xl py-6"
          style={tk.card}
        >
          <div className="flex justify-center">
            <SpinWheel segments={segments} spinRef={spinRef} />
          </div>
        </div>
      )}

      {/* Spin button */}
      {rewards.length > 0 && (
        hasTickets && !spinning ? (
          <div style={{ borderRadius: 999, padding: 1, background: `linear-gradient(90deg, ${tk.accent}, ${tk.accent2})` }}>
            <button
              onClick={handleSpin}
              className="w-full py-4 font-semibold text-base transition-all active:scale-[0.97] uppercase tracking-widest"
              style={{ borderRadius: 999, background: tk.bg, color: tk.accent, letterSpacing: "0.1em" }}
            >
              {`Spin${isTierUnlock ? " · Tier Unlock" : isBonus ? " · Bonus" : ""}`}
            </button>
          </div>
        ) : (
          <button
            disabled
            className="w-full py-4 rounded-full font-semibold text-base uppercase tracking-widest"
            style={{ background: tk.surface2, color: tk.textMuted, cursor: "not-allowed", letterSpacing: "0.1em" }}
          >
            {spinning ? "Spinning…" : "No spins yet"}
          </button>
        )
      )}

      {/* Result modal */}
      <AnimatePresence>
        {showResult && result && (
          <motion.div
            className="fixed inset-0 flex items-end justify-center z-50 p-4 pb-8"
            style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(8px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowResult(false)}
          >
            <motion.div
              className="w-full max-w-sm rounded-3xl p-7 text-center space-y-4 overflow-hidden"
              style={{
                background: tk.surface,
                border: `1.5px solid ${RARITY_COLORS[result.rarity]}`,
              }}
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                className="text-6xl"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: 1, duration: 0.5 }}
              >
                {result.emoji}
              </motion.div>

              <div>
                <p
                  className="text-xs font-semibold uppercase tracking-widest mb-1"
                  style={{ color: RARITY_COLORS[result.rarity] }}
                >
                  {result.isFiller ? "Bonus" : RARITY_LABELS[result.rarity]}
                </p>
                <h2 className="text-2xl font-bold" style={{ color: tk.text }}>{result.name}</h2>
                {getBonusXP(result) > 0 && (
                  <p className="text-sm font-semibold mt-1" style={{ color: "#FF9500" }}>
                    +{getBonusXP(result)} XP
                  </p>
                )}
              </div>

              {!result.isFiller && (
                <p className="text-sm" style={{ color: tk.textSec }}>You earned it — go claim it.</p>
              )}

              <button
                onClick={() => setShowResult(false)}
                className="w-full py-3 rounded-2xl font-semibold text-white"
                style={{ background: "#007AFF" }}
              >
                {hasTickets ? "Spin Again" : "Done"}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Spin history */}
      {spinHistory.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: tk.textMuted }}>
            Recent Spins
          </p>
          {spinHistory.slice(0, 8).map((s) => (
            <div
              key={s.id}
              className="flex items-center gap-3 rounded-2xl px-4 py-2.5"
              style={tk.card}
            >
              <span className="text-xl">{s.emoji}</span>
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: tk.text }}>{s.reward}</p>
                <p className="text-xs" style={{ color: RARITY_COLORS[s.rarity as keyof typeof RARITY_COLORS] }}>
                  {RARITY_LABELS[s.rarity as keyof typeof RARITY_LABELS]}
                </p>
              </div>
              <p className="text-xs" style={{ color: tk.textMuted }}>
                {new Date(s.spinAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
