"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import StatusBadge from "@/components/status-badge";
import { useTickets } from "@/lib/ticket-store";

export default function TicketPage() {
  const params = useParams<{ id: string }>();
  const allTickets = useTickets();
  const ticket = allTickets.find((item) => String(item.id) === String(params.id));

  return (
    <main className="min-h-screen bg-white px-6 py-10 text-gray-900">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="text-blue-700 hover:text-blue-900 hover:underline"
        >
          Back to list
        </Link>

        {ticket ? (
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
        ) : (
          <p className="mt-4 rounded-lg border border-blue-200 px-4 py-6 text-center text-gray-600">
            Ticket not found
          </p>
        )}
      </div>
    </main>
  );
}
