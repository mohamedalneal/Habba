"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRewardStore } from "@/store/useRewardStore";
import { useCategoryStore } from "@/store/useCategoryStore";
import { RARITY_COLORS, RARITY_LABELS, type Rarity } from "@/lib/spinLogic";
import { CatIcon } from "@/lib/categories";
import { cn } from "@/lib/utils";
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
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🎁");
  const [rarity, setRarity] = useState<Rarity>("rare");
  const [categoryId, setCategoryId] = useState<string>("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const rarityOrder: Rarity[] = ["legendary", "epic", "rare", "common"];

  function handleAdd() {
    if (!name.trim()) return;
    addReward({
      name: name.trim(),
      emoji,
      rarity,
      categoryId: categoryId || undefined,
    });
    setName("");
    setEmoji("🎁");
    setRarity("rare");
    setCategoryId("");
    setShowForm(false);
  }

  return (
    <div className="p-4 space-y-6 pb-28">
      <div className="pt-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">🎁 Rewards</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 rounded-xl bg-yellow-500 text-black font-bold text-sm hover:bg-yellow-400"
        >
          {showForm ? "Cancel" : "+ Add"}
        </button>
      </div>

      <p className="text-sm text-gray-400">
        Define what you want to win. Optionally tag with a category — tier-unlock lootboxes prefer matching rewards.
      </p>

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-gray-900 border border-gray-700 rounded-2xl p-4 space-y-4">
              <div className="flex flex-wrap gap-2">
                {EMOJIS.map((e) => (
                  <button
                    key={e}
                    onClick={() => setEmoji(e)}
                    className={cn(
                      "w-10 h-10 rounded-xl text-xl transition-all",
                      emoji === e ? "bg-yellow-500/30 ring-2 ring-yellow-500 scale-110" : "bg-gray-800 hover:bg-gray-700"
                    )}
                  >
                    {e}
                  </button>
                ))}
              </div>

              <input
                type="text"
                placeholder="Reward name (e.g. 30 min gaming)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500"
              />

              <div>
                <p className="text-xs uppercase text-gray-500 tracking-wider mb-2">Rarity</p>
                <div className="grid grid-cols-2 gap-2">
                  {rarityOrder.map((r) => (
                    <button
                      key={r}
                      onClick={() => setRarity(r)}
                      className={cn(
                        "py-3 px-3 rounded-xl border text-left transition-all",
                        rarity === r ? "ring-2" : "border-gray-700 hover:border-gray-500"
                      )}
                      style={
                        rarity === r
                          ? { borderColor: RARITY_COLORS[r], boxShadow: `0 0 0 2px ${RARITY_COLORS[r]}` }
                          : {}
                      }
                    >
                      <p className="font-bold text-sm" style={{ color: RARITY_COLORS[r] }}>
                        {RARITY_LABELS[r]}
                      </p>
                      <p className="text-xs text-gray-500">{RARITY_INFO[r].desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs uppercase text-gray-500 tracking-wider mb-2">
                  Category <span className="opacity-60 normal-case">(optional)</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setCategoryId("")}
                    className={cn(
                      "px-3 py-2 rounded-xl border text-xs font-semibold",
                      categoryId === "" ? "border-yellow-400 text-yellow-300 bg-yellow-500/10" : "border-gray-700 text-gray-400"
                    )}
                  >
                    Any
                  </button>
                  {categories.map((c) => {
                    const sel = categoryId === c.id;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setCategoryId(c.id)}
                        className={cn(
                          "flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold",
                          sel ? "" : "border-gray-700 text-gray-400"
                        )}
                        style={sel ? { borderColor: c.color, color: c.color, background: `${c.color}22` } : {}}
                      >
                        <CatIcon name={c.iconName} size={12} /> {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={handleAdd}
                disabled={!name.trim()}
                className="w-full py-3 rounded-xl bg-yellow-500 text-black font-bold hover:bg-yellow-400 disabled:opacity-40"
              >
                Add Reward
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {rarityOrder.map((r) => {
        const group = rewards.filter((rw) => rw.rarity === r);
        if (!group.length) return null;
        return (
          <div key={r} className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: RARITY_COLORS[r] }}>
              {RARITY_LABELS[r]}
            </h3>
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
                    className="flex items-center gap-3 rounded-2xl p-4 border border-gray-800"
                    style={{ background: `${RARITY_COLORS[r]}10` }}
                  >
                    <span className="text-2xl">{reward.emoji}</span>
                    <div className="flex-1">
                      <p className="font-semibold">{reward.name}</p>
                      <p className="text-xs" style={{ color: RARITY_COLORS[r] }}>
                        {RARITY_LABELS[r]} {cat ? `· ${cat.name}` : ""}
                      </p>
                    </div>
                    {confirmDelete === reward.id ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => { removeReward(reward.id); setConfirmDelete(null); }}
                          className="px-3 py-1 bg-red-600 text-white rounded-lg text-sm font-semibold"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => setConfirmDelete(null)}
                          className="px-3 py-1 bg-gray-700 text-white rounded-lg text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDelete(reward.id)}
                        className="text-gray-600 hover:text-red-400"
                      >
                        <X size={18} />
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
        <div className="text-center py-12 text-gray-500">
          <div className="text-5xl mb-3">🎁</div>
          <p>No rewards yet. Add something worth spinning for!</p>
        </div>
      )}
    </div>
  );
}
