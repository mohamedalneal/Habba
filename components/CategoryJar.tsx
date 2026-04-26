"use client";
import { motion } from "framer-motion";
import type { Category } from "@/lib/categories";
import { CatIcon } from "@/lib/categories";
import { getTierForXP, getProgress, TIERS } from "@/lib/xpLogic";

export function CategoryJar({ category, xp }: { category: Category; xp: number }) {
  const tier = getTierForXP(xp);
  const { currentXP, neededXP, pct } = getProgress(xp);
  const tierIdx = TIERS.indexOf(tier);
  const next = TIERS[tierIdx + 1];

  return (
    <div
      className="rounded-2xl p-3 border bg-gray-900/40 relative overflow-hidden"
      style={{ borderColor: `${category.color}55` }}
    >
      <div className="flex items-center gap-2 mb-2">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: `${category.color}33`, color: category.color }}
        >
          <CatIcon name={category.iconName} size={16} strokeWidth={2.2} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold truncate" style={{ color: category.color }}>
            {category.name}
          </p>
          <p className="text-[10px] text-gray-500">
            {tier.emoji} {tier.name} · {Math.max(0, xp)} XP
          </p>
        </div>
      </div>

      <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: `linear-gradient(90deg, ${category.color}, ${category.accent})` }}
          initial={{ width: 0 }}
          animate={{ width: `${pct * 100}%` }}
          transition={{ type: "spring", stiffness: 60, damping: 15 }}
        />
      </div>

      <p className="text-[10px] text-gray-500 mt-1">
        {next ? `${currentXP}/${neededXP} → ${next.name}` : "MAX TIER"}
      </p>
    </div>
  );
}
