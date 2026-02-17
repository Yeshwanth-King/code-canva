"use client";

import { usagePercent } from "@/lib/analytics";

type UsageMeterProps = {
  postsUsed: number;
  monthlyPostLimit: number;
};

export function UsageMeter({ postsUsed, monthlyPostLimit }: UsageMeterProps) {
  const percent = usagePercent(postsUsed, monthlyPostLimit);
  const remaining = Math.max(0, monthlyPostLimit - postsUsed);

  const color =
    percent > 100 ? "bg-red-500" : percent >= 80 ? "bg-amber-500" : "bg-emerald-500";

  return (
    <div className="w-full max-w-md space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-zinc-600">Posts used</span>
        <span className="font-medium">
          {postsUsed} / {monthlyPostLimit}
        </span>
      </div>
      <div className="h-4 w-full overflow-hidden rounded-full bg-zinc-200">
        <div
          className={`h-full transition-all ${color}`}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
      <p className="text-sm text-zinc-600">
        Remaining: <span className="font-medium">{remaining}</span> posts
      </p>
    </div>
  );
}
