import type { CSSProperties } from "react";

export interface ThemeTokens {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  borderMid: string;
  accent: string;
  accent2: string;
  text: string;
  textSec: string;
  textMuted: string;
  navBg: string;
  card: CSSProperties;
}

// Nebula dark — deep indigo base, 7-color category system, coral CTA
export const DARK: ThemeTokens = {
  bg:        "#0F0F24",
  surface:   "#191932",
  surface2:  "#20203E",
  border:    "rgba(255,255,255,0.06)",
  borderMid: "#2A2A50",
  accent:    "#FF6B6B",
  accent2:   "#5B8DEF",
  text:      "#E8E8FF",
  textSec:   "#6B6BAA",
  textMuted: "#2E2E58",
  navBg:     "rgba(15,15,36,0.90)",
  card: {
    background: "linear-gradient(160deg, #20203E 0%, #191932 100%)",
    border: "1px solid rgba(255,255,255,0.06)",
  },
};

export const LIGHT: ThemeTokens = {
  bg:        "#F2F2F7",
  surface:   "#FFFFFF",
  surface2:  "#F2F2F7",
  border:    "rgba(0,0,0,0.06)",
  borderMid: "#C6C6C8",
  accent:    "#FF6B6B",
  accent2:   "#5B8DEF",
  text:      "#000000",
  textSec:   "#6C6C70",
  textMuted: "#AEAEB2",
  navBg:     "rgba(242,242,247,0.92)",
  card: {
    background: "#FFFFFF",
    border: "none",
    boxShadow: "0 1px 3px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.06)",
  },
};

export function getTheme(mode: "dark" | "light"): ThemeTokens {
  return mode === "dark" ? DARK : LIGHT;
}
