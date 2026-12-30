"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AI_PROVIDER_OPTIONS,
  VICTOPIA_ADDRESS,
  isAiProviderName,
  type AiProviderName,
} from "@/lib/ai-providers";

type SavedProvider = {
  name: string;
  model: string;
  hint: string;
  active: boolean;
};

function getErrorMessage(data: unknown, fallback: string) {
  if (
    data &&
    typeof data === "object" &&
    typeof (data as { error?: unknown }).error === "string"
  ) {
    return (data as { error: string }).error;
  }
  return fallback;
}

async function fetchProviders(): Promise<SavedProvider[]> {
  const response = await fetch("/api/settings", { cache: "no-store" });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Could not load AI settings"));
  }

  if (!Array.isArray(data)) return [];

  return data.filter(
    (item): item is SavedProvider =>
      Boolean(item) &&
      typeof item === "object" &&
      typeof (item as SavedProvider).name === "string" &&
      typeof (item as SavedProvider).model === "string" &&
      typeof (item as SavedProvider).hint === "string" &&
      typeof (item as SavedProvider).active === "boolean"
  );
}

export default function SettingsPage() {
  const [providerName, setProviderName] =
    useState<AiProviderName>("Victopia");
  const [address, setAddress] = useState(VICTOPIA_ADDRESS);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [models, setModels] = useState<string[]>([]);

  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState("");

  const [providers, setProviders] = useState<SavedProvider[]>([]);
  const [providersLoading, setProvidersLoading] = useState(true);
  const [providersError, setProvidersError] = useState("");
  const [listMessage, setListMessage] = useState("");
  const [listError, setListError] = useState("");
  const [listBusy, setListBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadProviders() {
      try {
        const list = await fetchProviders();
        if (!cancelled) {
          setProviders(list);
          setProvidersError("");
        }
      } catch (error) {
        console.error("Failed to load AI settings:", error);
        if (!cancelled) {
          setProvidersError(
            error instanceof Error
              ? error.message
              : "Could not load AI settings"
          );
        }
      } finally {
        if (!cancelled) setProvidersLoading(false);
      }
    }

    loadProviders();
    return () => {
      cancelled = true;
    };
  }, []);

  async function refreshProviders() {
    const list = await fetchProviders();
    setProviders(list);
    setProvidersError("");
  }

  function handleProviderChange(value: string) {
    if (!isAiProviderName(value)) return;

    const option = AI_PROVIDER_OPTIONS.find((item) => item.name === value);
    setProviderName(value);
    setAddress(option?.address ?? "");
    setModels([]);
    setModel("");
    setFormMessage("");
    setFormError("");
  }

  async function handleCheckKey() {
    setFormError("");
    setFormMessage("");
    setModels([]);

    if (!address.trim().startsWith("https://")) {
      setFormError("Address must start with https://");
      return;
    }

    if (!apiKey.trim()) {
      setFormError("Please paste an API key");
      return;
    }

    setChecking(true);
    try {
      const response = await fetch("/api/settings/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: providerName,
          address: address.trim(),
          apiKey: apiKey.trim(),
        }),
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setFormError(getErrorMessage(data, "Could not check the API key"));
        return;
      }

      const list =
        data && Array.isArray((data as { models?: unknown }).models)
          ? ((data as { models: unknown[] }).models.filter(
              (item): item is string => typeof item === "string"
            ) as string[])
          : [];

      setModels(list);

      if (list.length === 0) {
        setFormError("The provider did not return any models.");
      } else {
        setFormMessage(`Key works. Choose one of the ${list.length} models.`);
      }
    } catch (error) {
      console.error("Failed to check API key:", error);
      setFormError("Could not check the API key");
    } finally {
      setChecking(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFormMessage("");

    if (!address.trim().startsWith("https://")) {
      setFormError("Address must start with https://");
      return;
    }

    if (!model.trim()) {
      setFormError("Please choose or type a model");
      return;
    }

    if (!apiKey.trim()) {
      setFormError("Please paste an API key");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: providerName,
          address: address.trim(),
          model: model.trim(),
          apiKey: apiKey.trim(),
        }),
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setFormError(getErrorMessage(data, "Could not save AI settings"));
        return;
      }

      setFormMessage("Settings saved.");
      setApiKey("");
      setModels([]);

      try {
        await refreshProviders();
      } catch (error) {
        setProvidersError(
          error instanceof Error
            ? error.message
            : "Could not load AI settings"
        );
      }
    } catch (error) {
      console.error("Failed to save AI settings:", error);
      setFormError("Could not save AI settings");
    } finally {
      setSaving(false);
    }
  }

  async function handleUse(name: string) {
    setListMessage("");
    setListError("");
    setListBusy(true);

    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "use", name }),
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setListError(getErrorMessage(data, "Could not use this provider"));
        return;
      }

      await refreshProviders();
      setListMessage(`${name} is now used for suggestions.`);
    } catch (error) {
      console.error("Failed to use provider:", error);
      setListError("Could not use this provider");
    } finally {
      setListBusy(false);
    }
  }

  async function handleTurnOff() {
    setListMessage("");
    setListError("");
    setListBusy(true);

    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "off" }),
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setListError(getErrorMessage(data, "Could not turn AI off"));
        return;
      }

      await refreshProviders();
      setListMessage("AI suggestions are turned off.");
    } catch (error) {
      console.error("Failed to turn AI off:", error);
      setListError("Could not turn AI off");
    } finally {
      setListBusy(false);
    }
  }

  async function handleRemove(name: string) {
    setListMessage("");
    setListError("");
    setListBusy(true);

    try {
      const response = await fetch(
        `/api/settings?name=${encodeURIComponent(name)}`,
        {
          method: "DELETE",
          cache: "no-store",
        }
      );
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setListError(getErrorMessage(data, "Could not remove provider"));
        return;
      }

      await refreshProviders();
      setListMessage(`${name} was removed.`);
    } catch (error) {
      console.error("Failed to remove provider:", error);
      setListError("Could not remove provider");
    } finally {
      setListBusy(false);
    }
  }

  const activeProvider = providers.find((provider) => provider.active);

  return (
    <main className="min-h-screen bg-white px-6 py-10 text-gray-900">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="text-blue-700 hover:text-blue-900 hover:underline"
        >
          Back to list
        </Link>

        <div className="mt-4 rounded-lg border border-blue-200 p-6">
          <h1 className="text-3xl font-bold text-blue-700">AI Settings</h1>
          <p className="mt-2 text-gray-600">
            Choose a provider, check the API key, and pick a model.
          </p>

          <form
            onSubmit={handleSave}
            className="mt-6 space-y-4"
            autoComplete="off"
          >
            <div>
              <label
                htmlFor="provider"
                className="block font-semibold text-gray-700"
              >
                Provider
              </label>
              <select
                id="provider"
                value={providerName}
                onChange={(event) => handleProviderChange(event.target.value)}
                className="mt-1 rounded-lg border border-blue-200 bg-white px-3 py-2 text-gray-900 focus:border-blue-600 focus:outline-none"
              >
                {AI_PROVIDER_OPTIONS.map((option) => (
                  <option key={option.name} value={option.name}>
                    {option.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="address"
                className="block font-semibold text-gray-700"
              >
                Address
              </label>
              <input
                id="address"
                name="ai-provider-address"
                type="url"
                value={address}
                readOnly={providerName !== "Other"}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="https://example.com/v1"
                autoComplete="off"
                spellCheck={false}
                className="mt-1 w-full rounded-lg border border-blue-200 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-600 focus:outline-none read-only:bg-blue-50"
              />
            </div>

            <div>
              <label
                htmlFor="api-key"
                className="block font-semibold text-gray-700"
              >
                API key
              </label>
              <input
                id="api-key"
                name="ai-provider-key"
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                autoComplete="new-password"
                spellCheck={false}
                autoCapitalize="off"
                className="mt-1 w-full rounded-lg border border-blue-200 px-3 py-2 text-gray-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="model"
                className="block font-semibold text-gray-700"
              >
                Model
              </label>
              <input
                id="model"
                name="ai-provider-model"
                type="text"
                list="ai-model-options"
                value={model}
                onChange={(event) => setModel(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder="Check the key, then choose a model"
                className="mt-1 w-full rounded-lg border border-blue-200 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-600 focus:outline-none"
              />
              <datalist id="ai-model-options">
                {models.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>

              {models.length > 0 && (
                <div className="mt-2 max-h-40 overflow-y-auto rounded-lg border border-blue-100 p-2">
                  <div className="flex flex-wrap gap-2">
                    {models.map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setModel(name)}
                        className={`rounded-lg border px-3 py-1 text-sm ${
                          model === name
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-blue-200 text-blue-700 hover:bg-blue-50"
                        }`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {formError && (
              <p className="font-medium text-blue-700">{formError}</p>
            )}
            {formMessage && (
              <p className="font-medium text-blue-700">{formMessage}</p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleCheckKey}
                disabled={checking}
                className="rounded-lg border border-blue-600 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-60"
              >
                {checking ? "Checking..." : "Check key"}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>

        <div className="mt-4 rounded-lg border border-blue-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-blue-700">
                Saved providers
              </h2>
              <p className="mt-1 text-gray-600">
                {activeProvider
                  ? `AI is on: ${activeProvider.name}`
                  : "AI is off"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleTurnOff}
              disabled={listBusy}
              className="rounded-lg border border-blue-600 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-60"
            >
              Turn AI off
            </button>
          </div>

          {listError && (
            <p className="mt-4 font-medium text-blue-700">{listError}</p>
          )}
          {listMessage && (
            <p className="mt-4 font-medium text-blue-700">{listMessage}</p>
          )}
          {providersError && (
            <p className="mt-4 font-medium text-blue-700">{providersError}</p>
          )}

          {providersLoading ? (
            <p className="mt-4 rounded-lg border border-blue-200 px-4 py-6 text-center text-gray-600">
              Loading AI settings...
            </p>
          ) : providers.length === 0 ? (
            <p className="mt-4 rounded-lg border border-blue-200 px-4 py-6 text-center text-gray-600">
              No providers saved yet
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-lg border border-blue-200">
              <table className="w-full border-collapse text-left">
                <thead className="bg-blue-600 text-white">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Name</th>
                    <th className="px-4 py-2 font-semibold">Model</th>
                    <th className="px-4 py-2 font-semibold">Key ending</th>
                    <th className="px-4 py-2 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {providers.map((provider) => (
                    <tr
                      key={provider.name}
                      className="border-t border-blue-100"
                    >
                      <td className="px-4 py-3">
                        <span>{provider.name}</span>
                        {provider.active && (
                          <span className="ml-2 inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-sm font-medium text-blue-800">
                            In use
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">{provider.model}</td>
                      <td className="px-4 py-3">...{provider.hint}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleUse(provider.name)}
                            disabled={listBusy}
                            className="rounded-lg border border-blue-600 px-3 py-1 font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-60"
                          >
                            Use this
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemove(provider.name)}
                            disabled={listBusy}
                            className="rounded-lg border border-blue-200 px-3 py-1 font-semibold text-gray-700 hover:bg-blue-50 disabled:opacity-60"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
