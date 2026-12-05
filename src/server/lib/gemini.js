import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";

export const AI_UNAVAILABLE_MESSAGE = "AI service is temporarily unavailable.";

let client = null;

function getClient() {
  if (!env.GEMINI_API_KEY)
    throw new HttpError(503, "AI_NOT_CONFIGURED", AI_UNAVAILABLE_MESSAGE);
  if (!client)
    client = new GoogleGenAI({
      apiKey: env.GEMINI_API_KEY,
      httpOptions: { timeout: 120000 },
    });
  return client;
}

/**
 * Single entry point to Gemini. Returns the response text or throws an HttpError.
 * It never returns made-up content when the service fails.
 */
export async function generate({
  contents,
  systemInstruction,
  json = false,
  temperature = 0.4,
  maxOutputTokens = 4096,
}) {
  const ai = getClient();
  let response;
  try {
    response = await ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents,
      config: {
        systemInstruction,
        temperature,
        maxOutputTokens,
        ...(json ? { responseMimeType: "application/json" } : {}),
      },
    });
  } catch (err) {
    console.error(
      "Gemini request failed:",
      err?.name,
      err?.status ?? "",
      String(err?.message ?? "").slice(0, 200),
    );
    throw new HttpError(503, "AI_UNAVAILABLE", AI_UNAVAILABLE_MESSAGE);
  }
  const text = typeof response?.text === "string" ? response.text.trim() : "";
  if (!text)
    throw new HttpError(502, "AI_EMPTY_RESPONSE", AI_UNAVAILABLE_MESSAGE);
  return text;
}
