"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import StatusBadge from "@/components/status-badge";
import type { Ticket } from "@/lib/tickets";

export default function TicketPage() {
  const params = useParams<{ id: string }>();
  const id = String(params.id);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadTicket() {
      try {
        const response = await fetch(`/api/tickets/${encodeURIComponent(id)}`, {
          cache: "no-store",
        });
        const data = await response.json().catch(() => null);

        if (response.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }

        if (!response.ok) {
          throw new Error(
            data && typeof data.error === "string"
              ? data.error
              : "Could not load ticket"
          );
        }

        if (!cancelled) setTicket(data as Ticket);
      } catch (error) {
        console.error(`Failed to load ticket ${id}:`, error);
        if (!cancelled) {
          setLoadError(
            error instanceof Error ? error.message : "Could not load ticket"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTicket();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <main className="min-h-screen bg-white px-6 py-10 text-gray-900">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="text-blue-700 hover:text-blue-900 hover:underline"
        >
          Back to list
        </Link>

        {loading ? (
          <p className="mt-4 rounded-lg border border-blue-200 px-4 py-6 text-center text-gray-600">
            Loading ticket...
          </p>
        ) : loadError ? (
          <p className="mt-4 rounded-lg border border-blue-200 px-4 py-6 text-center text-gray-600">
            {loadError}
          </p>
        ) : ticket ? (
          <div className="mt-4 rounded-lg border border-blue-200 p-6">
            <h1 className="text-3xl font-bold text-blue-700">{ticket.title}</h1>

            <dl className="mt-4 space-y-3">
              <div className="flex items-center gap-3">
                <dt className="w-24 font-semibold text-gray-700">Status</dt>
                <dd>
                  <StatusBadge status={ticket.status} />
                </dd>
              </div>
              <div className="flex items-center gap-3">
                <dt className="w-24 font-semibold text-gray-700">Priority</dt>
                <dd className="font-bold">{ticket.priority}</dd>
              </div>
              <div>
                <dt className="font-semibold text-gray-700">Description</dt>
                <dd className="mt-1 text-gray-700">{ticket.description}</dd>
              </div>
            </dl>
          </div>
        ) : notFound ? (
          <p className="mt-4 rounded-lg border border-blue-200 px-4 py-6 text-center text-gray-600">
            Ticket not found
          </p>
        ) : null}
      </div>
    </main>
  );
}
