import { connection, NextResponse } from "next/server";
import {
  isHttpsAddress,
  normalizeAddress,
} from "@/lib/ai-providers";

const noStore = { "Cache-Control": "no-store" };
const CHECK_TIMEOUT_MS = 15_000;

function extractModels(data: unknown): string[] {
  if (!data || typeof data !== "object") return [];

  const record = data as { data?: unknown; models?: unknown };
  const list = Array.isArray(record.data)
    ? record.data
    : Array.isArray(record.models)
      ? record.models
      : [];
  const models: string[] = [];

  for (const item of list) {
    if (typeof item === "string" && item) {
      models.push(item);
      continue;
    }

    if (!item || typeof item !== "object") continue;

    const model = item as { id?: unknown; name?: unknown };

    if (typeof model.id === "string" && model.id) {
      models.push(model.id);
    } else if (typeof model.name === "string" && model.name) {
      models.push(model.name.replace(/^models\//, ""));
    }
  }

  return [...new Set(models)].sort((a, b) => a.localeCompare(b));
}

export async function POST(request: Request) {
  await connection();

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

    const input = (payload ?? {}) as {
      address?: unknown;
      apiKey?: unknown;
      key?: unknown;
    };
    const address =
      typeof input.address === "string" ? input.address.trim() : "";
    const apiKey =
      typeof input.apiKey === "string"
        ? input.apiKey.trim()
        : typeof input.key === "string"
          ? input.key.trim()
          : "";

    if (!isHttpsAddress(address)) {
      return NextResponse.json(
        { error: "Address must start with https://" },
        { status: 400, headers: noStore }
      );
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: "Please paste an API key" },
        { status: 400, headers: noStore }
      );
    }

    let response: Response;
    try {
      response = await fetch(`${normalizeAddress(address)}/models`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
        cache: "no-store",
      });
    } catch (error) {
      const timedOut =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");
      return NextResponse.json(
        {
          error: timedOut
            ? "The provider took too long to answer."
            : "Could not reach the provider.",
        },
        { status: 502, headers: noStore }
      );
    }

    if (response.status === 401 || response.status === 403) {
      return NextResponse.json(
        { error: "The API key was refused by the provider." },
        { status: 400, headers: noStore }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          error: `The provider returned an error (${response.status}).`,
        },
        { status: 502, headers: noStore }
      );
    }

    const data = await response.json().catch(() => null);
    return NextResponse.json(
      { models: extractModels(data) },
      { headers: noStore }
    );
  } catch (error) {
    console.error("POST /api/settings/check failed:", error);
    return NextResponse.json(
      { error: "Could not check the API key." },
      { status: 500, headers: noStore }
    );
  }
}
