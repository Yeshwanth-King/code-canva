"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

type Row = {
  id: string;
  name: string;
  planType: string;
  postsUsed: number;
  monthlyPostLimit: number;
  usagePct: number;
  monthlyPrice: number;
  hoursSpent: number;
  profit: number;
  leakagePct: number;
  overLimit: boolean;
  chargeRequestedAt: Date | null;
  chargeMessage: string | null;
};

type Props = {
  rows: Row[];
  over100Count: number;
  over80Count: number;
  revenueLeakagePercent?: number;
  totalUnpaidRupees?: number;
};

export function ManagerDashboardClient({
  rows,
  over100Count,
  over80Count,
  revenueLeakagePercent = 0,
  totalUnpaidRupees = 0,
}: Props) {
  const router = useRouter();
  const [scopeWarningRow, setScopeWarningRow] = useState<Row | null>(null);
  const [chargeNoticeRow, setChargeNoticeRow] = useState<Row | null>(null);
  const [chargeMessage, setChargeMessage] = useState("");
  const [chargeSubmitting, setChargeSubmitting] = useState(false);

  const chartData = rows.map((r) => ({
    name: r.name,
    revenue: r.monthlyPrice,
    cost: r.hoursSpent * 500,
    profit: r.profit,
  }));

  return (
    <div className="space-y-8">
      <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-medium text-zinc-500">Revenue Leakage</h2>
        <p
          className={`mt-1 text-2xl font-semibold ${
            revenueLeakagePercent > 0 ? "text-red-600" : "text-zinc-900"
          }`}
        >
          {revenueLeakagePercent.toFixed(1)}%
        </p>
        <p className="mt-0.5 text-xs text-zinc-500">
          Unpaid value / total monthly revenue
        </p>
        {totalUnpaidRupees > 0 && (
          <p className="mt-1 text-sm font-medium text-red-600">
            ₹{totalUnpaidRupees.toLocaleString("en-IN")} unpaid this month
          </p>
        )}
      </section>

      {(over100Count > 0 || over80Count > 0) && (
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h2 className="mb-2 text-sm font-semibold text-amber-900">Alerts</h2>
          {over100Count > 0 && (
            <p className="text-sm text-amber-800">
              <span className="font-medium">{over100Count}</span> client
              {over100Count !== 1 ? "s" : ""} over 100% usage this month.
            </p>
          )}
          {over80Count > 0 && (
            <p className="text-sm text-amber-800">
              <span className="font-medium">{over80Count}</span> client
              {over80Count !== 1 ? "s" : ""} between 80–100% usage.
            </p>
          )}
        </section>
      )}

      <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-zinc-900">
          Over-serviced clients
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-left text-zinc-600">
                <th className="pb-2 pr-4 font-medium">Client</th>
                <th className="pb-2 pr-4 font-medium">Plan</th>
                <th className="pb-2 pr-4 font-medium">Usage</th>
                <th className="pb-2 pr-4 font-medium">Revenue leakage</th>
                <th className="pb-2 pr-4 font-medium">Charge client</th>
                <th className="pb-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-zinc-100">
                  <td className="py-3 pr-4 font-medium text-zinc-900">{r.name}</td>
                  <td className="py-3 pr-4 text-zinc-600">{r.planType}</td>
                  <td className="py-3 pr-4">
                    <span className={r.overLimit ? "font-medium text-red-600" : "text-zinc-700"}>
                      {r.postsUsed} / {r.monthlyPostLimit}
                    </span>
                    {r.overLimit && (
                      <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-700">
                        Over limit
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    {r.leakagePct > 0 ? (
                      <span className="text-amber-700">
                        {r.name} is overserved by {r.leakagePct.toFixed(0)}% this month.
                      </span>
                    ) : (
                      <span className="text-zinc-500">—</span>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    {r.leakagePct > 0 ? (
                      r.chargeRequestedAt ? (
                        <span className="text-xs text-emerald-600">Charge notice sent</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setChargeNoticeRow(r);
                            setChargeMessage("");
                          }}
                          className="rounded bg-red-100 px-2.5 py-1.5 text-xs font-medium text-red-800 hover:bg-red-200"
                        >
                          Send charge notice
                        </button>
                      )
                    ) : (
                      <span className="text-zinc-400">—</span>
                    )}
                  </td>
                  <td className="py-3">
                    {r.leakagePct > 0 ? (
                      <button
                        type="button"
                        onClick={() => setScopeWarningRow(r)}
                        className="rounded bg-amber-100 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-200"
                      >
                        Generate Scope Warning
                      </button>
                    ) : (
                      <span className="text-zinc-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {chargeNoticeRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="charge-notice-title"
        >
          <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-lg">
            <h2 id="charge-notice-title" className="text-lg font-semibold text-zinc-900">
              Send charge notice — {chargeNoticeRow.name}
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              The client will see the unpaid amount and a &quot;Settle unpaid balance&quot; option on their dashboard. Add an optional polite message below.
            </p>
            <label className="mt-4 block text-sm font-medium text-zinc-700">
              Polite message to client (optional)
            </label>
            <textarea
              value={chargeMessage}
              onChange={(e) => setChargeMessage(e.target.value)}
              placeholder="e.g. We’ve delivered a bit more than planned this month. Please review the balance when you can."
              rows={3}
              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setChargeNoticeRow(null)}
                className="flex-1 rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={chargeSubmitting}
                onClick={async () => {
                  setChargeSubmitting(true);
                  try {
                    const res = await fetch("/api/request-client-charge", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        clientId: chargeNoticeRow.id,
                        message: chargeMessage || undefined,
                      }),
                    });
                    if (res.ok) {
                      setChargeNoticeRow(null);
                      setChargeMessage("");
                      router.refresh();
                    } else {
                      const data = await res.json();
                      alert(data.error ?? "Failed to send notice");
                    }
                  } finally {
                    setChargeSubmitting(false);
                  }
                }}
                className="flex-1 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                {chargeSubmitting ? "Sending…" : "Send charge notice"}
              </button>
            </div>
          </div>
        </div>
      )}

      {scopeWarningRow && (() => {
        const unpaid = Math.round(
          (scopeWarningRow.monthlyPrice * scopeWarningRow.leakagePct) / 100
        );
        const breakEvenHours = scopeWarningRow.monthlyPrice / 500;
        const extraHours = Math.max(
          0,
          Math.round((scopeWarningRow.hoursSpent - breakEvenHours) * 10) / 10
        );
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="scope-warning-title"
          >
            <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-lg">
              <h2 id="scope-warning-title" className="text-lg font-semibold text-zinc-900">
                Scope Warning — {scopeWarningRow.name}
              </h2>
              <p className="mt-3 text-sm text-zinc-600">
                This client has exceeded {Math.round(scopeWarningRow.leakagePct + 100)}% of their
                contracted service
                {extraHours > 0 && unpaid > 0 && (
                  <> ({extraHours} extra hours, ₹{unpaid.toLocaleString("en-IN")} unpaid)</>
                )}
                .
              </p>
              <p className="mt-2 text-sm font-medium text-zinc-700">Suggested actions:</p>
              <ul className="mt-1 list-inside list-disc text-sm text-zinc-600">
                <li>Offer add-on package</li>
                <li>Upgrade to Premium+</li>
                <li>Schedule review call</li>
              </ul>
              <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
                Suggested next step: Offer ₹5,000 add-on package.
              </p>
              <button
                type="button"
                onClick={() => setScopeWarningRow(null)}
                className="mt-4 w-full rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
              >
                Close
              </button>
            </div>
          </div>
        );
      })()}

      <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-zinc-900">
          Time vs revenue
        </h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 20, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                formatter={(value) =>
                  typeof value === "number"
                    ? [`₹${value.toLocaleString()}`, ""]
                    : ["—", ""]
                }
                labelFormatter={(label) => `Client: ${label}`}
              />
              <Legend />
              <Bar dataKey="revenue" fill="#22c55e" name="Revenue" />
              <Bar dataKey="cost" fill="#ef4444" name="Cost (hours × 500)" />
              <Bar dataKey="profit" fill="#3b82f6" name="Profit" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
