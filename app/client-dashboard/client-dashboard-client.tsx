"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

type ExtraRequestRow = { id: string; type: string; cost: number; status: string };

type ActivityStatus = "Delivered" | "Scheduled" | "In Review" | "Pending Approval";
type ActivityItem = { label: string; status: ActivityStatus };

type Props = {
  postsUsed: number;
  monthlyPostLimit: number;
  baseLimit?: number;
  extraPurchased?: number;
  overLimit?: number;
  planType?: string;
  clientName: string;
  extraRequests?: ExtraRequestRow[];
  extraRequestAmount?: number;
  activityItems?: ActivityItem[];
  overServicedHours?: number;
  unpaidValue?: number;
  settledAmount?: number;
  effectiveUnpaid?: number;
  chargeRequested?: boolean;
  chargeMessage?: string | null;
  hoursSpent?: number;
  breakEvenHours?: number;
};

export function ClientDashboardClient({
  postsUsed,
  monthlyPostLimit,
  baseLimit = 0,
  extraPurchased = 0,
  overLimit = 0,
  planType = "—",
  clientName,
  extraRequests = [],
  extraRequestAmount = 1500,
  activityItems = [],
  overServicedHours = 0,
  unpaidValue = 0,
  settledAmount = 0,
  effectiveUnpaid = 0,
  chargeRequested = false,
  chargeMessage = null,
  hoursSpent = 0,
  breakEvenHours = 0,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [paidDone, setPaidDone] = useState(false);
  const [settledDone, setSettledDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const paid = searchParams.get("paid") === "true";
  const requestId = searchParams.get("requestId");
  const settled = searchParams.get("settled") === "1";
  const settleAmount = searchParams.get("amount");

  useEffect(() => {
    if (!paid || !requestId || paidDone) return;
    setLoading(true);
    fetch("/api/mark-paid", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId }),
    })
      .then((res) => {
        if (res.ok) {
          setPaidDone(true);
          window.history.replaceState({}, "", "/client-dashboard");
          router.refresh();
        }
      })
      .finally(() => setLoading(false));
  }, [paid, requestId, paidDone, router]);

  useEffect(() => {
    if (!settled || !settleAmount || settledDone) return;
    const amount = Number(settleAmount);
    if (!Number.isFinite(amount)) return;
    setLoading(true);
    fetch("/api/mark-settlement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
    })
      .then((res) => {
        if (res.ok) {
          setSettledDone(true);
          window.history.replaceState({}, "", "/client-dashboard");
          router.refresh();
        }
      })
      .finally(() => setLoading(false));
  }, [settled, settleAmount, settledDone, router]);

  async function requestExtraWork() {
    setLoading(true);
    try {
      const res = await fetch("/api/checkout", { method: "POST" });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else alert("Failed to start checkout");
    } finally {
      setLoading(false);
    }
  }

  async function settleUnpaidBalance() {
    setLoading(true);
    try {
      const res = await fetch("/api/checkout-settle-unpaid", { method: "POST" });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else alert(data.error ?? "Failed to start checkout");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-zinc-900 mb-1">Welcome back, {clientName}</h1>
        <p className="text-zinc-500">Here's your service transparency dashboard</p>
      </div>

      {paidDone && (
        <div className="rounded-xl bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200 p-4 text-emerald-800 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <p className="font-medium">Payment successful. 5 extra posts have been added to your quota this month.</p>
          </div>
        </div>
      )}

      {settledDone && (
        <div className="rounded-xl bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200 p-4 text-emerald-800 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <p className="font-medium">Unpaid balance settled successfully. Thank you.</p>
          </div>
        </div>
      )}

      {overServicedHours > 0 && !chargeRequested && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm text-amber-800">
            <strong>Heads up:</strong> Hours delivered this month have exceeded your contract value. Your manager may request a settlement — you’ll see a notice here if so.
          </p>
        </div>
      )}

      {chargeRequested && overServicedHours > 0 && effectiveUnpaid > 0 && (
        <div className="rounded-xl border-2 border-red-200 bg-gradient-to-br from-red-50 to-orange-50 p-6 shadow-lg">
          {chargeMessage && (
            <div className="mb-4 rounded-lg bg-white/80 backdrop-blur-sm p-4 border border-red-100">
              <p className="text-sm text-zinc-700 italic leading-relaxed">
                &quot;{chargeMessage}&quot;
              </p>
            </div>
          )}
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-base font-semibold text-red-900 mb-1">
                  {overServicedHours} hours of work beyond your contract
                </p>
                <p className="text-lg font-bold text-red-600 mb-2">
                  Unpaid value: ₹{effectiveUnpaid.toLocaleString("en-IN")}
                  {settledAmount > 0 && (
                    <span className="ml-2 text-sm font-normal text-red-700">
                      (₹{settledAmount.toLocaleString("en-IN")} already settled)
                    </span>
                  )}
                </p>
                <p className="text-xs text-zinc-600 mb-3 leading-relaxed">
                  Based on hours delivered (vs. contract value), not post usage — you can have post credits left and still have unpaid hours.
                </p>
                <p className="text-sm text-red-800 font-medium mb-4">
                  Pay the balance below or contact your account manager. &quot;Request Extra Work&quot; adds post credits only.
                </p>
                <button
                  type="button"
                  onClick={settleUnpaidBalance}
                  disabled={loading}
                  className="w-full sm:w-auto rounded-lg bg-gradient-to-r from-red-600 to-red-700 px-6 py-3 text-sm font-semibold text-white hover:from-red-700 hover:to-red-800 disabled:opacity-50 shadow-md hover:shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  {loading ? "Processing…" : `Settle unpaid balance (₹${effectiveUnpaid.toLocaleString("en-IN")})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <section className="modern-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 mb-1">
              Contract Transparency
            </h2>
            <p className="text-sm text-zinc-500">
              Your plan details and delivery status
            </p>
          </div>
          <span className="px-3 py-1 rounded-lg bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-900 text-xs font-semibold uppercase tracking-wider">
            {planType}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-zinc-100">
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Contract Terms
            </h3>
            <dl className="space-y-3">
              <div className="flex justify-between items-center p-3 rounded-lg bg-zinc-50">
                <dt className="text-zinc-600 font-medium">Included Posts</dt>
                <dd className="font-bold text-zinc-900 text-lg">{baseLimit}</dd>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-amber-50">
                <dt className="text-zinc-600 font-medium">Extra Purchased</dt>
                <dd className="font-bold text-amber-900 text-lg">+{extraPurchased}</dd>
              </div>
            </dl>
          </div>
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Delivery Status
            </h3>
            <dl className="space-y-3">
              <div className="flex justify-between items-center p-3 rounded-lg bg-emerald-50">
                <dt className="text-zinc-600 font-medium">Total Delivered</dt>
                <dd className="font-bold text-emerald-900 text-lg">{postsUsed}</dd>
              </div>
              <div className={`flex justify-between items-center p-3 rounded-lg ${overLimit > 0 ? 'bg-red-50' : 'bg-zinc-50'}`}>
                <dt className="text-zinc-600 font-medium">Over Limit</dt>
                <dd className={`font-bold text-lg ${overLimit > 0 ? 'text-red-900' : 'text-zinc-900'}`}>+{overLimit}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="modern-card p-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-zinc-900 mb-1">
            Usage This Month
          </h2>
          <p className="text-sm text-zinc-500">
            Track your service consumption in real-time
          </p>
        </div>

        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-gradient-to-br from-zinc-50 to-white border border-zinc-100">
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-semibold text-zinc-700">Posts Used</span>
              <span className="text-lg font-bold text-zinc-900">
                {postsUsed} / {monthlyPostLimit}
                {postsUsed > monthlyPostLimit && (
                  <span className="ml-2 text-sm text-red-600 font-normal">(over limit)</span>
                )}
              </span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-full bg-zinc-200 shadow-inner">
              <div
                className={`h-full transition-all ${
                  (postsUsed / Math.max(monthlyPostLimit, 1)) * 100 > 100
                    ? "bg-gradient-to-r from-red-500 to-red-600"
                    : (postsUsed / Math.max(monthlyPostLimit, 1)) * 100 >= 80
                      ? "bg-gradient-to-r from-amber-500 to-amber-600"
                      : "bg-gradient-to-r from-emerald-500 to-emerald-600"
                }`}
                style={{
                  width: `${Math.min((postsUsed / Math.max(monthlyPostLimit, 1)) * 100, 100)}%`,
                }}
              />
            </div>
            {extraPurchased > 0 && (
              <p className="mt-1 text-xs text-zinc-500">
                Includes +{extraPurchased} posts from extra purchase(s).
              </p>
            )}
            {postsUsed > monthlyPostLimit && (
              <p className="mt-2 text-sm font-medium text-red-600">
                You’ve exceeded your post quota. Additional work will be billed at ₹
                {extraRequestAmount.toLocaleString("en-IN")} per request.
              </p>
            )}
            {monthlyPostLimit > 0 &&
              postsUsed <= monthlyPostLimit &&
              (postsUsed / monthlyPostLimit) * 100 >= 80 && (
                <p className="mt-2 text-sm font-medium text-amber-700">
                  You are nearing your monthly post quota.
                </p>
              )}
          </div>

          {breakEvenHours > 0 && (
            <div className="p-4 rounded-xl bg-gradient-to-br from-zinc-50 to-white border border-zinc-100">
              <div className="flex justify-between items-center mb-3">
                <span className="text-sm font-semibold text-zinc-700">Hours (vs contract)</span>
                <span className="text-lg font-bold text-zinc-900">
                  {hoursSpent.toFixed(1)} / {breakEvenHours.toFixed(0)} h
                  {hoursSpent > breakEvenHours && (
                    <span className="ml-2 text-sm text-amber-600 font-normal">(over)</span>
                  )}
                </span>
              </div>
              <div className="h-4 w-full overflow-hidden rounded-full bg-zinc-200 shadow-inner">
                <div
                  className={`h-full transition-all ${
                    hoursSpent > breakEvenHours 
                      ? "bg-gradient-to-r from-amber-500 to-amber-600" 
                      : "bg-gradient-to-r from-emerald-500 to-emerald-600"
                  }`}
                  style={{
                    width: `${Math.min((hoursSpent / breakEvenHours) * 100, 100)}%`,
                  }}
                />
              </div>
              {hoursSpent > breakEvenHours && (
                <p className="mt-2 text-sm font-medium text-amber-700">
                  Hours delivered have exceeded your contract value. Your manager may request a settlement.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 pt-6 border-t border-zinc-100">
          <p className="text-sm text-zinc-500 flex items-center gap-2">
            <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            This dashboard ensures fair service delivery and transparent billing.
          </p>
        </div>
      </section>

      {activityItems.length > 0 && (
        <section className="modern-card p-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-zinc-900 mb-1">
              Service Activity This Month
            </h2>
            <p className="text-sm text-zinc-500">
              Recent work delivered and in progress
            </p>
          </div>
          <ul className="space-y-3">
            {activityItems.map((item, i) => {
              const statusClass =
                item.status === "Delivered"
                  ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                  : item.status === "Scheduled"
                    ? "bg-blue-100 text-blue-800 border-blue-200"
                    : item.status === "In Review"
                      ? "bg-amber-100 text-amber-800 border-amber-200"
                      : "bg-zinc-100 text-zinc-800 border-zinc-200";
              return (
                <li
                  key={i}
                  className="flex items-center justify-between rounded-lg border bg-white p-4 hover:bg-zinc-50 transition-colors"
                >
                  <span className="font-semibold text-zinc-900">{item.label}</span>
                  <span
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${statusClass}`}
                  >
                    {item.status}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {extraRequests.length > 0 && (
        <section className="modern-card p-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-zinc-900 mb-1">Extra Requests</h2>
            <p className="text-sm text-zinc-500">Additional work requests and payments</p>
          </div>
          <ul className="space-y-3">
            {extraRequests.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between rounded-lg border bg-white p-4 hover:bg-zinc-50 transition-colors"
              >
                <div>
                  <p className="font-semibold text-zinc-900">{r.type}</p>
                  <p className="text-sm text-zinc-500 mt-0.5">
                    ₹{r.cost.toLocaleString("en-IN")} · {r.status}
                  </p>
                </div>
                <span
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                    r.status === "paid"
                      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                      : "bg-amber-100 text-amber-800 border-amber-200"
                  }`}
                >
                  {r.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="pt-4">
        <button
          type="button"
          onClick={requestExtraWork}
          disabled={loading}
          className="w-full sm:w-auto rounded-lg bg-gradient-to-r from-zinc-900 to-zinc-800 px-8 py-3.5 text-white font-semibold hover:from-zinc-800 hover:to-zinc-700 disabled:opacity-50 shadow-lg hover:shadow-xl transition-all transform hover:scale-[1.02] active:scale-[0.98]"
        >
          {loading ? "Processing…" : "Request Extra Work"}
        </button>
      </section>
    </div>
  );
}
