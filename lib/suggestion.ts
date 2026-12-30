import type { TicketPriority } from "./tickets.ts";

export type Suggestion = {
  priority: TicketPriority;
};

export function checkSuggestion(data: unknown): Suggestion | null {
  if (!data || typeof data !== "object") {
    return null;
  }

  const priority = (data as { priority?: unknown }).priority;

  if (priority === "Low" || priority === "Medium" || priority === "High") {
    return { priority };
  }

  return null;
}
