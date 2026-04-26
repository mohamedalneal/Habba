"use client";
import { useEffect } from "react";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getTheme } from "@/lib/theme";
import { unlockAudio } from "@/lib/sounds";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { lang, theme } = useSettingsStore();
  const tk = getTheme(theme);

  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    html.setAttribute("lang", lang);
    document.body.style.background = tk.bg;
    document.body.style.color = tk.text;
    document.body.style.fontFamily = lang === "ar"
      ? "var(--font-cairo), Arial, sans-serif"
      : "var(--font-geist), Arial, sans-serif";
  }, [lang, theme, tk.bg, tk.text]);

  // iOS suspends AudioContext aggressively — re-unlock on every touch.
  useEffect(() => {
    const handler = () => unlockAudio();
    document.addEventListener("touchstart", handler, { passive: true });
    document.addEventListener("touchend", handler, { passive: true });
    document.addEventListener("mousedown", handler, { passive: true });
    return () => {
      document.removeEventListener("touchstart", handler);
      document.removeEventListener("touchend", handler);
      document.removeEventListener("mousedown", handler);
    };
  }, []);

  return <>{children}</>;
}
