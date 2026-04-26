"use client";
import { Sun, Moon } from "lucide-react";
import { motion } from "framer-motion";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getTheme } from "@/lib/theme";

export function SettingsBar() {
  const { lang, theme, setLang, setTheme } = useSettingsStore();
  const isDark = theme === "dark";
  const tk = getTheme(theme);

  return (
    <div className="fixed top-12 z-50 flex items-center gap-2"
      style={{ [lang === "ar" ? "left" : "right"]: 12 }}>
      {/* Language pill */}
      <button
        onClick={() => setLang(lang === "en" ? "ar" : "en")}
        className="flex items-center rounded-full overflow-hidden text-[11px] font-black border"
        style={{ background: tk.surface, borderColor: tk.borderMid }}
      >
        <span className="px-2.5 py-1.5 transition-all"
          style={{ background: lang === "en" ? "#3b82f6" : "transparent", color: lang === "en" ? "#fff" : tk.textSec }}>
          EN
        </span>
        <span className="px-2.5 py-1.5 transition-all"
          style={{ background: lang === "ar" ? "#3b82f6" : "transparent", color: lang === "ar" ? "#fff" : tk.textSec }}>
          AR
        </span>
      </button>

      {/* Theme toggle */}
      <motion.button
        onClick={() => setTheme(isDark ? "light" : "dark")}
        whileTap={{ scale: 0.88 }}
        className="w-8 h-8 rounded-full flex items-center justify-center border"
        style={{ background: tk.surface, borderColor: tk.borderMid }}
      >
        {isDark
          ? <Sun size={14} className="text-yellow-400" />
          : <Moon size={14} className="text-indigo-500" />}
      </motion.button>
    </div>
  );
}
