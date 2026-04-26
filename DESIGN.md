# Design System — Casino Habit Tracker

## Palette (Nebula Dark)

| Token | Hex | Usage |
|---|---|---|
| `bg` | `#0F0F24` | Page background |
| `surface` | `#191932` | Cards, modals |
| `surface2` | `#20203E` | Input fields, tab bars |
| `border` | `rgba(255,255,255,0.06)` | Card borders |
| `borderMid` | `#2A2A50` | Dividers, inactive borders |
| `accent` | `#FF6B6B` | Coral — primary CTA, active states |
| `accent2` | `#5B8DEF` | Blue — secondary, gradients |
| `text` | `#E8E8FF` | Primary text |
| `textSec` | `#6B6BAA` | Secondary / labels |
| `textMuted` | `#2E2E58` | Placeholder / disabled |

## Category Ring Colors

| Category | Color | Accent |
|---|---|---|
| Physical | `#FF6B6B` | `#FF8C8C` |
| Social | `#FF8FA3` | `#FFA8BB` |
| Professional | `#5B8DEF` | `#7BA8FF` |
| Spiritual | `#A78EF5` | `#BBA8FF` |
| Financial | `#3ECFA0` | `#5EDFB5` |
| Mental | `#FFB347` | `#FFC870` |
| Hobbies | `#38D1F0` | `#5ADEFF` |

## Semantic Colors

| Purpose | Color |
|---|---|
| Done / success | `#3ECFA0` (Nebula teal) |
| Missed / error | `#FF3B30` (red) |
| Next prayer / active | `#5B8DEF` (blue) |
| Warning | `#FFB347` (amber) |

## Card Style

```ts
tk.card = {
  background: "linear-gradient(160deg, #20203E 0%, #191932 100%)",
  border: "1px solid rgba(255,255,255,0.06)",
}
```

Always spread `...tk.card` as inline style. Never use a flat background color for cards.

## Gradient Border Pill Button

Wrapper div carries the gradient; inner element has solid bg to punch it out:

```tsx
<div style={{ padding: 1, borderRadius: 999, background: "linear-gradient(90deg, #FF6B6B, #5B8DEF)", display: "inline-flex" }}>
  <button style={{ borderRadius: 999, background: tk.bg, color: "#FF6B6B", padding: "8px 18px", fontWeight: 700 }}>
    Label
  </button>
</div>
```

Teal→blue variant (used for slot/spin CTA): `linear-gradient(90deg, #3ECFA0, #5B8DEF)`

## Progress Bar

```tsx
<div style={{ background: `linear-gradient(90deg, ${tk.accent}, ${tk.accent2})`, boxShadow: `0 0 8px ${tk.accent}55` }} />
```

Always pair gradient with a matching glow shadow.

## Stat Chip Accent Underline

Absolute bottom strip to add color identity to stat cards:

```tsx
<div className="absolute bottom-0 left-0 right-0 h-[2px]"
  style={{ background: `linear-gradient(90deg, ${color}, transparent)`, opacity: 0.5 }} />
```

## Ambient Background Glow

Fixed overlay, rendered once at the root level (z-0, content at z-10):

```tsx
<div className="fixed inset-0 pointer-events-none z-0" style={{
  background: "radial-gradient(ellipse at 80% 10%, #FF6B6B18 0%, transparent 55%), radial-gradient(ellipse at 20% 90%, #5B8DEF18 0%, transparent 55%)"
}} />
```

## Spinning Wheel

- Flat solid segment colors from `PARTY_PALETTE` in `lib/spinLogic.ts`
- Emoji only at `r * 0.62`, rotated radially (`midAngle + 90`), no text labels
- Outer ring: `#0F0F24` fill + white stroke at 1px opacity
- Font size: 13px (>12 segs) · 16px (>8) · 20px (≤8)

## Confetti Colors

```ts
colors: ["#3ECFA0", "#38D1F0", "#A78EF5", "#FF6B6B", "#fff"]
```

## Typography Scale

| Role | Size | Weight |
|---|---|---|
| Page title | 22px | 800 |
| Section label | 10px uppercase, wide tracking | 600 |
| Card value | 20–24px | 800 |
| Body | 14px | 400 |
| Caption | 10–11px | 400–600 |

## Theme Source

All tokens live in `lib/theme.ts` via `getTheme(theme)`. Always call `const tk = getTheme(theme)` at the top of every page/component — never hardcode palette values except where noted above (semantic colors, confetti).
