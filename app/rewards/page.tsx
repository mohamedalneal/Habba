"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRewardStore } from "@/store/useRewardStore";
import { useCategoryStore } from "@/store/useCategoryStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getTheme } from "@/lib/theme";
import { RARITY_COLORS, RARITY_LABELS, type Rarity } from "@/lib/spinLogic";
import { CatIcon } from "@/lib/categories";
import { X } from "lucide-react";

const EMOJIS = ["🍕","🎮","🎬","☕","🍦","🛍️","🎵","📱","🛁","🍷","🍫","🏖️","🎁","💆","🎯","🌟","🏆","💎","🎨","📖","✈️","🍺"];

const RARITY_INFO: Record<Rarity, { desc: string }> = {
  common:    { desc: "50% chance" },
  rare:      { desc: "30% chance" },
  epic:      { desc: "15% chance" },
  legendary: { desc: "5% chance" },
};

export default function RewardsPage() {
  const { rewards, addReward, removeReward } = useRewardStore();
  const { categories } = useCategoryStore();
  const { theme } = useSettingsStore();
  const tk = getTheme(theme);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🎁");
  const [rarity, setRarity] = useState<Rarity>("rare");
  const [categoryId, setCategoryId] = useState<string>("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const rarityOrder: Rarity[] = ["legendary", "epic", "rare", "common"];

  function handleAdd() {
    if (!name.trim()) return;
    addReward({ name: name.trim(), emoji, rarity, categoryId: categoryId || undefined });
    setName(""); setEmoji("🎁"); setRarity("rare"); setCategoryId(""); setShowForm(false);
  }

  return (
    <div className="p-4 space-y-6 pb-28">
      {/* Header */}
      <div className="pt-4 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: tk.textSec }}>Rewards</p>
          <h1 className="text-[22px] font-extrabold tracking-tight" style={{ color: tk.text }}>Your Prizes</h1>
        </div>
        {/* Gradient border pill toggle */}
        <div style={{ borderRadius: 999, padding: 1, background: `linear-gradient(90deg, ${tk.accent}, ${tk.accent2})` }}>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-5 py-2 font-black text-xs uppercase tracking-widest transition-all"
            style={{ borderRadius: 999, background: tk.bg, color: showForm ? tk.textSec : tk.accent, letterSpacing: "0.1em" }}
          >
            {showForm ? "Cancel" : "+ Add"}
          </button>
        </div>
      </div>

      <p className="text-xs" style={{ color: tk.textSec }}>
        Define what you want to win. Tag with a category — tier unlocks prefer matching rewards.
      </p>

      {/* Add form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl p-4 space-y-4" style={tk.card}>
              {/* Emoji picker */}
              <div className="flex flex-wrap gap-2">
                {EMOJIS.map((e) => (
                  <button
                    key={e}
                    onClick={() => setEmoji(e)}
                    className="w-10 h-10 rounded-xl text-xl transition-all"
                    style={{
                      background: emoji === e ? `${tk.accent}22` : tk.surface2,
                      border: `1.5px solid ${emoji === e ? tk.accent : tk.borderMid}`,
                      transform: emoji === e ? "scale(1.1)" : "scale(1)",
                    }}
                  >
                    {e}
                  </button>
                ))}
              </div>

              {/* Name input */}
              <input
                type="text"
                placeholder="Reward name (e.g. 30 min gaming)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                className="w-full rounded-xl px-4 py-3 text-sm font-medium focus:outline-none"
                style={{
                  background: tk.surface2,
                  border: `1px solid ${tk.borderMid}`,
                  color: tk.text,
                }}
              />

              {/* Rarity */}
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold mb-2" style={{ color: tk.textMuted }}>Rarity</p>
                <div className="grid grid-cols-2 gap-2">
                  {rarityOrder.map((r) => (
                    <button
                      key={r}
                      onClick={() => setRarity(r)}
                      className="py-2.5 px-3 rounded-xl text-left transition-all"
                      style={{
                        background: rarity === r ? `${RARITY_COLORS[r]}18` : tk.surface2,
                        border: `1.5px solid ${rarity === r ? RARITY_COLORS[r] : tk.borderMid}`,
                      }}
                    >
                      <p className="font-bold text-sm" style={{ color: RARITY_COLORS[r] }}>{RARITY_LABELS[r]}</p>
                      <p className="text-[10px] mt-0.5" style={{ color: tk.textSec }}>{RARITY_INFO[r].desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Category */}
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold mb-2" style={{ color: tk.textMuted }}>
                  Category <span className="opacity-60 normal-case font-normal">(optional)</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setCategoryId("")}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all"
                    style={{
                      background: categoryId === "" ? `${tk.accent}18` : tk.surface2,
                      border: `1px solid ${categoryId === "" ? tk.accent : tk.borderMid}`,
                      color: categoryId === "" ? tk.accent : tk.textSec,
                    }}
                  >
                    Any
                  </button>
                  {categories.map((c) => {
                    const sel = categoryId === c.id;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setCategoryId(c.id)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all"
                        style={{
                          background: sel ? `${c.color}22` : tk.surface2,
                          border: `1px solid ${sel ? c.color : tk.borderMid}`,
                          color: sel ? c.color : tk.textSec,
                        }}
                      >
                        <CatIcon name={c.iconName} size={11} strokeWidth={1.5} /> {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Submit */}
              <button
                onClick={handleAdd}
                disabled={!name.trim()}
                className="w-full py-3.5 rounded-full font-black text-sm uppercase tracking-widest text-white transition-all disabled:opacity-40"
                style={{
                  background: `linear-gradient(90deg, ${tk.accent}, ${tk.accent2})`,
                  letterSpacing: "0.12em",
                }}
              >
                Add Reward
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reward list */}
      {rarityOrder.map((r) => {
        const group = rewards.filter((rw) => rw.rarity === r);
        if (!group.length) return null;
        return (
          <div key={r} className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: RARITY_COLORS[r] }}>
              {RARITY_LABELS[r]}
            </p>
            <AnimatePresence>
              {group.map((reward) => {
                const cat = categories.find((c) => c.id === reward.categoryId);
                return (
                  <motion.div
                    key={reward.id}
                    layout
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="flex items-center gap-3 rounded-2xl p-3.5"
                    style={{ ...tk.card, borderLeft: `3px solid ${RARITY_COLORS[r]}` }}
                  >
                    <span className="text-xl flex-shrink-0">{reward.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate" style={{ color: tk.text }}>{reward.name}</p>
                      <p className="text-[10px] mt-0.5" style={{ color: RARITY_COLORS[r] }}>
                        {RARITY_LABELS[r]}{cat ? ` · ${cat.name}` : ""}
                      </p>
                    </div>
                    {confirmDelete === reward.id ? (
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => { removeReward(reward.id); setConfirmDelete(null); }}
                          className="px-3 py-1 rounded-lg text-xs font-bold text-white"
                          style={{ background: tk.accent }}
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => setConfirmDelete(null)}
                          className="px-3 py-1 rounded-lg text-xs font-semibold"
                          style={{ background: tk.surface2, color: tk.textSec }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => setConfirmDelete(reward.id)} style={{ color: tk.textMuted }}>
                        <X size={16} />
                      </button>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        );
      })}

      {rewards.length === 0 && !showForm && (
        <div className="text-center py-16 space-y-3">
          <p className="text-4xl">🎁</p>
          <p className="text-sm" style={{ color: tk.textSec }}>No rewards yet. Add something worth spinning for.</p>
        </div>
      )}
    </div>
  );
}
