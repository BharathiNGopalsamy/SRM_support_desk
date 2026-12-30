export const VICTOPIA_ADDRESS = "https://llm.victopialabs.com/v1";
export const GEMINI_ADDRESS =
  "https://generativelanguage.googleapis.com/v1beta/openai";

export const AI_PROVIDER_OPTIONS = [
  { name: "Victopia", address: VICTOPIA_ADDRESS },
  { name: "Gemini", address: GEMINI_ADDRESS },
  { name: "Other", address: "" },
] as const;

export type AiProviderName = (typeof AI_PROVIDER_OPTIONS)[number]["name"];

export function isAiProviderName(value: string): value is AiProviderName {
  return AI_PROVIDER_OPTIONS.some((option) => option.name === value);
}

export function isHttpsAddress(address: string): boolean {
  const trimmed = address.trim();
  if (!trimmed.startsWith("https://")) return false;

  try {
    const url = new URL(trimmed);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeAddress(address: string): string {
  return address.trim().replace(/\/+$/, "");
}
