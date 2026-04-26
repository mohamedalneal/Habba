import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { createElement } from "react";
import {
  Dumbbell, Users, Briefcase, Sparkles, Wallet, Brain, Palette,
  Apple, Bed, HeartHandshake, Coffee, Phone, Laptop, Target, Send,
  BookOpen, Headphones, Lightbulb, PiggyBank, TrendingUp, Moon,
  Flower2, Hand, Guitar, Gamepad2, Camera, PenTool, Bike, Trophy,
  Zap, Globe, Shield, Leaf, Flame, Star, Smile, Music, Film, Book,
} from "lucide-react";

export type CategoryId =
  | "physical" | "social" | "professional" | "spiritual"
  | "financial" | "mental" | "hobbies" | (string & {});

export interface Category {
  id: string;
  name: string;
  color: string;           // hex
  accent: string;          // hex, brighter
  iconName: string;        // Lucide icon key (registry)
  isCustom?: boolean;
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "physical",     name: "Wellbeing",    color: "#FF6B6B", accent: "#FF8C8C", iconName: "Dumbbell" },
  { id: "social",       name: "Social",       color: "#FF8FA3", accent: "#FFA8BB", iconName: "Users" },
  { id: "professional", name: "Professional", color: "#5B8DEF", accent: "#7BA8FF", iconName: "Briefcase" },
  { id: "spiritual",    name: "Spiritual",    color: "#A78EF5", accent: "#BBA8FF", iconName: "Sparkles" },
  { id: "financial",    name: "Financial",    color: "#3ECFA0", accent: "#5EDFB5", iconName: "Wallet" },
  { id: "mental",       name: "Mental",       color: "#FFB347", accent: "#FFC870", iconName: "Brain" },
  { id: "hobbies",      name: "Purpose",      color: "#38D1F0", accent: "#5ADEFF", iconName: "Palette" },
];

// Icon registry so we can persist a string name in localStorage then render.
export const ICON_REGISTRY: Record<string, LucideIcon> = {
  Dumbbell, Users, Briefcase, Sparkles, Wallet, Brain, Palette,
  Apple, Bed, HeartHandshake, Coffee, Phone, Laptop, Target, Send,
  BookOpen, Headphones, Lightbulb, PiggyBank, TrendingUp, Moon,
  Flower2, Hand, Guitar, Gamepad2, Camera, PenTool, Bike, Trophy,
  Zap, Globe, Shield, Leaf, Flame, Star, Smile, Music, Film, Book,
};

export function getIcon(name: string): LucideIcon {
  return ICON_REGISTRY[name] ?? Star;
}

export function CatIcon({ name, ...props }: { name: string } & ComponentProps<LucideIcon>) {
  const Comp = ICON_REGISTRY[name] ?? Star;
  return createElement(Comp, props);
}

// Curated icon options per category for the picker.
export const ICONS_BY_CATEGORY: Record<string, string[]> = {
  physical:     ["Dumbbell", "Bike", "Apple", "Bed", "Moon", "Flame", "Zap", "Trophy"],
  social:       ["Users", "HeartHandshake", "Phone", "Coffee", "Smile", "Hand", "Camera"],
  professional: ["Briefcase", "Laptop", "Target", "Send", "TrendingUp", "Globe", "PenTool"],
  spiritual:    ["Sparkles", "Flower2", "Hand", "Moon", "Leaf", "Star", "Shield"],
  financial:    ["Wallet", "PiggyBank", "TrendingUp", "Target"],
  mental:       ["Brain", "BookOpen", "Headphones", "Lightbulb", "PenTool", "Book"],
  hobbies:      ["Palette", "Guitar", "Gamepad2", "Camera", "Music", "Film", "Book", "PenTool"],
  _custom:      ["Star", "Zap", "Flame", "Target", "Trophy", "Sparkles", "Shield", "Globe", "Leaf", "Smile"],
};

export const CUSTOM_COLOR_PALETTE = [
  "#ef4444", "#f97316", "#f59e0b", "#eab308", "#84cc16",
  "#22c55e", "#10b981", "#14b8a6", "#06b6d4", "#0ea5e9",
  "#3b82f6", "#6366f1", "#8b5cf6", "#a855f7", "#d946ef",
  "#ec4899", "#f43f5e",
];
