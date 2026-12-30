import { connection, NextResponse } from "next/server";
import { getSupabase, ticketColumns } from "../../supabase";
import { sendTicketReplyEmail } from "@/lib/email";

const noStore = { "Cache-Control": "no-store" };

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
    const { data: ticket, error: ticketError } = await supabase
      .from("tickets")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (ticketError) {
      console.error(
        `GET /api/tickets/${id}/replies failed to load ticket:`,
        ticketError.message
      );
      return NextResponse.json(
        { error: "Could not load replies" },
        { status: 500, headers: noStore }
      );
    }

    if (!ticket) {
      return NextResponse.json(
        { error: "Ticket not found" },
        { status: 404, headers: noStore }
      );
    }

    const { data, error } = await supabase
      .from("replies")
      .select("id, ticket_id, body, created_at")
      .eq("ticket_id", id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (error) {
      console.error(
        `GET /api/tickets/${id}/replies failed:`,
        error.message
      );
      return NextResponse.json(
        { error: "Could not load replies" },
        { status: 500, headers: noStore }
      );
    }

    return NextResponse.json(data ?? [], { headers: noStore });
  } catch (error) {
    console.error(`GET /api/tickets/${id}/replies failed:`, error);
    return NextResponse.json(
      { error: "Could not load replies" },
      { status: 500, headers: noStore }
    );
  }
}

export async function POST(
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

    const text =
      typeof (payload as { body?: unknown } | null)?.body === "string"
        ? (payload as { body: string }).body.trim()
        : "";

    if (!text) {
      return NextResponse.json(
        { error: "Please enter a reply" },
        { status: 400, headers: noStore }
      );
    }

    const supabase = getSupabase();
    const { data: ticket, error: ticketError } = await supabase
      .from("tickets")
      .select(ticketColumns)
      .eq("id", id)
      .maybeSingle();

    if (ticketError) {
      console.error(
        `POST /api/tickets/${id}/replies failed to load ticket:`,
        ticketError.message
      );
      return NextResponse.json(
        { error: "Could not save reply" },
        { status: 500, headers: noStore }
      );
    }

    if (!ticket) {
      return NextResponse.json(
        { error: "Ticket not found" },
        { status: 404, headers: noStore }
      );
    }

    const { data: reply, error: replyError } = await supabase
      .from("replies")
      .insert({
        ticket_id: id,
        body: text,
      })
      .select("id, ticket_id, body, created_at")
      .single();

    if (replyError) {
      console.error(
        `POST /api/tickets/${id}/replies failed:`,
        replyError.message
      );
      return NextResponse.json(
        { error: "Could not save reply" },
        { status: 500, headers: noStore }
      );
    }

    const emailSent = await sendTicketReplyEmail(ticket, reply);

    return NextResponse.json(
      {
        ...reply,
        emailSent,
        ...(emailSent
          ? {}
          : {
              emailMessage:
                "Reply saved, but the email notification could not be sent.",
            }),
      },
      { status: 201, headers: noStore }
    );
  } catch (error) {
    console.error(`POST /api/tickets/${id}/replies failed:`, error);
    return NextResponse.json(
      { error: "Could not save reply" },
      { status: 500, headers: noStore }
    );
  }
}
