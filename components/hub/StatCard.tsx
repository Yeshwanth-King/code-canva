"use client";

import { motion } from "framer-motion";
import { Users, AlertTriangle, IndianRupee, TrendingUp } from "lucide-react";

const ICONS = {
  users: Users,
  alertTriangle: AlertTriangle,
  indianRupee: IndianRupee,
  trendingUp: TrendingUp,
} as const;

type IconName = keyof typeof ICONS;

type Props = {
  icon: IconName;
  label: string;
  value: string;
  sub?: string;
  variant?: "default" | "danger";
  index?: number;
};

export function StatCard({
  icon: iconName,
  label,
  value,
  sub,
  variant = "default",
  index = 0,
}: Props) {
  const Icon = ICONS[iconName];
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08 }}
      className={`glass-card stat-glow rounded-lg p-5 ${
        variant === "danger" ? "border-red-200" : ""
      }`}
    >
      <div className="flex items-center gap-3 mb-3">
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center ${
            variant === "danger" ? "bg-red-50 text-red-600" : "bg-zinc-900 text-amber-50"
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
        <span className="text-sm text-zinc-500">{label}</span>
      </div>
      <p
        className={`font-semibold text-2xl ${
          variant === "danger" ? "text-red-600" : "text-zinc-900"
        }`}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-zinc-500 mt-1">{sub}</p>}
    </motion.div>
  );
}
