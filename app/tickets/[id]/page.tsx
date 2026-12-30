"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import StatusBadge from "@/components/status-badge";
import type {
  Reply,
  Ticket,
  TicketPriority,
  TicketStatus,
  User,
} from "@/lib/tickets";

const statuses: TicketStatus[] = ["Open", "In progress", "Closed"];
const priorities: TicketPriority[] = ["Low", "Medium", "High"];

function getErrorMessage(data: unknown, fallback: string) {
  if (
    data &&
    typeof data === "object" &&
    typeof (data as { error?: unknown }).error === "string"
  ) {
    return (data as { error: string }).error;
  }
  return fallback;
}

export default function TicketPage() {
  const params = useParams<{ id: string }>();
  const id = String(params.id);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [users, setUsers] = useState<User[]>([]);
  const [editStatus, setEditStatus] = useState<TicketStatus>("Open");
  const [editPriority, setEditPriority] = useState<TicketPriority>("Medium");
  const [editAssignedTo, setEditAssignedTo] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const [replies, setReplies] = useState<Reply[]>([]);
  const [repliesError, setRepliesError] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [replyMessage, setReplyMessage] = useState("");
  const [replyError, setReplyError] = useState("");

  const [suggesting, setSuggesting] = useState(false);
  const [suggestedPriority, setSuggestedPriority] =
    useState<TicketPriority | null>(null);
  const [suggestError, setSuggestError] = useState("");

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

        if (!cancelled) {
          const loaded = data as Ticket;
          setTicket(loaded);
          setEditStatus(loaded.status);
          setEditPriority(loaded.priority);
          setEditAssignedTo(
            loaded.assigned_to == null ? "" : String(loaded.assigned_to)
          );
        }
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

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      try {
        const response = await fetch("/api/users", { cache: "no-store" });
        const data = await response.json().catch(() => null);

        if (!response.ok || !Array.isArray(data)) {
          throw new Error(getErrorMessage(data, "Could not load users"));
        }

        if (!cancelled) setUsers(data as User[]);
      } catch (error) {
        console.error("Failed to load users:", error);
      }
    }

    loadUsers();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadReplies() {
      try {
        const response = await fetch(
          `/api/tickets/${encodeURIComponent(id)}/replies`,
          { cache: "no-store" }
        );
        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(getErrorMessage(data, "Could not load replies"));
        }

        if (!cancelled) {
          setReplies(Array.isArray(data) ? (data as Reply[]) : []);
          setRepliesError("");
        }
      } catch (error) {
        console.error(`Failed to load replies for ticket ${id}:`, error);
        if (!cancelled) setRepliesError("Could not load replies");
      }
    }

    loadReplies();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleSaveChanges(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError("");
    setSaveMessage("");
    setSaving(true);

    try {
      const response = await fetch(`/api/tickets/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          priority: editPriority,
          assigned_to: editAssignedTo === "" ? null : Number(editAssignedTo),
        }),
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setSaveError(getErrorMessage(data, "Could not save ticket"));
        return;
      }

      const updated = data as Ticket;
      setTicket(updated);
      setEditStatus(updated.status);
      setEditPriority(updated.priority);
      setEditAssignedTo(
        updated.assigned_to == null ? "" : String(updated.assigned_to)
      );
      setSaveMessage("Ticket saved.");
    } catch (error) {
      console.error(`Failed to save ticket ${id}:`, error);
      setSaveError("Could not save ticket");
    } finally {
      setSaving(false);
    }
  }

  async function handleSendReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReplyError("");
    setReplyMessage("");

    if (!replyBody.trim()) {
      setReplyError("Please enter a reply");
      return;
    }

    setSendingReply(true);
    try {
      const response = await fetch(
        `/api/tickets/${encodeURIComponent(id)}/replies`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body: replyBody.trim() }),
          cache: "no-store",
        }
      );
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setReplyError(getErrorMessage(data, "Could not save reply"));
        return;
      }

      const savedReply: Reply = {
        id: data.id,
        ticket_id: data.ticket_id,
        body: data.body,
        created_at: data.created_at,
      };
      setReplies((current) => [...current, savedReply]);
      setReplyBody("");

      if (data.emailSent === false) {
        setReplyMessage(
          typeof data.emailMessage === "string"
            ? data.emailMessage
            : "Reply saved, but the email notification could not be sent."
        );
      } else {
        setReplyMessage("Reply saved and emailed.");
      }
    } catch (error) {
      console.error(`Failed to save reply for ticket ${id}:`, error);
      setReplyError("Could not save reply");
    } finally {
      setSendingReply(false);
    }
  }

  async function handleSuggest() {
    setSuggestError("");
    setSuggestedPriority(null);
    setSuggesting(true);

    try {
      const response = await fetch(
        `/api/tickets/${encodeURIComponent(id)}/suggest`,
        {
          method: "POST",
          cache: "no-store",
        }
      );
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setSuggestError(
          getErrorMessage(data, "Could not get a priority suggestion")
        );
        return;
      }

      const priority = data?.priority;
      if (priority === "Low" || priority === "Medium" || priority === "High") {
        setSuggestedPriority(priority);
      } else {
        setSuggestError("The AI did not return a valid priority.");
      }
    } catch (error) {
      console.error(`Failed to suggest priority for ticket ${id}:`, error);
      setSuggestError("Could not get a priority suggestion");
    } finally {
      setSuggesting(false);
    }
  }

  function handleUseSuggestion() {
    if (!suggestedPriority) return;
    setEditPriority(suggestedPriority);
    setSaveMessage("");
    setSaveError("");
  }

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
          <>
            <div className="mt-4 rounded-lg border border-blue-200 p-6">
              <h1 className="text-3xl font-bold text-blue-700">
                {ticket.title}
              </h1>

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

            <div className="mt-4 rounded-lg border border-blue-200 p-6">
              <h2 className="text-xl font-bold text-blue-700">
                Work on this ticket
              </h2>

              <form
                onSubmit={handleSaveChanges}
                className="mt-4 space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="ticket-status"
                      className="block font-semibold text-gray-700"
                    >
                      Status
                    </label>
                    <select
                      id="ticket-status"
                      value={editStatus}
                      onChange={(event) =>
                        setEditStatus(event.target.value as TicketStatus)
                      }
                      className="mt-1 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-gray-900 focus:border-blue-600 focus:outline-none"
                    >
                      {statuses.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ticket-priority"
                      className="block font-semibold text-gray-700"
                    >
                      Priority
                    </label>
                    <select
                      id="ticket-priority"
                      value={editPriority}
                      onChange={(event) =>
                        setEditPriority(event.target.value as TicketPriority)
                      }
                      className="mt-1 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-gray-900 focus:border-blue-600 focus:outline-none"
                    >
                      {priorities.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ticket-assigned-to"
                      className="block font-semibold text-gray-700"
                    >
                      Assigned to
                    </label>
                    <select
                      id="ticket-assigned-to"
                      value={editAssignedTo}
                      onChange={(event) =>
                        setEditAssignedTo(event.target.value)
                      }
                      className="mt-1 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-gray-900 focus:border-blue-600 focus:outline-none"
                    >
                      <option value="">Nobody</option>
                      {users.map((user) => (
                        <option key={user.id} value={String(user.id)}>
                          {user.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {saveError && (
                  <p className="font-medium text-blue-700">{saveError}</p>
                )}
                {saveMessage && (
                  <p className="font-medium text-blue-700">{saveMessage}</p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </form>

              <div className="mt-5 border-t border-blue-100 pt-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSuggest}
                    disabled={suggesting}
                    className="rounded-lg border border-blue-600 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-60"
                  >
                    {suggesting ? "Suggesting..." : "Suggest"}
                  </button>

                  {suggestedPriority && (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-gray-700">
                        Suggested priority:{" "}
                        <strong className="text-blue-700">
                          {suggestedPriority}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={handleUseSuggestion}
                        className="rounded-lg bg-blue-600 px-3 py-1 font-semibold text-white hover:bg-blue-700"
                      >
                        Use
                      </button>
                    </div>
                  )}
                </div>

                {suggestError && (
                  <p className="mt-3 font-medium text-blue-700">
                    {suggestError}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-blue-200 p-6">
              <h2 className="text-xl font-bold text-blue-700">Replies</h2>

              <form onSubmit={handleSendReply} className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="reply-body"
                    className="block font-semibold text-gray-700"
                  >
                    Reply
                  </label>
                  <textarea
                    id="reply-body"
                    rows={4}
                    value={replyBody}
                    onChange={(event) => setReplyBody(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-blue-200 px-3 py-2 text-gray-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                {replyError && (
                  <p className="font-medium text-blue-700">{replyError}</p>
                )}
                {replyMessage && (
                  <p className="font-medium text-blue-700">{replyMessage}</p>
                )}

                <button
                  type="submit"
                  disabled={sendingReply}
                  className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {sendingReply ? "Sending..." : "Send"}
                </button>
              </form>

              <div className="mt-6">
                <h3 className="font-semibold text-gray-700">Old replies</h3>

                {repliesError ? (
                  <p className="mt-2 text-blue-700">{repliesError}</p>
                ) : replies.length === 0 ? (
                  <p className="mt-2 text-gray-600">No replies yet</p>
                ) : (
                  <ul className="mt-2 space-y-3">
                    {replies.map((reply) => (
                      <li
                        key={reply.id}
                        className="rounded-lg border border-blue-100 p-3"
                      >
                        <p className="whitespace-pre-wrap text-gray-800">
                          {reply.body}
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                          {reply.created_at
                            ? new Date(reply.created_at).toLocaleString()
                            : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        ) : notFound ? (
          <p className="mt-4 rounded-lg border border-blue-200 px-4 py-6 text-center text-gray-600">
            Ticket not found
          </p>
        ) : null}
      </div>
    </main>
  );
}
