import { connection, NextResponse } from "next/server";
import { getSupabase } from "../tickets/supabase";

const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  await connection();

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("users")
      .select("id, name")
      .order("id", { ascending: true });

    if (error) {
      console.error("GET /api/users failed:", error.message);
      return NextResponse.json(
        { error: "Could not load users" },
        { status: 500, headers: noStore }
      );
    }

    return NextResponse.json(data ?? [], { headers: noStore });
  } catch (error) {
    console.error("GET /api/users failed:", error);
    return NextResponse.json(
      { error: "Could not load users" },
      { status: 500, headers: noStore }
    );
  }
}
