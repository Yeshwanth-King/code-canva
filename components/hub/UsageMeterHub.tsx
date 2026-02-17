"use client";

import { motion } from "framer-motion";

type Props = {
  name: string;
  used: number;
  limit: number;
  unit: string;
};

export function UsageMeterHub({ name, used, limit, unit }: Props) {
  const percentage = limit > 0 ? Math.min((used / limit) * 100, 100) : 0;
  const overAmount = Math.max(used - limit, 0);
  const isOver = used > limit;
  const isWarning = percentage >= 75 && !isOver;
  const barClass = isOver ? "usage-over" : isWarning ? "usage-warning" : "usage-safe";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-zinc-900">{name}</span>
        <span
          className={`font-semibold ${
            isOver ? "text-red-600" : "text-zinc-500"
          }`}
        >
          {used}/{limit} {unit}
          {isOver && (
            <span className="ml-1 text-xs">(+{overAmount} over)</span>
          )}
        </span>
      </div>
      <div className="usage-bar-track">
        <motion.div
          className={`usage-bar-fill ${barClass}`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
