import { connection, NextResponse } from "next/server";
import { getSupabase } from "../tickets/supabase";
import { encryptSecret } from "@/lib/ai-secret";
import {
  isAiProviderName,
  isHttpsAddress,
  normalizeAddress,
} from "@/lib/ai-providers";

const noStore = { "Cache-Control": "no-store" };
const safeColumns = "name, model, hint, active";

async function readJson(request: Request) {
  try {
    return (await request.json()) as unknown;
  } catch {
    return null;
  }
}

export async function GET() {
  await connection();

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("ai_providers")
      .select(safeColumns)
      .order("name", { ascending: true });

    if (error) {
      console.error("GET /api/settings failed:", error.message);
      return NextResponse.json(
        { error: "Could not load AI settings" },
        { status: 500, headers: noStore }
      );
    }

    return NextResponse.json(data ?? [], { headers: noStore });
  } catch (error) {
    console.error("GET /api/settings failed:", error);
    return NextResponse.json(
      { error: "Could not load AI settings" },
      { status: 500, headers: noStore }
    );
  }
}

export async function POST(request: Request) {
  await connection();

  try {
    const payload = await readJson(request);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400, headers: noStore }
      );
    }

    const input = payload as {
      name?: unknown;
      address?: unknown;
      model?: unknown;
      apiKey?: unknown;
      key?: unknown;
    };
    const name = typeof input.name === "string" ? input.name.trim() : "";
    const address =
      typeof input.address === "string" ? input.address.trim() : "";
    const model = typeof input.model === "string" ? input.model.trim() : "";
    const apiKey =
      typeof input.apiKey === "string"
        ? input.apiKey.trim()
        : typeof input.key === "string"
          ? input.key.trim()
          : "";

    if (!isAiProviderName(name)) {
      return NextResponse.json(
        { error: "Invalid provider" },
        { status: 400, headers: noStore }
      );
    }

    if (!isHttpsAddress(address)) {
      return NextResponse.json(
        { error: "Address must start with https://" },
        { status: 400, headers: noStore }
      );
    }

    if (!model) {
      return NextResponse.json(
        { error: "Please enter or choose a model" },
        { status: 400, headers: noStore }
      );
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: "Please paste an API key" },
        { status: 400, headers: noStore }
      );
    }

    let secret: string;
    try {
      secret = encryptSecret(apiKey);
    } catch (error) {
      console.error(
        "POST /api/settings could not encrypt key:",
        error instanceof Error ? error.message : "unknown error"
      );
      return NextResponse.json(
        { error: "Could not save settings. Check SETTINGS_SECRET." },
        { status: 500, headers: noStore }
      );
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("ai_providers")
      .upsert(
        {
          name,
          address: normalizeAddress(address),
          model,
          secret,
          hint: apiKey.slice(-4),
        },
        { onConflict: "name" }
      )
      .select(safeColumns)
      .single();

    if (error) {
      console.error("POST /api/settings failed:", error.message);
      return NextResponse.json(
        { error: "Could not save AI settings" },
        { status: 500, headers: noStore }
      );
    }

    return NextResponse.json(data, { status: 201, headers: noStore });
  } catch (error) {
    console.error("POST /api/settings failed:", error);
    return NextResponse.json(
      { error: "Could not save AI settings" },
      { status: 500, headers: noStore }
    );
  }
}

export async function PATCH(request: Request) {
  await connection();

  try {
    const payload = await readJson(request);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400, headers: noStore }
      );
    }

    const input = payload as { action?: unknown; name?: unknown };

    if (input.action === "off") {
      const supabase = getSupabase();
      const { error } = await supabase
        .from("ai_providers")
        .update({ active: false })
        .eq("active", true);

      if (error) {
        console.error("PATCH /api/settings off failed:", error.message);
        return NextResponse.json(
          { error: "Could not turn AI off" },
          { status: 500, headers: noStore }
        );
      }

      return NextResponse.json({ ok: true }, { headers: noStore });
    }

    if (input.action === "use") {
      const name = typeof input.name === "string" ? input.name.trim() : "";
      if (!name) {
        return NextResponse.json(
          { error: "Provider name is required" },
          { status: 400, headers: noStore }
        );
      }

      const supabase = getSupabase();
      const { data: existing, error: existingError } = await supabase
        .from("ai_providers")
        .select("name")
        .eq("name", name)
        .maybeSingle();

      if (existingError) {
        console.error("PATCH /api/settings lookup failed:", existingError.message);
        return NextResponse.json(
          { error: "Could not use this provider" },
          { status: 500, headers: noStore }
        );
      }

      if (!existing) {
        return NextResponse.json(
          { error: "Provider not found" },
          { status: 404, headers: noStore }
        );
      }

      const { error: offError } = await supabase
        .from("ai_providers")
        .update({ active: false })
        .eq("active", true);

      if (offError) {
        console.error("PATCH /api/settings off failed:", offError.message);
        return NextResponse.json(
          { error: "Could not use this provider" },
          { status: 500, headers: noStore }
        );
      }

      const { data, error } = await supabase
        .from("ai_providers")
        .update({ active: true })
        .eq("name", name)
        .select(safeColumns)
        .single();

      if (error) {
        console.error("PATCH /api/settings use failed:", error.message);
        return NextResponse.json(
          { error: "Could not use this provider" },
          { status: 500, headers: noStore }
        );
      }

      return NextResponse.json(data, { headers: noStore });
    }

    return NextResponse.json(
      { error: "Invalid action" },
      { status: 400, headers: noStore }
    );
  } catch (error) {
    console.error("PATCH /api/settings failed:", error);
    return NextResponse.json(
      { error: "Could not update AI settings" },
      { status: 500, headers: noStore }
    );
  }
}

export async function DELETE(request: Request) {
  await connection();

  try {
    const url = new URL(request.url);
    let name = url.searchParams.get("name")?.trim() ?? "";

    if (!name) {
      const payload = await readJson(request);
      if (payload && typeof payload === "object" && !Array.isArray(payload)) {
        const value = (payload as { name?: unknown }).name;
        if (typeof value === "string") name = value.trim();
      }
    }

    if (!name) {
      return NextResponse.json(
        { error: "Provider name is required" },
        { status: 400, headers: noStore }
      );
    }

    const supabase = getSupabase();
    const { error } = await supabase
      .from("ai_providers")
      .delete()
      .eq("name", name);

    if (error) {
      console.error("DELETE /api/settings failed:", error.message);
      return NextResponse.json(
        { error: "Could not remove provider" },
        { status: 500, headers: noStore }
      );
    }

    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) {
    console.error("DELETE /api/settings failed:", error);
    return NextResponse.json(
      { error: "Could not remove provider" },
      { status: 500, headers: noStore }
    );
  }
}
