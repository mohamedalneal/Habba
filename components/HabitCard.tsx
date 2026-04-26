"use client";
import { motion } from "framer-motion";
import type { Habit } from "@/store/useHabitStore";
import { CatIcon } from "@/lib/categories";
import { useCategoryStore } from "@/store/useCategoryStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getTheme } from "@/lib/theme";

interface Props {
  habit: Habit;
  completed: boolean;
  streak: number;
  onToggle: () => void;
  earnedSpin?: boolean;
}

const DIFF_COLORS: Record<string, string> = {
  easy:   "#3ECFA0",
  medium: "#FFB347",
  hard:   "#FF6B6B",
};

export function HabitCard({ habit, completed, streak, onToggle, earnedSpin }: Props) {
  const category = useCategoryStore((s) => s.categories.find((c) => c.id === habit.categoryId));
  const color = category?.color ?? "#6b7280";
  const { theme } = useSettingsStore();
  const tk = getTheme(theme);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative flex items-center gap-2.5 rounded-xl p-2.5 cursor-pointer select-none"
      style={completed
        ? { background: `${color}14`, border: `1px solid ${color}35` }
        : { ...tk.card, borderLeft: `2px solid ${color}` }
      }
      onClick={onToggle}
    >
      {/* Check circle */}
      <div
        className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all"
        style={completed
          ? { background: color, border: `1.5px solid ${color}` }
          : { background: "transparent", border: `1.5px solid ${tk.borderMid}` }
        }
      >
        {completed && (
          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>

      {/* Icon */}
      <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${color}18` }}>
        <CatIcon name={habit.iconName} size={14} style={{ color: completed ? `${color}70` : color }} strokeWidth={1.5} />
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <p
          className="text-[12px] font-semibold truncate"
          style={{ color: completed ? tk.textMuted : tk.text, textDecoration: completed ? "line-through" : "none" }}
        >
          {habit.name}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-[10px] font-medium" style={{ color: DIFF_COLORS[habit.difficulty] }}>
            {habit.difficulty.charAt(0).toUpperCase() + habit.difficulty.slice(1)}
          </span>
          {streak > 0 && (
            <span className="text-[10px]" style={{ color: "#FFB347" }}>🔥 {streak}d</span>
          )}
        </div>
      </div>

      {earnedSpin && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -top-1.5 -right-1.5 text-[10px] font-black px-1.5 py-0.5 rounded-full"
          style={{ background: tk.accent, color: "#fff" }}
        >
          🎰
        </motion.div>
      )}
    </motion.div>
  );
}
