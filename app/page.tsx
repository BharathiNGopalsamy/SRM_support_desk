"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StatusBadge from "@/components/status-badge";
import { searchTickets } from "@/lib/search";
import type { Ticket, TicketStatus } from "@/lib/tickets";

type Filter = "All" | TicketStatus;

const filters: Filter[] = ["All", "Open", "In progress", "Closed"];

export default function Home() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("All");

  useEffect(() => {
    let cancelled = false;

    async function loadTickets() {
      try {
        const response = await fetch("/api/tickets", { cache: "no-store" });
        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            data && typeof data.error === "string"
              ? data.error
              : "Could not load tickets"
          );
        }

        if (!cancelled) setTickets(data as Ticket[]);
      } catch (error) {
        console.error("Failed to load tickets:", error);
        if (!cancelled) {
          setLoadError(
            error instanceof Error ? error.message : "Could not load tickets"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTickets();
    return () => {
      cancelled = true;
    };
  }, []);

  const statusTickets = tickets.filter(
    (ticket) => filter === "All" || ticket.status === filter
  );
  const visibleTickets = searchTickets(statusTickets, search);

  return (
    <main className="min-h-screen bg-white px-6 py-10 text-gray-900">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-blue-700">Support Desk</h1>
            <p className="mt-2 text-gray-600">
              Report problems on campus and track their status.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/settings"
              className="rounded-lg border border-blue-200 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-50"
            >
              AI Settings
            </Link>
            <Link
              href="/tickets/new"
              className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
            >
              New Ticket
            </Link>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title"
            aria-label="Search tickets by title"
            className="w-full max-w-sm rounded-lg border border-blue-200 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-600 focus:outline-none"
          />
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value as Filter)}
            aria-label="Filter tickets by status"
            className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-gray-900 focus:border-blue-600 focus:outline-none"
          >
            {filters.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-6 overflow-hidden rounded-lg border border-blue-200">
          {loading ? (
            <p className="px-4 py-6 text-center text-gray-600">
              Loading tickets...
            </p>
          ) : loadError ? (
            <p className="px-4 py-6 text-center text-gray-600">{loadError}</p>
          ) : visibleTickets.length > 0 ? (
            <table className="w-full border-collapse text-left">
              <thead className="bg-blue-600 text-white">
                <tr>
                  <th className="px-4 py-2 font-semibold">ID</th>
                  <th className="px-4 py-2 font-semibold">Title</th>
                  <th className="px-4 py-2 font-semibold">Status</th>
                  <th className="px-4 py-2 font-semibold">Priority</th>
                </tr>
              </thead>
              <tbody>
                {visibleTickets.map((ticket) => (
                  <tr key={ticket.id} className="border-t border-blue-100">
                    <td className="px-4 py-3">{ticket.id}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/tickets/${ticket.id}`}
                        className="text-blue-700 hover:text-blue-900 hover:underline"
                      >
                        {ticket.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td className="px-4 py-3">{ticket.priority}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="px-4 py-6 text-center text-gray-600">
              No tickets match your search
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
