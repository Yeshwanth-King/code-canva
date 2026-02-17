"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send, CheckCircle } from "lucide-react";

type Props = {
  clientId: string;
  clientName: string;
  unpaidValue: number;
  chargeRequestedAt: boolean;
  chargeMessage: string | null;
};

export function HubSendChargeNotice({
  clientId,
  clientName,
  unpaidValue,
  chargeRequestedAt,
  chargeMessage,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  if (unpaidValue <= 0) return null;

  async function handleSend() {
    setLoading(true);
    try {
      const res = await fetch("/api/request-client-charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, message: message.trim() || undefined }),
      });
      if (res.ok) {
        setOpen(false);
        setMessage("");
        router.refresh();
      } else {
        const data = await res.json();
        alert(data.error ?? "Failed to send notice");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {chargeRequestedAt ? (
        <div className="mb-6 p-4 rounded-lg border border-emerald-200 bg-emerald-50">
          <div className="flex items-center gap-2 text-emerald-800 font-medium">
            <CheckCircle className="w-5 h-5 shrink-0" />
            Charge notice sent — client can see their due (₹{unpaidValue.toLocaleString("en-IN")}) and pay from their dashboard.
          </div>
          {chargeMessage && (
            <p className="mt-2 text-sm text-emerald-700 italic">&quot;{chargeMessage}&quot;</p>
          )}
        </div>
      ) : (
        <div className="mb-6 p-4 rounded-lg border border-amber-200 bg-amber-50">
          <p className="text-sm font-medium text-amber-900">
            This client has ₹{unpaidValue.toLocaleString("en-IN")} unpaid (hours beyond contract). Send a charge notice so they see it and can pay.
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
          >
            <Send className="w-4 h-4" />
            Send charge notice to client
          </button>
        </div>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hub-charge-notice-title"
        >
          <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-lg">
            <h2 id="hub-charge-notice-title" className="text-lg font-semibold text-zinc-900">
              Alert {clientName} about unpaid amount
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              The client will see ₹{unpaidValue.toLocaleString("en-IN")} due on their dashboard and a &quot;Settle unpaid balance&quot; button. Add an optional polite message below.
            </p>
            <label className="mt-4 block text-sm font-medium text-zinc-700">
              Message to client (optional)
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. We’ve delivered a bit more than planned this month. Please review and settle when you can."
              rows={3}
              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleSend}
                className="flex-1 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                {loading ? "Sending…" : "Send notice"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
