"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addTicket } from "@/lib/ticket-store";
import type { TicketPriority } from "@/lib/tickets";

const priorities: TicketPriority[] = ["Low", "Medium", "High"];

export default function NewTicketPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("Medium");
  const [titleError, setTitleError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (title.trim() === "") {
      setTitleError("Please enter a title");
      return;
    }

    addTicket({ title: title.trim(), description: description.trim(), priority });
    router.push("/");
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

        <div className="mt-4 rounded-lg border border-blue-200 p-6">
          <h1 className="text-3xl font-bold text-blue-700">New Ticket</h1>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="title"
                className="block font-semibold text-gray-700"
              >
                Title
              </label>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <input
                  id="title"
                  type="text"
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    if (titleError) setTitleError("");
                  }}
                  className="w-full max-w-sm rounded-lg border border-blue-200 px-3 py-2 text-gray-900 focus:border-blue-600 focus:outline-none"
                />
                {titleError && (
                  <span className="font-medium text-blue-700">{titleError}</span>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="description"
                className="block font-semibold text-gray-700"
              >
                Description
              </label>
              <textarea
                id="description"
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="mt-1 w-full rounded-lg border border-blue-200 px-3 py-2 text-gray-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="priority"
                className="block font-semibold text-gray-700"
              >
                Priority
              </label>
              <select
                id="priority"
                value={priority}
                onChange={(event) =>
                  setPriority(event.target.value as TicketPriority)
                }
                className="mt-1 rounded-lg border border-blue-200 bg-white px-3 py-2 text-gray-900 focus:border-blue-600 focus:outline-none"
              >
                {priorities.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
            >
              Submit
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
