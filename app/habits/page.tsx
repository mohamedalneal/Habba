"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useHabitStore, type Difficulty, type Habit } from "@/store/useHabitStore";
import { useCategoryStore } from "@/store/useCategoryStore";
import { XP_PER_DIFFICULTY } from "@/lib/xpLogic";
import { ICONS_BY_CATEGORY, CatIcon, CUSTOM_COLOR_PALETTE } from "@/lib/categories";
import type { Schedule } from "@/lib/scheduleLogic";
import { describeSchedule } from "@/lib/scheduleLogic";
import { cn } from "@/lib/utils";
import { Plus, X, Pencil } from "lucide-react";

// ── Preset habits per category ────────────────────────────────────────────────
const PRESETS: Record<string, { name: string; iconName: string }[]> = {
  physical: [
    { name: "Morning run", iconName: "Bike" },
    { name: "Gym session", iconName: "Dumbbell" },
    { name: "Eat clean", iconName: "Apple" },
    { name: "8 hrs sleep", iconName: "Bed" },
    { name: "No junk food", iconName: "Flame" },
    { name: "Cold shower", iconName: "Zap" },
    { name: "Walk 10k steps", iconName: "Bike" },
    { name: "Stretch / mobility", iconName: "Dumbbell" },
  ],
  social: [
    { name: "Call family", iconName: "Phone" },
    { name: "Date night", iconName: "HeartHandshake" },
    { name: "Catch up with friend", iconName: "Users" },
    { name: "Coffee with someone", iconName: "Coffee" },
    { name: "No phone at dinner", iconName: "Smile" },
    { name: "Check in on a friend", iconName: "HeartHandshake" },
  ],
  professional: [
    { name: "Deep work session", iconName: "Laptop" },
    { name: "Clear inbox", iconName: "Send" },
    { name: "Network outreach", iconName: "Globe" },
    { name: "Post on LinkedIn", iconName: "Send" },
    { name: "Plan tomorrow", iconName: "Target" },
    { name: "Learn something new", iconName: "Lightbulb" },
    { name: "Client follow-up", iconName: "Phone" },
  ],
  spiritual: [
    { name: "Morning meditation", iconName: "Flower2" },
    { name: "Evening reflection", iconName: "Moon" },
    { name: "Gratitude journal", iconName: "Sparkles" },
    { name: "Read scripture", iconName: "BookOpen" },
    { name: "Charity / giving", iconName: "Hand" },
    { name: "Nature walk", iconName: "Leaf" },
  ],
  financial: [
    { name: "Log expenses", iconName: "Wallet" },
    { name: "Add to savings", iconName: "PiggyBank" },
    { name: "Review budget", iconName: "TrendingUp" },
    { name: "No impulse buys", iconName: "Target" },
    { name: "Invest today", iconName: "TrendingUp" },
  ],
  mental: [
    { name: "Read 30 mins", iconName: "BookOpen" },
    { name: "Listen to podcast", iconName: "Headphones" },
    { name: "Journal", iconName: "PenTool" },
    { name: "Learn a skill", iconName: "Lightbulb" },
    { name: "No doom scrolling", iconName: "Brain" },
    { name: "Solve a puzzle", iconName: "Brain" },
  ],
  hobbies: [
    { name: "Work on passion project", iconName: "Star" },
    { name: "Create something", iconName: "PenTool" },
    { name: "Practice a craft", iconName: "Guitar" },
    { name: "Volunteer / give back", iconName: "HeartHandshake" },
    { name: "Write or journal", iconName: "BookOpen" },
    { name: "Learn something meaningful", iconName: "Lightbulb" },
    { name: "Share your work", iconName: "Send" },
  ],
};

const DIFF_COLORS: Record<Difficulty, string> = {
  easy:   "#3ECFA0",
  medium: "#FFB347",
  hard:   "#FF6B6B",
};
const DIFF_LABELS: Record<Difficulty, { label: string; xp: number }> = {
  easy:   { label: "Easy",   xp: 10 },
  medium: { label: "Medium", xp: 20 },
  hard:   { label: "Hard",   xp: 35 },
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ── Shared form state type ────────────────────────────────────────────────────
interface FormState {
  name: string;
  iconName: string;
  categoryId: string;
  difficulty: Difficulty;
  scheduleType: "daily" | "weekly" | "weekdays";
  weeklyCount: number;
  weekdays: number[];
}

function defaultForm(categoryId: string): FormState {
  return { name: "", iconName: "Dumbbell", categoryId, difficulty: "medium", scheduleType: "daily", weeklyCount: 3, weekdays: [1, 3, 5] };
}

function formToHabit(f: FormState): Omit<Habit, "id" | "createdAt"> {
  const schedule: Schedule =
    f.scheduleType === "daily"
      ? { type: "daily" }
      : f.scheduleType === "weekly"
      ? { type: "weekly", count: f.weeklyCount }
      : { type: "weekdays", days: f.weekdays };
  return { name: f.name.trim(), iconName: f.iconName, categoryId: f.categoryId, difficulty: f.difficulty, schedule };
}

function habitToForm(h: Habit): FormState {
  const s = h.schedule;
  return {
    name: h.name,
    iconName: h.iconName,
    categoryId: h.categoryId,
    difficulty: h.difficulty,
    scheduleType: s.type === "weekdays" ? "weekdays" : s.type === "weekly" ? "weekly" : "daily",
    weeklyCount: s.type === "weekly" ? s.count : 3,
    weekdays: s.type === "weekdays" ? s.days : [1, 3, 5],
  };
}

// ── HabitFormFields ───────────────────────────────────────────────────────────
import type { Category } from "@/lib/categories";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getTheme } from "@/lib/theme";

function HabitFormFields({
  form, setForm, categories, isEdit = false,
}: {
  form: FormState;
  setForm: (updater: (prev: FormState) => FormState) => void;
  categories: Category[];
  isEdit?: boolean;
}) {
  const { theme } = useSettingsStore();
  const tk = getTheme(theme);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const { addCustomCategory } = useCategoryStore();

  function getIconsForCategory(id: string) {
    const cat = categories.find((c) => c.id === id);
    if (cat?.isCustom) return ICONS_BY_CATEGORY._custom;
    return ICONS_BY_CATEGORY[id] ?? ICONS_BY_CATEGORY._custom;
  }

  const iconOptions = getIconsForCategory(form.categoryId);
  const presets = PRESETS[form.categoryId] ?? [];

  function applyPreset(p: { name: string; iconName: string }) {
    setForm((f) => ({ ...f, name: p.name, iconName: p.iconName }));
  }

  const selCat = categories.find((c) => c.id === form.categoryId);
  const accentColor = selCat?.color ?? tk.accent;

  return (
    <div className="space-y-5">
      {/* Category */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest mb-2.5" style={{ color: tk.textSec }}>Category</p>
        <div className="flex flex-col gap-2">
          {categories.map((c) => {
            const selected = c.id === form.categoryId;
            return (
              <button
                key={c.id}
                onClick={() => {
                  const opts = getIconsForCategory(c.id);
                  setForm((f) => ({ ...f, categoryId: c.id, iconName: opts[0] }));
                }}
                className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl border transition-all text-left"
                style={selected
                  ? { borderColor: c.color, background: `${c.color}18`, color: c.color }
                  : { borderColor: `${c.color}30`, color: tk.textSec, background: `${c.color}08` }}
              >
                <span
                  className="flex items-center justify-center w-8 h-8 rounded-xl flex-shrink-0"
                  style={{ background: selected ? `${c.color}28` : `${c.color}14` }}
                >
                  <CatIcon name={c.iconName} size={16} strokeWidth={1.8} style={{ color: c.color }} />
                </span>
                <span className="font-semibold text-sm" style={{ color: selected ? c.color : tk.text }}>{c.name}</span>
                {selected && (
                  <span className="ml-auto w-2 h-2 rounded-full flex-shrink-0" style={{ background: c.color }} />
                )}
              </button>
            );
          })}
          {!isEdit && (
            <button
              onClick={() => setShowCategoryForm(!showCategoryForm)}
              className="flex items-center gap-2 w-full px-4 py-3 rounded-2xl border border-dashed text-sm"
              style={{ borderColor: tk.borderMid, color: tk.textSec }}
            >
              <Plus size={14} /> Custom category
            </button>
          )}
        </div>
        <AnimatePresence>
          {showCategoryForm && (
            <CustomCategoryForm
              onCreated={(id) => {
                setForm((f) => ({ ...f, categoryId: id, iconName: ICONS_BY_CATEGORY._custom[0] }));
                setShowCategoryForm(false);
              }}
              addCustomCategory={addCustomCategory}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Preset suggestions */}
      {presets.length > 0 && (
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest mb-2" style={{ color: tk.textSec }}>Quick Pick</p>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button
                key={p.name}
                onClick={() => applyPreset(p)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all"
                style={form.name === p.name
                  ? { borderColor: accentColor, background: `${accentColor}18`, color: accentColor }
                  : { borderColor: tk.borderMid, color: tk.textSec, background: tk.surface2 }}
              >
                <CatIcon name={p.iconName} size={12} />
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Icon picker */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest mb-2" style={{ color: tk.textSec }}>Icon</p>
        <div className="flex flex-wrap gap-2">
          {iconOptions.map((n) => (
            <button
              key={n}
              onClick={() => setForm((f) => ({ ...f, iconName: n }))}
              className="w-11 h-11 rounded-xl flex items-center justify-center transition-all border"
              style={n === form.iconName
                ? { borderColor: accentColor, background: `${accentColor}22`, color: accentColor, boxShadow: `0 0 0 2px ${accentColor}55` }
                : { borderColor: tk.borderMid, background: tk.surface2, color: tk.textSec }}
            >
              <CatIcon name={n} size={20} strokeWidth={2} />
            </button>
          ))}
        </div>
      </div>

      {/* Name */}
      <input
        type="text"
        placeholder="Habit name (or pick from above)"
        value={form.name}
        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        className="w-full rounded-xl px-4 py-3 focus:outline-none transition-colors"
        style={{ background: tk.surface2, border: `1px solid ${tk.borderMid}`, color: tk.text }}
        onFocus={(e) => { e.target.style.borderColor = accentColor; }}
        onBlur={(e) => { e.target.style.borderColor = tk.borderMid; }}
      />

      {/* Difficulty */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest mb-2" style={{ color: tk.textSec }}>Difficulty · Affects XP</p>
        <div className="flex gap-2">
          {(["easy", "medium", "hard"] as Difficulty[]).map((d) => {
            const color = DIFF_COLORS[d];
            const sel = form.difficulty === d;
            return (
              <button
                key={d}
                onClick={() => setForm((f) => ({ ...f, difficulty: d }))}
                className="flex-1 py-3 rounded-xl border text-sm font-semibold transition-all"
                style={sel
                  ? { borderColor: color, background: `${color}18`, color }
                  : { borderColor: tk.borderMid, color: tk.textSec, background: tk.surface2 }}
              >
                {DIFF_LABELS[d].label}
                <span className="block text-xs opacity-70">±{DIFF_LABELS[d].xp} XP</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Schedule */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest mb-2" style={{ color: tk.textSec }}>Schedule</p>
        <div className="flex gap-2 mb-3">
          {(["daily", "weekly", "weekdays"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setForm((f) => ({ ...f, scheduleType: t }))}
              className="flex-1 py-2.5 rounded-xl border text-sm font-semibold transition-all"
              style={form.scheduleType === t
                ? { borderColor: tk.accent, background: `${tk.accent}18`, color: tk.accent }
                : { borderColor: tk.borderMid, color: tk.textSec, background: tk.surface2 }}
            >
              {t === "weekdays" ? "Pick days" : t === "weekly" ? "N / week" : "Daily"}
            </button>
          ))}
        </div>
        {form.scheduleType === "weekly" && (
          <div className="flex items-center gap-3">
            <input type="range" min={1} max={7} value={form.weeklyCount}
              onChange={(e) => setForm((f) => ({ ...f, weeklyCount: Number(e.target.value) }))}
              className="flex-1" />
            <span className="font-bold" style={{ color: tk.accent }}>{form.weeklyCount}× / week</span>
          </div>
        )}
        {form.scheduleType === "weekdays" && (
          <div className="grid grid-cols-7 gap-1">
            {WEEKDAYS.map((d, i) => {
              const sel = form.weekdays.includes(i);
              return (
                <button
                  key={d}
                  onClick={() => setForm((f) => ({
                    ...f,
                    weekdays: f.weekdays.includes(i) ? f.weekdays.filter((x) => x !== i) : [...f.weekdays, i].sort(),
                  }))}
                  className="py-2 rounded-lg text-xs font-bold transition-all"
                  style={sel
                    ? { background: tk.accent, color: "#fff" }
                    : { background: tk.surface2, color: tk.textSec }}
                >
                  {d}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function HabitsPage() {
  const { habits, addHabit, removeHabit, updateHabit } = useHabitStore();
  const { categories } = useCategoryStore();

  const [showForm, setShowForm] = useState(false);
  const [addForm, setAddForm] = useState<FormState>(() => defaultForm(categories[0]?.id ?? "physical"));

  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [editForm, setEditForm] = useState<FormState | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  function handleAdd() {
    if (!addForm.name.trim()) return;
    addHabit(formToHabit(addForm));
    setAddForm(defaultForm(categories[0]?.id ?? "physical"));
    setShowForm(false);
  }

  function openEdit(h: Habit) {
    setEditingHabit(h);
    setEditForm(habitToForm(h));
  }

  function handleSaveEdit() {
    if (!editingHabit || !editForm?.name.trim()) return;
    updateHabit(editingHabit.id, formToHabit(editForm));
    setEditingHabit(null);
    setEditForm(null);
  }

  const { theme } = useSettingsStore();
  const tk = getTheme(theme);

  return (
    <div className="p-4 space-y-6 pb-28">
      <div className="pt-4 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: tk.textSec }}>Manage</p>
          <h1 className="text-[22px] font-extrabold tracking-tight" style={{ color: tk.text }}>Habits</h1>
        </div>
        {/* Gradient border cancel/add button */}
        <div style={{ borderRadius: 999, padding: 1, background: `linear-gradient(90deg, ${tk.accent}, ${tk.accent2})` }}>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 font-bold text-sm transition-all"
            style={{ borderRadius: 999, background: tk.bg, color: tk.accent }}
          >
            {showForm ? "Cancel" : "+ Add"}
          </button>
        </div>
      </div>

      {/* Add form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl p-4" style={tk.card}>
              <HabitFormFields form={addForm} setForm={setAddForm} categories={categories} />
              {/* Add Habit — gradient border pill */}
              <div className="mt-4" style={{ borderRadius: 999, padding: 1, background: addForm.name.trim() ? `linear-gradient(90deg, ${tk.accent}, ${tk.accent2})` : tk.borderMid }}>
                <button
                  onClick={handleAdd}
                  disabled={!addForm.name.trim()}
                  className="w-full py-3 font-bold transition-all"
                  style={{ borderRadius: 999, background: tk.bg, color: addForm.name.trim() ? tk.accent : tk.textMuted }}
                >
                  Add Habit
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Habits grouped by category */}
      {categories.map((cat) => {
        const group = habits.filter((h) => h.categoryId === cat.id);
        if (!group.length) return null;
        return (
          <div key={cat.id} className="space-y-2">
            <div className="flex items-center gap-2">
              <CatIcon name={cat.iconName} size={16} style={{ color: cat.color }} />
              <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: cat.color }}>{cat.name}</h3>
            </div>
            <AnimatePresence>
              {group.map((h) => (
                <motion.div
                  key={h.id}
                  layout
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  className="flex items-center gap-3 rounded-2xl p-4"
                  style={{ ...tk.card, borderLeft: `3px solid ${cat.color}` }}
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${cat.color}22`, color: cat.color }}>
                    <CatIcon name={h.iconName} size={20} strokeWidth={2} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate" style={{ color: tk.text }}>{h.name}</p>
                    <p className="text-xs" style={{ color: tk.textSec }}>
                      {h.difficulty} · {describeSchedule(h.schedule)} · ±{XP_PER_DIFFICULTY[h.difficulty]} XP
                    </p>
                  </div>

                  {confirmDelete === h.id ? (
                    <div className="flex gap-2 flex-shrink-0">
                      <button onClick={() => { removeHabit(h.id); setConfirmDelete(null); }} className="px-3 py-1 rounded-lg text-sm font-semibold text-white" style={{ background: "#FF6B6B" }}>Delete</button>
                      <button onClick={() => setConfirmDelete(null)} className="px-3 py-1 rounded-lg text-sm" style={{ background: tk.surface2, color: tk.textSec }}>Cancel</button>
                    </div>
                  ) : (
                    <div className="flex gap-2 flex-shrink-0">
                      <button onClick={() => openEdit(h)} className="p-1 transition-colors" style={{ color: tk.textSec }}><Pencil size={16} /></button>
                      <button onClick={() => setConfirmDelete(h.id)} className="p-1 transition-colors" style={{ color: tk.textSec }}><X size={16} /></button>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        );
      })}

      {habits.length === 0 && !showForm && (
        <div className="text-center py-12">
          <div className="text-5xl mb-3">📋</div>
          <p style={{ color: tk.textSec }}>No habits yet. Add one to get started!</p>
        </div>
      )}

      {/* Edit modal */}
      <AnimatePresence>
        {editingHabit && editForm && (
          <motion.div
            className="fixed inset-0 backdrop-blur-sm z-50 flex items-end justify-center"
            style={{ background: "rgba(0,0,0,0.75)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => { setEditingHabit(null); setEditForm(null); }}
          >
            <motion.div
              className="w-full max-w-lg p-5 pb-10 space-y-4 max-h-[90vh] overflow-y-auto"
              style={{ background: tk.surface, borderTop: `1px solid ${tk.borderMid}`, borderRadius: "24px 24px 0 0" }}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold" style={{ color: tk.text }}>Edit Habit</h3>
                <button onClick={() => { setEditingHabit(null); setEditForm(null); }}>
                  <X size={20} style={{ color: tk.textSec }} />
                </button>
              </div>
              <HabitFormFields
                form={editForm}
                setForm={(updater) => setEditForm((prev) => (prev ? updater(prev) : prev))}
                categories={categories}
                isEdit
              />
              <div style={{ borderRadius: 999, padding: 1, background: editForm.name.trim() ? `linear-gradient(90deg, ${tk.accent}, ${tk.accent2})` : tk.borderMid }}>
                <button
                  onClick={handleSaveEdit}
                  disabled={!editForm.name.trim()}
                  className="w-full py-3 font-bold transition-all"
                  style={{ borderRadius: 999, background: tk.surface, color: editForm.name.trim() ? tk.accent : tk.textMuted }}
                >
                  Save Changes
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── CustomCategoryForm ────────────────────────────────────────────────────────
function CustomCategoryForm({
  onCreated, addCustomCategory,
}: {
  onCreated: (id: string) => void;
  addCustomCategory: (c: { id: string; name: string; color: string; accent: string; iconName: string }) => void;
}) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(CUSTOM_COLOR_PALETTE[0]);
  const [iconName, setIconName] = useState("Star");

  function handleCreate() {
    if (!name.trim()) return;
    const id = `custom-${Date.now()}`;
    addCustomCategory({ id, name: name.trim(), color, accent: color, iconName });
    onCreated(id);
  }

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="overflow-hidden mt-3"
    >
      <div className="bg-gray-950 border border-gray-700 rounded-xl p-3 space-y-3">
        <input
          type="text" placeholder="Category name" value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
        />
        <div className="flex flex-wrap gap-1">
          {CUSTOM_COLOR_PALETTE.map((c) => (
            <button
              key={c} onClick={() => setColor(c)}
              className={cn("w-7 h-7 rounded-lg transition-all", color === c ? "ring-2 ring-white scale-110" : "")}
              style={{ background: c }}
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {ICONS_BY_CATEGORY._custom.map((n) => (
            <button
              key={n} onClick={() => setIconName(n)}
              className={cn("w-9 h-9 rounded-lg flex items-center justify-center border", iconName === n ? "border-white text-white" : "border-gray-700 text-gray-400")}
              style={iconName === n ? { background: color } : {}}
            >
              <CatIcon name={n} size={16} />
            </button>
          ))}
        </div>
        <button onClick={handleCreate} disabled={!name.trim()}
          className="w-full py-2 rounded-lg bg-yellow-500 text-black text-sm font-bold disabled:opacity-40">
          Create Category
        </button>
      </div>
    </motion.div>
  );
}
