// Shared visual meta for the issue tracker (status / priority / size).
// Single source of truth so the table, detail and dialog stay consistent.
import {
  Circle,
  CircleDot,
  CircleCheck,
  CircleDashed,
  type LucideIcon,
} from "lucide-react";

export interface StatusMeta {
  key: string;
  icon: LucideIcon;
  color: string;
  labelKey: string; // i18n key
}

// Order here is also the group order + the status-select order.
export const STATUS_META: StatusMeta[] = [
  { key: "todo", icon: Circle, color: "#8b949e", labelKey: "To do" },
  { key: "in_progress", icon: CircleDashed, color: "#d29922", labelKey: "In progress" },
  { key: "test", icon: CircleDot, color: "#a371f7", labelKey: "Test" },
  { key: "review", icon: CircleDot, color: "#3fb950", labelKey: "In review" },
  { key: "done", icon: CircleCheck, color: "#8957e5", labelKey: "Done" },
];

export const statusMeta = (s: string): StatusMeta =>
  STATUS_META.find((m) => m.key === s) || STATUS_META[0];

// Priority buckets (P0 most urgent). "none" handled separately.
export const PRIORITY_META: { key: string; color: string }[] = [
  { key: "P0", color: "#ef4444" },
  { key: "P1", color: "#f97316" },
  { key: "P2", color: "#eab308" },
  { key: "P3", color: "#a1a1aa" },
];

export const priorityColor = (p: string): string =>
  PRIORITY_META.find((m) => m.key === p)?.color || "#6b7280";

export const SIZE_OPTIONS = ["S", "M", "L"];

// Size badge colors: S small/easy → M → L large/hard.
export const SIZE_COLOR: Record<string, string> = {
  S: "#3fb950", // green
  M: "#d29922", // amber
  L: "#f85149", // red
};
