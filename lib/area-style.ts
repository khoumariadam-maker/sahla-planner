import {
  Activity, BookOpen, Brain, Briefcase, Coffee, Dumbbell, GraduationCap, Heart, HeartPulse, House, Moon, Music, Plane,
  ShoppingBag, Sparkles, Star, Store, Sun, Target, Trophy, User, Wallet, Zap, type LucideIcon,
} from "lucide-react";

/** Icons an area or habit can use (keys are stored in the database). */
export const AREA_ICONS: Record<string, LucideIcon> = {
  store: Store, bag: ShoppingBag, study: GraduationCap, book: BookOpen, brain: Brain, work: Briefcase,
  sport: Dumbbell, health: HeartPulse, heart: Heart, home: House, user: User, wallet: Wallet, moon: Moon,
  sun: Sun, music: Music, travel: Plane, coffee: Coffee, star: Star, zap: Zap, target: Target, trophy: Trophy,
  activity: Activity, sparkles: Sparkles,
};

/** Accent colours for areas (small dots, tints and rings only). A calm, slightly muted set that sits well next to black + Sahla red. */
export const AREA_COLORS = ["#E10600", "#3358D4", "#C27C0E", "#1D8A5F", "#9A4A8C", "#127C8A", "#C23A6B", "#0A0A0A", "#6A8A22", "#B8521F"];

/**
 * The planner is black & white: every area is drawn in ink, areas are told apart by name.
 * The colour saved with each area stays in the database untouched (MONO = false brings colours back).
 */
const MONO = true;
const INK = "#0A0A0A";
const LEGACY: Record<string, string> = {
  "#4F46E5": "#3358D4", "#D97706": "#C27C0E", "#059669": "#1D8A5F", "#7C3AED": "#9A4A8C",
  "#0891B2": "#127C8A", "#DB2777": "#C23A6B", "#65A30D": "#6A8A22", "#EA580C": "#B8521F",
};
export function areaColor(hex: string): string {
  return MONO ? INK : LEGACY[hex.toUpperCase()] ?? hex;
}

/** Grey ramp for graphics that show several areas side by side (first = ink). */
const SHADES = ["#0A0A0A", "#5C5C5C", "#9A9A9A", "#C4C4C4", "#DEDEDE"];
export function shade(i: number): string {
  return SHADES[Math.min(Math.max(0, i), SHADES.length - 1)];
}

export function areaIcon(key: string | undefined): LucideIcon {
  return (key && AREA_ICONS[key]) || Sparkles;
}

/** rgba tint of a hex colour. */
export function tint(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
