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
      className={`modern-card p-6 ${
        variant === "danger" ? "border-red-200 bg-gradient-to-br from-red-50/50 to-white" : ""
      }`}
    >
      <div className="flex items-center gap-3 mb-4">
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm ${
            variant === "danger" 
              ? "bg-gradient-to-br from-red-100 to-red-50 text-red-600" 
              : "bg-gradient-to-br from-zinc-900 to-zinc-800 text-amber-50"
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
        <span className="text-sm font-medium text-zinc-600">{label}</span>
      </div>
      <p
        className={`font-bold text-3xl mb-1 ${
          variant === "danger" ? "text-red-600" : "text-zinc-900"
        }`}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-zinc-500">{sub}</p>}
    </motion.div>
  );
}
