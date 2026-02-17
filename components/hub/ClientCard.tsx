"use client";

import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { HubClient } from "@/lib/hub-data";

const tierColors: Record<string, string> = {
  Basic: "bg-zinc-200 text-zinc-800",
  Premium: "bg-amber-100 text-amber-900",
  Enterprise: "bg-zinc-900 text-amber-50",
};

type Props = {
  client: HubClient;
  index: number;
};

export function ClientCard({ client, index }: Props) {
  const overServicedHours = Number(client.overServicedHours) || 0;
  const unpaidValue = Number(client.unpaidValue) || 0;
  const postsUsed = Number(client.postsUsed) || 0;
  const postsLimit = Number(client.postsLimit) || 0;
  const monthlyFee = Number(client.monthlyFee) || 0;

  const isOverServiced = overServicedHours > 0;
  const hasUnpaid = unpaidValue > 0;
  const isOverLimit = postsLimit > 0 && postsUsed > postsLimit;
  const hasIssue = hasUnpaid || isOverLimit;
  const tierClass = tierColors[client.tier] ?? "bg-zinc-200 text-zinc-800";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className={`group glass-card rounded-lg p-5 transition-all hover:shadow-md hover:-translate-y-0.5 ${
        hasUnpaid ? "border-red-200 red-flag-pulse" : isOverServiced && !hasUnpaid ? "border-emerald-200" : hasIssue ? "border-red-200" : ""
      }`}
    >
      <Link href={`/hub/client/${client.id}`} className="block">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-zinc-900 flex items-center justify-center text-amber-50 font-bold text-sm">
              {client.avatar}
            </div>
            <div>
              <h3 className="font-semibold text-zinc-900">{client.name}</h3>
              <p className="text-sm text-zinc-500">{client.company}</p>
            </div>
          </div>
          <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${tierClass}`}>
            {client.tier}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm mb-3">
          <span className="text-zinc-500">
            ₹{monthlyFee.toLocaleString("en-IN")}/mo
          </span>
          <span className={`font-medium ${isOverLimit ? "text-red-600" : "text-zinc-700"}`}>
            {postsUsed}/{postsLimit} posts
            {isOverLimit && " (over)"}
          </span>
        </div>

        {isOverServiced && hasUnpaid && (
          <div className="text-sm bg-red-50 rounded-md px-3 py-2 mb-2">
            <div className="flex items-center gap-2 text-red-600 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Over-serviced: {overServicedHours}h (₹{unpaidValue.toLocaleString("en-IN")} unpaid)
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              Based on hours delivered beyond contract value — separate from post credits.
            </p>
          </div>
        )}

        {isOverServiced && !hasUnpaid && (
          <div className="text-sm bg-emerald-50 rounded-md px-3 py-2 mb-2 border border-emerald-200">
            <div className="flex items-center gap-2 text-emerald-700 font-medium">
              <CheckCircle className="w-4 h-4 shrink-0" />
              Over-serviced: {overServicedHours}h — all settled
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              Hours beyond contract have been paid. Separate from post credits.
            </p>
          </div>
        )}

        {isOverLimit && !isOverServiced && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 rounded-md px-3 py-2 mb-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="font-medium">
              Over limit: {postsUsed - postsLimit} posts above quota
            </span>
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-zinc-500 pt-2 border-t border-zinc-100">
          <span>Next capacity: {client.nextAvailability}</span>
          <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-600" />
        </div>
      </Link>
    </motion.div>
  );
}
