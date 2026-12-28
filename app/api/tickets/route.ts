import { connection, NextResponse } from "next/server";
import { getSupabase, ticketColumns } from "./supabase";
import { sendTicketRaisedEmail } from "@/lib/email";
import type { TicketPriority } from "@/lib/tickets";

const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  await connection();
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("tickets")
      .select(ticketColumns)
      .order("id", { ascending: true });

    if (error) {
      console.error("GET /api/tickets failed:", error.message);
      return NextResponse.json(
        { error: "Could not load tickets" },
        { status: 500, headers: noStore }
      );
    }

    return NextResponse.json(data ?? [], { headers: noStore });
  } catch (error) {
    console.error("GET /api/tickets failed:", error);
    return NextResponse.json(
      { error: "Could not load tickets" },
      { status: 500, headers: noStore }
    );
  }
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400, headers: noStore }
      );
    }

    const input = (body ?? {}) as {
      title?: unknown;
      description?: unknown;
      priority?: unknown;
    };

    const title = typeof input.title === "string" ? input.title.trim() : "";
    if (!title) {
      return NextResponse.json(
        { error: "Please enter a title" },
        { status: 400, headers: noStore }
      );
    }

    const description =
      typeof input.description === "string" ? input.description.trim() : "";

    const priority = input.priority as TicketPriority;
    if (!["Low", "Medium", "High"].includes(priority)) {
      return NextResponse.json(
        { error: "Invalid priority" },
        { status: 400, headers: noStore }
      );
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("tickets")
      .insert({
        title,
        description,
        status: "Open",
        priority,
      })
      .select(ticketColumns)
      .single();

    if (error) {
      console.error("POST /api/tickets failed:", error.message);
      return NextResponse.json(
        { error: "Could not save ticket" },
        { status: 500, headers: noStore }
      );
    }

    await sendTicketRaisedEmail(data);

    return NextResponse.json(data, { status: 201, headers: noStore });
  } catch (error) {
    console.error("POST /api/tickets failed:", error);
    return NextResponse.json(
      { error: "Could not save ticket" },
      { status: 500, headers: noStore }
    );
  }
}
