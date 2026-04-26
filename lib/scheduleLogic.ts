// Schedule model: daily | weekly N | specific weekdays.
// Weekday ints: 0 = Sunday ... 6 = Saturday (matches Date.getDay()).

export type Schedule =
  | { type: "daily" }
  | { type: "weekly"; count: number }            // N times per week (any N days)
  | { type: "weekdays"; days: number[] };        // specific weekdays

export function todayStr(d: Date = new Date()): string {
  return d.toISOString().split("T")[0];
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function daysBetween(a: string, b: string): string[] {
  // returns dates strictly between a and b (exclusive of a, inclusive of b)
  const out: string[] = [];
  const start = parseDate(a);
  const end = parseDate(b);
  const cur = new Date(start);
  cur.setDate(cur.getDate() + 1);
  while (cur <= end) {
    out.push(todayStr(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

// Week key = YYYY-W## based on Monday-start weeks.
export function weekKey(dateStr: string): string {
  const d = parseDate(dateStr);
  // ISO week calculation
  const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const weekNo = 1 + Math.round(
    ((target.getTime() - firstThursday.getTime()) / 86400000 - 3 + ((firstThursday.getUTCDay() || 7) - 1)) / 7
  );
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

// Is this habit's schedule "active" on a given day? (ie. is it expected)
export function isScheduledOn(schedule: Schedule, dateStr: string): boolean {
  if (schedule.type === "daily") return true;
  if (schedule.type === "weekdays") {
    return schedule.days.includes(parseDate(dateStr).getDay());
  }
  // weekly N: always "scheduled" in the sense that it counts toward week's quota;
  // decay logic handles end-of-week shortfall separately.
  return true;
}

export function describeSchedule(s: Schedule): string {
  if (s.type === "daily") return "Every day";
  if (s.type === "weekly") return `${s.count}× / week`;
  if (s.type === "weekdays") {
    const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return s.days.map((d) => names[d]).join(" · ");
  }
  return "";
}
