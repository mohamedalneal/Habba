"use client";

const palettes = [
  {
    name: "Nebula",
    tagline: "Deep indigo · 7 vivid category hues · coral CTA",
    bg: "#0F0F24",
    surface: "#191932",
    surface2: "#20203E",
    border: "#2A2A50",
    accent: "#FF6B6B",
    accentSoft: "rgba(255,107,107,0.14)",
    text: "#E8E8FF",
    textSec: "#6B6BAA",
    textMuted: "#2E2E58",
    rings: ["#FF6B6B", "#FF8FA3", "#5B8DEF", "#A78EF5", "#3ECFA0", "#FFB347", "#38D1F0"],
  },
  {
    name: "Obsidian",
    tagline: "Near-black · Warm gold accent",
    bg: "#0C0C0C",
    surface: "#161616",
    surface2: "#202020",
    border: "#2A2A2A",
    accent: "#C9A84C",
    accentSoft: "rgba(201,168,76,0.12)",
    text: "#F0EDE8",
    textSec: "#666666",
    textMuted: "#333333",
    rings: ["#C9A84C", "#A89060", "#8A7450", "#6E5C40", "#524430", "#3A3020", "#C9A84C"],
  },
  {
    name: "Graphite",
    tagline: "Neutral base · Single blue accent",
    bg: "#080810",
    surface: "#101018",
    surface2: "#18182A",
    border: "#242438",
    accent: "#4B7BFF",
    accentSoft: "rgba(75,123,255,0.12)",
    text: "#EEEEFF",
    textSec: "#5A5A78",
    textMuted: "#2E2E48",
    rings: ["#4B7BFF", "#6B8FFF", "#3B6BE8", "#2B55C8", "#5B7FEE", "#7B9FFF", "#4B7BFF"],
  },
  {
    name: "Carbon",
    tagline: "Pure black · Refined warm white",
    bg: "#080808",
    surface: "#111111",
    surface2: "#1A1A1A",
    border: "#242424",
    accent: "#E8E0D0",
    accentSoft: "rgba(232,224,208,0.1)",
    text: "#F5F5F5",
    textSec: "#555555",
    textMuted: "#2E2E2E",
    rings: ["#E8E0D0", "#CCC4B4", "#B0A898", "#948C7C", "#787060", "#5C5448", "#E8E0D0"],
  },
];

const CATS = ["Physical", "Social", "Professional", "Spiritual", "Financial", "Mental", "Hobbies"];

function Ring({ color, pct, size = 52 }: { color: string; pct: number; size?: number }) {
  const sw = 4;
  const r = (size - sw) / 2;
  const circ = 2 * Math.PI * r;
  const dash = circ * pct;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={sw} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={sw}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" />
    </svg>
  );
}

function MockHome({ p }: { p: typeof palettes[0] }) {
  // Frosted card style matching the reference's elevated surface
  const card = {
    background: `linear-gradient(160deg, ${p.surface2} 0%, ${p.surface} 100%)`,
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 18,
  };

  return (
    <div style={{
      position: "relative",
      overflow: "hidden",
      background: p.bg,
      borderRadius: 36,
      padding: "24px 20px",
      width: 320,
      fontFamily: "system-ui, -apple-system, sans-serif",
      border: `1px solid ${p.border}`,
    }}>
      {/* Ambient background glow — very subtle, like reference */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        background: `radial-gradient(ellipse 70% 50% at 80% 0%, ${p.accent}12 0%, transparent 70%),
                     radial-gradient(ellipse 60% 40% at 10% 90%, ${p.rings[2]}0C 0%, transparent 65%)`,
      }} />

      {/* Header */}
      <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 22 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: p.textSec, marginBottom: 5 }}>
            Saturday, Apr 26
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: p.text, lineHeight: 1.1, letterSpacing: "-0.02em" }}>Good morning</div>
          <div style={{ fontSize: 13, color: p.textSec, marginTop: 3 }}>4 of 7 habits done</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.15em", color: p.textSec, marginBottom: 2 }}>Level</div>
          <div style={{ fontSize: 34, fontWeight: 900, lineHeight: 1, color: p.accent, letterSpacing: "-0.02em" }}>3</div>
          <div style={{ fontSize: 10, fontWeight: 600, color: p.accent, marginTop: 3, letterSpacing: "0.06em" }}>Bronze</div>
        </div>
      </div>

      {/* Hub */}
      <div style={{ position: "relative", width: 272, height: 272, margin: "0 auto 18px" }}>
        {/* Soft glow behind hub center */}
        <div style={{
          position: "absolute", left: "50%", top: "50%",
          transform: "translate(-50%, -50%)",
          width: 120, height: 120, borderRadius: "50%",
          background: `radial-gradient(circle, ${p.accent}18 0%, transparent 70%)`,
          filter: "blur(12px)",
          pointerEvents: "none",
        }} />
        {CATS.map((cat, i) => {
          const n = 7;
          const orbitR = 88;
          const a = (-90 + i * (360 / n)) * (Math.PI / 180);
          const x = 136 + orbitR * Math.cos(a);
          const y = 136 + orbitR * Math.sin(a);
          const color = p.rings[i];
          const pct = [1, 0.6, 0.3, 0.8, 0.5, 1, 0.4][i];
          return (
            <div key={cat} style={{ position: "absolute", left: x - 26, top: y - 26, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
              <div style={{ position: "relative", width: 52, height: 52 }}>
                {/* Color glow behind each ring */}
                <div style={{
                  position: "absolute", inset: 4, borderRadius: "50%",
                  background: `radial-gradient(circle, ${color}22 0%, transparent 70%)`,
                  filter: "blur(4px)",
                }} />
                <Ring color={color} pct={pct} size={52} />
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: color, boxShadow: `0 0 6px ${color}` }} />
                </div>
              </div>
              <div style={{ fontSize: 8, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color, opacity: 0.85 }}>
                {cat.slice(0, 5)}
              </div>
            </div>
          );
        })}
        {/* Center */}
        <div style={{ position: "absolute", left: 136 - 44, top: 136 - 44, width: 88, height: 88 }}>
          <Ring color={p.accent} pct={0.57} size={88} />
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: p.text, lineHeight: 1 }}>4</div>
            <div style={{ fontSize: 7, textTransform: "uppercase", letterSpacing: "0.1em", color: p.textSec, marginTop: 2 }}>Done</div>
          </div>
        </div>
      </div>

      {/* Progress bar — gradient fill */}
      <div style={{ position: "relative", marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: p.text, letterSpacing: "-0.01em" }}>Daily Progress</div>
            <div style={{ fontSize: 11, color: p.textSec, marginTop: 1 }}>Keep the streak going</div>
          </div>
          <div style={{ fontSize: 22, fontWeight: 900, color: p.text, letterSpacing: "-0.02em" }}>57%</div>
        </div>
        <div style={{ height: 5, borderRadius: 999, background: p.surface2, overflow: "hidden" }}>
          <div style={{
            height: "100%", width: "57%", borderRadius: 999,
            background: `linear-gradient(90deg, ${p.accent}, ${p.rings[2]})`,
            boxShadow: `0 0 8px ${p.accent}55`,
          }} />
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 18 }}>
        {[
          ["🔥", "1", "Day Streak", p.rings[0]],
          ["✓", "4", "Habits", p.rings[4]],
          ["⚡", "+80", "XP Today", p.rings[2]],
        ].map(([icon, val, label, color]) => (
          <div key={label as string} style={{ ...card, padding: "12px 8px", textAlign: "center" }}>
            <div style={{ fontSize: 14, marginBottom: 4 }}>{icon}</div>
            <div style={{ fontSize: 18, fontWeight: 900, color: color as string, lineHeight: 1, letterSpacing: "-0.01em" }}>{val}</div>
            <div style={{ fontSize: 8, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: p.textSec, marginTop: 5 }}>{label}</div>
            {/* Accent underline like reference indicators */}
            <div style={{ height: 2, borderRadius: 999, background: `linear-gradient(90deg, ${color as string}, transparent)`, marginTop: 8, opacity: 0.6 }} />
          </div>
        ))}
      </div>

      {/* Today tasks */}
      <div style={{ position: "relative", marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: p.text, letterSpacing: "-0.01em" }}>Today</div>
            <div style={{ fontSize: 11, color: p.textSec, marginTop: 1 }}>3 remaining</div>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          {[
            { name: "Gym", done: true, color: p.rings[0] },
            { name: "Journal", done: false, color: p.rings[6] },
            { name: "Read", done: false, color: p.rings[5] },
            { name: "Meditate", done: true, color: p.rings[3] },
            { name: "Walk", done: false, color: p.rings[0] },
            { name: "Budget", done: false, color: p.rings[4] },
          ].map(({ name, done, color }) => (
            <div key={name} style={{
              background: done
                ? `linear-gradient(160deg, ${color}22 0%, ${color}0A 100%)`
                : `linear-gradient(160deg, ${p.surface2} 0%, ${p.surface} 100%)`,
              border: `1px solid ${done ? color + "40" : "rgba(255,255,255,0.05)"}`,
              borderRadius: 16,
              padding: "14px 8px",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
            }}>
              <div style={{
                width: 34, height: 34, borderRadius: 10,
                background: `linear-gradient(135deg, ${color}30, ${color}10)`,
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: done ? `0 2px 8px ${color}30` : "none",
              }}>
                {done
                  ? <span style={{ color: color, fontSize: 15, fontWeight: 700 }}>✓</span>
                  : <div style={{ width: 7, height: 7, borderRadius: "50%", background: color, opacity: 0.7 }} />}
              </div>
              <div style={{ fontSize: 10, fontWeight: 600, color: done ? p.textSec : p.text, textAlign: "center", textDecoration: done ? "line-through" : "none" }}>{name}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Add habit — solid gradient fill like the reference's coral + button */}
      <div style={{
        borderRadius: 16, padding: "13px",
        background: `linear-gradient(135deg, ${p.accent}, ${p.rings[2]})`,
        textAlign: "center", fontSize: 13, fontWeight: 700,
        letterSpacing: "0.1em", textTransform: "uppercase", color: "#fff",
        boxShadow: `0 4px 20px ${p.accent}40`,
      }}>
        + Add Habit
      </div>
    </div>
  );
}

export default function Mockup() {
  return (
    <div style={{ minHeight: "100vh", background: "radial-gradient(ellipse 80% 50% at 50% -10%, #1A1A40 0%, #050508 55%)", padding: "40px 24px", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <h1 style={{ color: "#fff", fontSize: 28, fontWeight: 900, marginBottom: 8, letterSpacing: "-0.02em" }}>
          Home Page — Palette Mockups
        </h1>
        <p style={{ color: "#555", fontSize: 14, marginBottom: 16 }}>
          Four directions — pick one before we change the app.
        </p>
        <div style={{ background: "#191932", border: "1px solid #2A2A50", borderRadius: 14, padding: "14px 18px", marginBottom: 48, maxWidth: 520 }}>
          <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "#FF6B6B", marginBottom: 6 }}>★ NEW — Nebula</div>
          <div style={{ fontSize: 13, color: "#9999CC", lineHeight: 1.6 }}>
            Deep indigo base (like the Space Coin reference) with <strong style={{ color: "#E8E8FF" }}>7 distinct vivid colors</strong> for each habit category. Coral CTA. Premium & legible.
          </div>
        </div>

        <div style={{ display: "flex", gap: 40, flexWrap: "wrap", alignItems: "flex-start" }}>
          {palettes.map((p) => (
            <div key={p.name}>
              {/* Palette header */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 22, fontWeight: 900, color: p.accent, marginBottom: 4 }}>{p.name}</div>
                <div style={{ fontSize: 13, color: "#555", marginBottom: 16 }}>{p.tagline}</div>

                {/* Swatches */}
                <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                  {[p.bg, p.surface, p.surface2, p.border, p.accent, p.text, p.textSec].map((c, i) => (
                    <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 10, background: c, border: "1px solid #222" }} />
                      <div style={{ fontSize: 8, color: "#444", fontFamily: "monospace" }}>{c.replace("rgba(", "").slice(0, 7)}</div>
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 6, marginBottom: 4, flexWrap: "wrap" }}>
                  {["Physical", "Social", "Pro", "Spirit", "Finance", "Mental", "Hobbies"].map((cat, i) => (
                    <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                      <div style={{ width: 22, height: 22, borderRadius: "50%", background: p.rings[i], border: "1px solid #222" }} />
                      <div style={{ fontSize: 7, color: "#555", fontFamily: "monospace", textAlign: "center" }}>{cat}</div>
                    </div>
                  ))}
                </div>
              </div>

              <MockHome p={p} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
