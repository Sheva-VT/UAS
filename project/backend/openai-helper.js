// backend/openai-helper.js
import fs from "fs";
import OpenAI from "openai";
import path from "path";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Helper that sends image to OpenAI and asks for JSON output
export async function analyzeReceipt(filePath) {
  // If filePath is local file, read buffer. If URL, pass URL.
  let imageInput;
  if (fs.existsSync(filePath)) {
    imageInput = fs.createReadStream(filePath);
  } else {
    imageInput = filePath; // treat as URL
  }

  // Prompt instructing strict JSON output
  const prompt = `
You are an OCR+parser for retail receipts. Read the receipt image carefully.
Return ONLY a valid JSON object (no explanations) with this exact structure:
{
  "items": [
    {"name": "<string>", "qty": <number>, "unit_price": <number>, "subtotal": <number>, "category": "<string>"}
  ],
  "total": <number>,
  "rawText": "<optional raw OCR text>"
}
- If qty is missing, default to 1.
- Try to normalize prices to numbers (no currency symbols).
- Auto-assign category (food, hygiene, household, electronics, other).
`;

  // Use responses API for vision-capable model (API details may vary by SDK).
  // This is a template call; adapt if your SDK expects multipart/form-data.
  const resp = await client.chat.completions.create({
    model: "gpt-5o-mini", // replace with the correct vision+chat model name you have access to
    messages: [
      { role: "system", content: "You are a strict JSON-outputting OCR parser." },
      { role: "user", content: prompt }
    ],
    modalities: ["text","image"],
    image: imageInput, // some SDKs accept images here; adapt per SDK
    temperature: 0
  });

  // Parse JSON from response text
  const text = resp.choices?.[0]?.message?.content || resp.output?.[0]?.content || "";
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    // fallback: try to extract JSON substring
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
  }

  if (!parsed) throw new Error("Failed to parse JSON from OpenAI response");

  return { ...parsed, rawText: parsed.rawText || text };
}
