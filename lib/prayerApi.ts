// Aladhan API integration — free, no key required.
// Docs: https://aladhan.com/prayer-times-api

export type PrayerName = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";
export const PRAYER_NAMES: PrayerName[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

export const PRAYER_META: Record<PrayerName, { emoji: string; color: string }> = {
  Fajr:    { emoji: "🌅", color: "#60a5fa" },
  Dhuhr:   { emoji: "☀️", color: "#facc15" },
  Asr:     { emoji: "🌤️", color: "#fb923c" },
  Maghrib: { emoji: "🌇", color: "#f97316" },
  Isha:    { emoji: "🌙", color: "#7c3aed" },
};

export interface PrayerTimes {
  date: string;           // YYYY-MM-DD
  times: Record<PrayerName, string>; // "HH:MM" 24h local
  source: "api" | "fallback";
  locationLabel?: string;
}

const FALLBACK_TIMES: Record<PrayerName, string> = {
  Fajr:    "05:30",
  Dhuhr:   "12:30",
  Asr:     "15:45",
  Maghrib: "18:15",
  Isha:    "19:45",
};

export async function fetchPrayerTimes(
  lat: number,
  lon: number,
  date = new Date()
): Promise<PrayerTimes> {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lon}&method=2`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Aladhan fetch failed");
  const data = await res.json();
  const t = data.data.timings;
  return {
    date: `${yyyy}-${mm}-${dd}`,
    times: {
      Fajr:    normalize(t.Fajr),
      Dhuhr:   normalize(t.Dhuhr),
      Asr:     normalize(t.Asr),
      Maghrib: normalize(t.Maghrib),
      Isha:    normalize(t.Isha),
    },
    source: "api",
  };
}

export function fallbackPrayerTimes(date = new Date()): PrayerTimes {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return {
    date: `${yyyy}-${mm}-${dd}`,
    times: { ...FALLBACK_TIMES },
    source: "fallback",
  };
}

function normalize(t: string): string {
  // Aladhan returns "04:41 (EST)" sometimes → keep just HH:MM
  return t.split(" ")[0];
}

export function getCurrentAndNextPrayer(
  times: Record<PrayerName, string>,
  now: Date = new Date()
): { current: PrayerName | null; next: PrayerName; nextAt: Date } {
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  let current: PrayerName | null = null;
  let next: PrayerName = "Fajr";
  let nextMinutes = 24 * 60;

  for (const p of PRAYER_NAMES) {
    const [h, m] = times[p].split(":").map(Number);
    const mins = h * 60 + m;
    if (mins <= minutesNow) {
      current = p;
    } else if (mins < nextMinutes) {
      nextMinutes = mins;
      next = p;
    }
  }

  const nextAt = new Date(now);
  if (nextMinutes >= 24 * 60) {
    // next is tomorrow's Fajr
    nextAt.setDate(nextAt.getDate() + 1);
    const [h, m] = times.Fajr.split(":").map(Number);
    nextAt.setHours(h, m, 0, 0);
    next = "Fajr";
  } else {
    nextAt.setHours(Math.floor(nextMinutes / 60), nextMinutes % 60, 0, 0);
  }
  return { current, next, nextAt };
}
