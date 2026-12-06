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

/** Accent colours for areas (small dots, tints and rings only). */
export const AREA_COLORS = ["#E10600", "#4F46E5", "#D97706", "#059669", "#7C3AED", "#0891B2", "#DB2777", "#0A0A0A", "#65A30D", "#EA580C"];

export function areaIcon(key: string | undefined): LucideIcon {
  return (key && AREA_ICONS[key]) || Sparkles;
}

/** rgba tint of a hex colour. */
export function tint(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
