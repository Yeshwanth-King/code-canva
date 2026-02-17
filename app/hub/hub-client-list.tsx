"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { ClientCard } from "@/components/hub/ClientCard";
import type { HubClient } from "@/lib/hub-data";

type Props = {
  clients: HubClient[];
};

export function HubClientList({ clients }: Props) {
  const [search, setSearch] = useState("");

  const filtered = clients.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.company.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <div className="relative w-64 mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
        <input
          type="text"
          placeholder="Search clients..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 rounded-lg border border-zinc-200 bg-white text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent"
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((client, i) => (
          <ClientCard key={client.id} client={client} index={i} />
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="text-center text-zinc-500 py-12">No clients match your search.</p>
      )}
    </>
  );
}
