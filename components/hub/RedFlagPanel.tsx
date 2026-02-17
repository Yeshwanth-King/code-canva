"use client";

import { motion } from "framer-motion";
import { AlertTriangle, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { HubClient } from "@/lib/hub-data";

type Props = {
  clients: HubClient[];
  totalUnpaid: number;
};

export function RedFlagPanel({ clients, totalUnpaid }: Props) {
  if (clients.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border-2 border-red-200 bg-gradient-to-br from-red-50 to-orange-50 p-6 shadow-lg"
    >
      <div className="flex items-center gap-4 mb-5">
        <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center shadow-sm">
          <AlertTriangle className="w-6 h-6 text-red-600" />
        </div>
        <div>
          <h3 className="font-bold text-xl text-zinc-900 mb-1">Over-Serviced Clients</h3>
          <p className="text-sm font-medium text-zinc-700">
            {clients.length} client{clients.length > 1 ? "s" : ""} · ₹
            {totalUnpaid.toLocaleString("en-IN")} unpaid value
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            Hours delivered beyond contract value (not post usage)
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {clients.map((client) => {
          const overH = Number(client.overServicedHours) || 0;
          const unpaid = Number(client.unpaidValue) || 0;
          return (
            <Link
              key={client.id}
              href={`/hub/client/${client.id}`}
              className="w-full flex items-center justify-between p-4 rounded-lg bg-white hover:bg-zinc-50 border border-zinc-200 transition-all hover:shadow-md text-left group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-red-100 to-red-50 text-red-700 flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
                  {client.avatar}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900">{client.company}</p>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    +{overH}h over · ₹{unpaid.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-zinc-400 group-hover:text-zinc-600 shrink-0 transition-transform group-hover:translate-x-1" />
            </Link>
          );
        })}
      </div>
    </motion.div>
  );
}
