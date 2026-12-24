"use client";

import { useEffect, useState } from "react";
import {
  tickets as sampleTickets,
  type Ticket,
  type TicketPriority,
} from "@/lib/tickets";

let store: Ticket[] = [...sampleTickets];
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getTickets() {
  return store;
}

export function addTicket(input: {
  title: string;
  description: string;
  priority: TicketPriority;
}): Ticket {
  const nextId =
    store.reduce((max, ticket) => Math.max(max, ticket.id), 100) + 1;
  const ticket: Ticket = {
    id: nextId,
    title: input.title,
    description: input.description,
    status: "Open",
    priority: input.priority,
  };
  store = [...store, ticket];
  notify();
  return ticket;
}

export function useTickets() {
  const [allTickets, setAllTickets] = useState<Ticket[]>(sampleTickets);

  useEffect(() => {
    setAllTickets(getTickets());
    return subscribe(() => setAllTickets(getTickets()));
  }, []);

  return allTickets;
}
