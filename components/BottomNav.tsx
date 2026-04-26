"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ListChecks, BarChart2, Gift, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProgressStore } from "@/store/useProgressStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getTheme } from "@/lib/theme";
import { t } from "@/lib/i18n";

export function BottomNav() {
  const path = usePathname();
  const tickets = useProgressStore((s) => s.spinTickets.length);
  const { lang, theme } = useSettingsStore();
  const tk = getTheme(theme);

  const NAV = [
    { href: "/",         label: t(lang, "nav_today"),    Icon: Home },
    { href: "/habits",   label: t(lang, "nav_habits"),   Icon: ListChecks },
    { href: "/progress", label: t(lang, "nav_progress"), Icon: BarChart2 },
    { href: "/rewards",  label: t(lang, "nav_rewards"),  Icon: Gift },
    { href: "/wheel",    label: t(lang, "nav_spin"),      Icon: Zap },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 backdrop-blur border-t z-40"
      style={{ background: tk.navBg, borderColor: tk.borderMid }}
    >
      <div className="flex max-w-lg mx-auto">
        {NAV.map(({ href, label, Icon }) => {
          const active = path === href;
          const isWheel = href === "/wheel";
          const activeColor = isWheel ? tk.accent : tk.accent2;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex-1 flex flex-col items-center py-3 gap-1.5 text-[10px] font-semibold tracking-wide transition-all relative"
              )}
              style={{ color: active ? activeColor : tk.textSec }}
            >
              <Icon size={22} strokeWidth={active ? 2.2 : 1.6} style={active ? { color: activeColor } : undefined} />
              <span>{label}</span>
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full"
                  style={{ background: activeColor }} />
              )}
              {isWheel && tickets > 0 && (
                <span className="absolute top-2 right-1/4 bg-yellow-500 text-black text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                  {tickets > 9 ? "9+" : tickets}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
