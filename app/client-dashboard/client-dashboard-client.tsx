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
    <div className="space-y-8">
      <div>
        <p className="text-sm text-zinc-600">Welcome, {clientName}</p>
      </div>

      {paidDone && (
        <div className="rounded-lg bg-emerald-50 p-4 text-emerald-800">
          Payment successful. 5 extra posts have been added to your quota this month.
        </div>
      )}

      {settledDone && (
        <div className="rounded-lg bg-emerald-50 p-4 text-emerald-800">
          Unpaid balance settled successfully. Thank you.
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
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          {chargeMessage && (
            <p className="mb-3 rounded-md bg-white/60 p-3 text-sm text-zinc-700 italic">
              &quot;{chargeMessage}&quot;
            </p>
          )}
          <p className="text-sm font-medium text-red-800">
            {overServicedHours} hours of work beyond your contract. Unpaid value: <strong>₹{effectiveUnpaid.toLocaleString("en-IN")}</strong>
            {settledAmount > 0 && (
              <span className="font-normal text-red-700">
                {" "}(₹{settledAmount.toLocaleString("en-IN")} already settled)
              </span>
            )}
            .
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Based on hours delivered (vs. contract value), not post usage — you can have post credits left and still have unpaid hours.
          </p>
          <p className="mt-2 text-sm text-red-700">
            Pay the balance below or contact your account manager. &quot;Request Extra Work&quot; adds post credits only.
          </p>
          <button
            type="button"
            onClick={settleUnpaidBalance}
            disabled={loading}
            className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {loading ? "Please wait…" : `Settle unpaid balance (₹${effectiveUnpaid.toLocaleString("en-IN")})`}
          </button>
        </div>
      )}

      <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-zinc-900">
          Contract Transparency
        </h2>
        <p className="mb-4 text-xs font-medium uppercase tracking-wider text-zinc-500">
          Plan: {planType}
        </p>
        <div className="grid grid-cols-2 gap-6 border-t border-zinc-100 pt-4">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Contract
            </h3>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-zinc-600">Included</dt>
                <dd className="font-medium text-zinc-900">{baseLimit}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-600">Extra Purchased</dt>
                <dd className="font-medium text-zinc-900">+{extraPurchased}</dd>
              </div>
            </dl>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Delivered
            </h3>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-zinc-600">Total Delivered</dt>
                <dd className="font-medium text-zinc-900">{postsUsed}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-600">Over Limit</dt>
                <dd className="font-medium text-zinc-900">+{overLimit}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-zinc-900">
          Usage this month
        </h2>

        <div className="space-y-5">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-zinc-600">Posts</span>
              <span className="font-medium">
                {postsUsed} / {monthlyPostLimit}
                {postsUsed > monthlyPostLimit && (
                  <span className="ml-1.5 text-red-600 text-xs">(over)</span>
                )}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-200">
              <div
                className={`h-full transition-all ${
                  (postsUsed / Math.max(monthlyPostLimit, 1)) * 100 > 100
                    ? "bg-red-500"
                    : (postsUsed / Math.max(monthlyPostLimit, 1)) * 100 >= 80
                      ? "bg-amber-500"
                      : "bg-emerald-500"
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
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-zinc-600">Hours (vs contract)</span>
                <span className="font-medium">
                  {hoursSpent.toFixed(1)} / {breakEvenHours.toFixed(0)} h
                  {hoursSpent > breakEvenHours && (
                    <span className="ml-1.5 text-amber-600 text-xs">(over)</span>
                  )}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-200">
                <div
                  className={`h-full transition-all ${
                    hoursSpent > breakEvenHours ? "bg-amber-500" : "bg-emerald-500"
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

        <p className="mt-4 text-sm text-zinc-500">
          This dashboard ensures fair service delivery and transparent billing.
        </p>
      </section>

      {activityItems.length > 0 && (
        <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-zinc-900">
            Service Activity This Month
          </h2>
          <ul className="space-y-2">
            {activityItems.map((item, i) => {
              const statusClass =
                item.status === "Delivered"
                  ? "bg-emerald-100 text-emerald-800"
                  : item.status === "Scheduled"
                    ? "bg-blue-100 text-blue-800"
                    : item.status === "In Review"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-zinc-100 text-zinc-800";
              return (
                <li
                  key={i}
                  className="flex items-center justify-between rounded-lg border border-zinc-100 py-2.5 pr-3 pl-3"
                >
                  <span className="font-medium text-zinc-900">{item.label}</span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-medium ${statusClass}`}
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
        <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-zinc-900">Extra Requests</h2>
          <ul className="space-y-2">
            {extraRequests.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between rounded-lg border border-zinc-100 p-3"
              >
                <div>
                  <p className="font-medium text-zinc-900">{r.type}</p>
                  <p className="text-sm text-zinc-500">
                    ₹{r.cost.toLocaleString("en-IN")} · {r.status}
                  </p>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                    r.status === "paid"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {r.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <button
          type="button"
          onClick={requestExtraWork}
          disabled={loading}
          className="rounded-lg bg-zinc-900 px-6 py-3 text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          {loading ? "Please wait…" : "Request Extra Work"}
        </button>
      </section>
    </div>
  );
}
