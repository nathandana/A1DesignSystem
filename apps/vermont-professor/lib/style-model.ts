import { AppError } from "./wardrobe.ts";
import { check, usageClient, type Session } from "./server.ts";
function amount(name: string, fallback: number, zeroAllowed = false) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isFinite(value) || (zeroAllowed ? value < 0 : value <= 0))
    throw new AppError(503, "The stylist’s spending settings need attention.");
  return value;
}
export async function styleModel(
  session: Session,
  payload: { model: string; max_output_tokens: number; [key: string]: unknown },
  imageCount = 0,
) {
  const key = process.env.OPENAI_API_KEY;
  if (!key)
    throw new AppError(
      503,
      "AI suggestions are unavailable. You can put an outfit together yourself.",
    );
  const model = payload.model;
  if (
    model !== "gpt-4.1-mini" &&
    (!process.env.VP_INPUT_USD_PER_MILLION ||
      !process.env.VP_OUTPUT_USD_PER_MILLION)
  )
    throw new AppError(503, "Set the prices for the configured styling model.");
  const inputRate = amount("VP_INPUT_USD_PER_MILLION", 0.4);
  const outputRate = amount("VP_OUTPUT_USD_PER_MILLION", 1.6);
  const admin = usageClient();
  // One token per UTF-8 byte plus framing is a conservative reservation for text input.
  const reserve = Math.ceil(
    (Buffer.byteLength(
      JSON.stringify(payload, (key, value) =>
        key === "image_url" ? "[image]" : value,
      ),
    ) +
      1024 +
      5000 * imageCount) *
      inputRate +
      payload.max_output_tokens * outputRate,
  );
  const reservation = await admin.rpc("vp_reserve_usage", {
    p_owner: session.owner,
    p_model: model,
    p_reserve: reserve,
    p_limit: Math.floor(amount("VP_MONTHLY_LIMIT_USD", 2, true) * 1e6),
  });
  check(reservation.error);
  if (!reservation.data)
    throw new AppError(
      429,
      "The remaining monthly AI budget is too small to start this request. Choose pieces manually or retry after the monthly budget resets.",
      "monthly_ai_budget",
    );
  async function settle(
    status: string,
    cost: number | null,
    inputTokens?: number,
    outputTokens?: number,
  ) {
    const saved = await admin
      .from("vp_ai_usage")
      .update({
        status,
        cost_micro_usd: cost,
        input_tokens: inputTokens,
        output_tokens: outputTokens,
      })
      .eq("id", reservation.data)
      .eq("owner_id", session.owner);
    check(saved.error);
  }
  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(33000),
      cache: "no-store",
    });
  } catch (error) {
    await settle("unconfirmed", null);
    throw new AppError(
      503,
      error instanceof Error && error.name === "TimeoutError"
        ? "OpenAI did not finish the request within 33 seconds. Refresh and retry."
        : "Professor could not reach the AI stylist. Refresh and retry.",
      "stylist_connection",
      error instanceof Error ? error.name : undefined,
    );
  }
  if (!response.ok) {
    await settle("provider_error", response.status < 500 ? 0 : null);
    const details = await response.json().catch(() => null);
    const providerCode = String(details?.error?.code ?? "")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 70);
    const requestId = response.headers.get("x-request-id") ?? "";
    const message =
      providerCode === "insufficient_quota"
        ? "The configured OpenAI project has insufficient API credit. Check the project’s billing settings or use Choose pieces."
        : response.status === 429
          ? "OpenAI is rate-limiting outfit requests. Wait briefly and retry, or use Choose pieces."
          : [401, 403].includes(response.status)
            ? "OpenAI denied access to the configured stylist model. Check the project’s API key and model access or use Choose pieces."
            : "OpenAI could not complete the outfit request (HTTP " +
              response.status +
              "). Retry or use Choose pieces.";
    throw new AppError(
      503,
      message,
      "stylist_provider_" + response.status,
      [providerCode, requestId].filter(Boolean).join(" "),
    );
  }
  const result = await response.json();
  const incoming = result.usage?.input_tokens,
    outgoing = result.usage?.output_tokens;
  const cost =
    Number.isFinite(incoming) && Number.isFinite(outgoing)
      ? Math.ceil(incoming * inputRate + outgoing * outputRate)
      : null;
  await settle("completed", cost, incoming, outgoing);
  return result;
}
