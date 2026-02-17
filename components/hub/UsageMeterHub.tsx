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
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-zinc-700">{name}</span>
        <span
          className={`text-lg font-bold ${
            isOver ? "text-red-600" : isWarning ? "text-amber-600" : "text-zinc-900"
          }`}
        >
          {used}/{limit} {unit}
          {isOver && (
            <span className="ml-2 text-sm font-normal text-red-600">(+{overAmount} over)</span>
          )}
        </span>
      </div>
      <div className="h-4 w-full overflow-hidden rounded-full bg-zinc-200 shadow-inner">
        <motion.div
          className={`h-full ${barClass}`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
