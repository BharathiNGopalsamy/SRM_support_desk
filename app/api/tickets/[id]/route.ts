import { connection, NextResponse } from "next/server";
import { getSupabase, ticketColumns } from "../supabase";
import type { TicketPriority, TicketStatus } from "@/lib/tickets";

const noStore = { "Cache-Control": "no-store" };
const statuses: TicketStatus[] = ["Open", "In progress", "Closed"];
const priorities: TicketPriority[] = ["Low", "Medium", "High"];

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await connection();
  const { id } = await params;

  if (!/^\d+$/.test(id)) {
    return NextResponse.json(
      { error: "Ticket not found" },
      { status: 404, headers: noStore }
    );
  }

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("tickets")
      .select(ticketColumns)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error(`GET /api/tickets/${id} failed:`, error.message);
      return NextResponse.json(
        { error: "Could not load ticket" },
        { status: 500, headers: noStore }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Ticket not found" },
        { status: 404, headers: noStore }
      );
    }

    return NextResponse.json(data, { headers: noStore });
  } catch (error) {
    console.error(`GET /api/tickets/${id} failed:`, error);
    return NextResponse.json(
      { error: "Could not load ticket" },
      { status: 500, headers: noStore }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await connection();
  const { id } = await params;

  if (!/^\d+$/.test(id)) {
    return NextResponse.json(
      { error: "Ticket not found" },
      { status: 404, headers: noStore }
    );
  }

  try {
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400, headers: noStore }
      );
    }

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400, headers: noStore }
      );
    }

    const input = payload as {
      status?: unknown;
      priority?: unknown;
      assigned_to?: unknown;
    };
    const hasStatus = Object.prototype.hasOwnProperty.call(input, "status");
    const hasPriority = Object.prototype.hasOwnProperty.call(input, "priority");
    const hasAssigned = Object.prototype.hasOwnProperty.call(
      input,
      "assigned_to"
    );

    if (!hasStatus && !hasPriority && !hasAssigned) {
      return NextResponse.json(
        { error: "No fields to update" },
        { status: 400, headers: noStore }
      );
    }

    const updates: {
      status?: TicketStatus;
      priority?: TicketPriority;
      assigned_to?: number | null;
    } = {};

    if (hasStatus) {
      if (
        typeof input.status !== "string" ||
        !statuses.includes(input.status as TicketStatus)
      ) {
        return NextResponse.json(
          { error: "Invalid status" },
          { status: 400, headers: noStore }
        );
      }
      updates.status = input.status as TicketStatus;
    }

    if (hasPriority) {
      if (
        typeof input.priority !== "string" ||
        !priorities.includes(input.priority as TicketPriority)
      ) {
        return NextResponse.json(
          { error: "Invalid priority" },
          { status: 400, headers: noStore }
        );
      }
      updates.priority = input.priority as TicketPriority;
    }

    const supabase = getSupabase();

    if (hasAssigned) {
      const value = input.assigned_to;

      if (value === null) {
        updates.assigned_to = null;
      } else {
        let assignedId: number | null = null;

        if (
          typeof value === "number" &&
          Number.isSafeInteger(value) &&
          value > 0
        ) {
          assignedId = value;
        } else if (typeof value === "string" && /^\d+$/.test(value.trim())) {
          const parsed = Number(value.trim());
          if (Number.isSafeInteger(parsed) && parsed > 0) {
            assignedId = parsed;
          }
        }

        if (assignedId === null) {
          return NextResponse.json(
            { error: "Unknown person" },
            { status: 400, headers: noStore }
          );
        }

        const { data: user, error: userError } = await supabase
          .from("users")
          .select("id")
          .eq("id", assignedId)
          .maybeSingle();

        if (userError) {
          console.error(
            `PATCH /api/tickets/${id} failed to check user:`,
            userError.message
          );
          return NextResponse.json(
            { error: "Could not save ticket" },
            { status: 500, headers: noStore }
          );
        }

        if (!user) {
          return NextResponse.json(
            { error: "Unknown person" },
            { status: 400, headers: noStore }
          );
        }

        updates.assigned_to = assignedId;
      }
    }

    const { data, error } = await supabase
      .from("tickets")
      .update(updates)
      .eq("id", id)
      .select(ticketColumns)
      .maybeSingle();

    if (error) {
      console.error(`PATCH /api/tickets/${id} failed:`, error.message);
      return NextResponse.json(
        { error: "Could not save ticket" },
        { status: 500, headers: noStore }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Ticket not found" },
        { status: 404, headers: noStore }
      );
    }

    return NextResponse.json(data, { headers: noStore });
  } catch (error) {
    console.error(`PATCH /api/tickets/${id} failed:`, error);
    return NextResponse.json(
      { error: "Could not save ticket" },
      { status: 500, headers: noStore }
    );
  }
}
