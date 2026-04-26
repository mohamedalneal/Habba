"use client";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

interface RingProgressProps {
  pct: number;
  color: string;
  size: number;
  strokeWidth?: number;
  children?: ReactNode;
  trackColor?: string;
}

export function RingProgress({
  pct, color, size, strokeWidth = 4, children,
  trackColor = "#1f2937",
}: RingProgressProps) {
  const clamped = Math.min(1, Math.max(0, pct));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - clamped);
  const nearComplete = clamped >= 0.8 && clamped < 1;
  const complete = clamped >= 1;

  const tipAngle = (-90 + 360 * clamped) * (Math.PI / 180);
  const tipX = size / 2 + r * Math.cos(tipAngle);
  const tipY = size / 2 + r * Math.sin(tipAngle);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0" style={{ overflow: "visible" }}>
        {/* Colored track */}
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke={trackColor} strokeWidth={strokeWidth}
        />
        {/* Filled arc */}
        <motion.circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          animate={nearComplete ? { opacity: [1, 0.35, 1] } : { opacity: 1 }}
          transition={
            nearComplete
              ? { repeat: Infinity, duration: 1.3, ease: "easeInOut" }
              : { duration: 0.45, ease: "easeOut" }
          }
        />
        {/* Glowing tip dot */}
        {clamped > 0.02 && clamped < 0.98 && (
          <circle cx={tipX} cy={tipY} r={strokeWidth * 0.7} fill={color} />
        )}
      </svg>
      <div className="relative z-10 flex items-center justify-center">
        {complete ? (
          <Check size={Math.round(size * 0.26)} style={{ color }} strokeWidth={2.5} />
        ) : (
          children
        )}
      </div>
    </div>
  );
}
