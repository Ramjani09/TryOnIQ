const ALLOWED_SKIN = new Set(["warm", "cool", "neutral"]);
const ALLOWED_BODY = new Set(["rectangle", "oval", "hourglass"]);
const ALLOWED_STYLE = new Set(["casual", "formal", "traditional"]);

export function splitDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== "string") return null;

  // 1. Try standard base64 data URL
  const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/i.exec(dataUrl.trim());
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }

  // 2. Try raw or URL-encoded SVG/utf8 data URL
  const utfMatch = /^data:(image\/[a-zA-Z0-9+.-]+);(?:utf8|utf-8)?,(.*)$/i.exec(dataUrl.trim());
  if (utfMatch) {
    const mimeType = utfMatch[1];
    let rawContent = utfMatch[2];
    try {
      rawContent = decodeURIComponent(rawContent);
    } catch (_) {}
    const base64Data = Buffer.from(rawContent).toString("base64");
    return { mimeType, data: base64Data };
  }

  return null;
}

export function parseModelJson(text) {
  if (!text) throw new Error("Empty model reply");
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced ? fenced[1] : trimmed;
  return JSON.parse(raw);
}

export function normalizeAnalysis(raw, fallback) {
  const ids = Array.isArray(raw.recommendedIds)
    ? raw.recommendedIds.map(Number).filter((id) => Number.isFinite(id))
    : [];

  return {
    skinTone: ALLOWED_SKIN.has(raw.skinTone) ? raw.skinTone : fallback.skinTone,
    bodyType: ALLOWED_BODY.has(raw.bodyType) ? raw.bodyType : fallback.bodyType,
    style: ALLOWED_STYLE.has(raw.style) ? raw.style : fallback.style,
    note:
      typeof raw.note === "string" && raw.note.trim()
        ? raw.note.trim().slice(0, 280)
        : "",
    recommendedIds: ids,
  };
}

export async function analyzeWithGemini({ image, hints, catalog, customApiKey }) {
  const apiKey = customApiKey || process.env.GEMINI_API_KEY;
  const envModel = process.env.GEMINI_MODEL;

  if (!apiKey) {
    const error = new Error(
      "Missing GEMINI_API_KEY. Put it in .env.local or enter key in app settings."
    );
    error.status = 500;
    throw error;
  }

  const parts = splitDataUrl(image);
  if (!parts) {
    const error = new Error("Photo must be a valid image (JPEG, PNG, WEBP).");
    error.status = 400;
    throw error;
  }

  const prompt = `You are an expert shop floor fashion fitter for an in-store trial room experience. Look closely at the uploaded shopper photo and the available rack list catalog.
Determine undertone, body frame, and styling fit.
Return JSON ONLY (no markdown formatting outside JSON) in this exact structure:
{
  "skinTone": "warm" | "cool" | "neutral",
  "bodyType": "rectangle" | "oval" | "hourglass",
  "style": "casual" | "formal" | "traditional",
  "note": "A concise 1-2 sentence fitting tip explaining why this outfit fits their complexion & frame.",
  "recommendedIds": [2 to 5 garment IDs from the rack list, sorted best match first]
}

Shopper Notes & Hints:
- Target Skin Tone Hint: ${hints.skinTone}
- Target Body Frame Hint: ${hints.bodyType}
- Preferred Style Hint: ${hints.style}

Available Store Rack Catalog:
${JSON.stringify(catalog)}`;

  // Candidate models fallback chain
  const candidateModels = Array.from(
    new Set([
      envModel,
      "gemini-3.5-flash",
      "gemini-3.6-flash",
      "gemini-2.5-flash-lite",
      "gemini-flash-latest",
      "gemini-3.1-flash-lite",
    ].filter(Boolean))
  );

  let lastError = null;

  for (const model of candidateModels) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: parts.mimeType,
                    data: parts.data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: "application/json",
          },
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        const msg = payload?.error?.message || `Model ${model} failed (${response.status})`;
        // If model is deprecated/404 or 503 high demand, try next model in fallback list
        if (response.status === 404 || response.status === 503 || msg.includes("no longer available")) {
          console.warn(`Gemini Model [${model}] fallback triggered: ${msg}`);
          lastError = new Error(msg);
          lastError.status = response.status;
          continue;
        }
        const error = new Error(msg);
        error.status = response.status;
        throw error;
      }

      const text = payload?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text)
        .filter(Boolean)
        .join("\n");

      if (!text) {
        lastError = new Error(`Empty response content from model ${model}`);
        continue;
      }

      const parsed = parseModelJson(text);
      return normalizeAnalysis(parsed, hints);
    } catch (err) {
      if (err.status && err.status !== 404 && err.status !== 503) {
        throw err;
      }
      lastError = err;
    }
  }

  throw lastError || new Error("All Gemini API candidate models failed to process image.");
}
