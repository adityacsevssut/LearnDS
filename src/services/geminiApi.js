import {
  DSA_SYSTEM_INSTRUCTION,
  GEMINI_API_KEY,
  GEMINI_MODEL,
} from "../constants/instructorConfig";

const GEMINI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";

/**
 * Calls the Gemini REST `generateContent` endpoint using `fetch`
 * (matching the curl POST request with `Content-Type` and `x-goog-api-key` headers).
 */
export async function askDsaInstructor({ messages, signal }) {
  if (!GEMINI_API_KEY) {
    throw new Error(
      "Missing VITE_GEMINI_API_KEY. Copy .env.example to .env, add your Gemini API key, and restart the dev server."
    );
  }

  const endpoint = `${GEMINI_BASE_URL}/${encodeURIComponent(GEMINI_MODEL)}:generateContent`;

  const contents = messages.map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.text }],
  }));

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": GEMINI_API_KEY,
    },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: DSA_SYSTEM_INSTRUCTION }],
      },
      contents,
    }),
    signal,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const apiMessage =
      data?.error?.message ||
      `Request failed with status ${response.status}.`;
    throw new Error(apiMessage);
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const rawText = parts.map((part) => part.text || "").join("");

  // Match the sanitization rule from the original JS code
  const cleanText = rawText.replace(/\*/g, "").trim();

  if (!cleanText) {
    const blockReason = data?.promptFeedback?.blockReason;
    throw new Error(
      blockReason
        ? `Response blocked (${blockReason}).`
        : "The instructor returned an empty response. Please try again."
    );
  }

  return cleanText;
}
