import { connection, NextResponse } from "next/server";
import { getSupabase, ticketColumns } from "../supabase";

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
