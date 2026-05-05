import OpenAI from "openai";
import dotenv from 'dotenv';
import pathLib from 'path';
import { fileURLToPath } from 'url';

const __dirname = pathLib.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: pathLib.join(__dirname, '..', '.env') });

const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

/**
 * Safely parse JSON from LLM response — handles markdown code fences.
 */
function safeParseJSON(text) {
  if (!text) return null;

  // Strip markdown code fences (```json ... ``` or ``` ... ```)
  let cleaned = text.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch (e) {
    console.error("JSON parse error. Raw text:", text.substring(0, 200));
    throw new Error(`Failed to parse AI response as JSON: ${e.message}`);
  }
}

/**
 * Truncate text to fit within API context limits.
 * Keeps the most relevant parts (beginning + end) of the document.
 */
function truncateText(text, maxChars = 50000) {
  if (!text || text.length <= maxChars) return text;

  // Keep first 70% and last 30% — eligibility criteria are often
  // in the front section and annexures at the end
  const frontSize = Math.floor(maxChars * 0.7);
  const backSize = maxChars - frontSize;
  const front = text.substring(0, frontSize);
  const back = text.substring(text.length - backSize);

  console.log(`[AIEngine] Text truncated: ${text.length} → ${maxChars} chars (front: ${frontSize}, back: ${backSize})`);
  return front + '\n\n[... middle section omitted for brevity ...]\n\n' + back;
}

export const AIEngine = {
  /**
   * Extract eligibility criteria from tender text.
   * Returns a JSON array of criteria objects.
   */
  async extractCriteria(text) {
    // Truncate to avoid API context/timeout issues
    const truncatedText = truncateText(text, 50000);

    const response = await openai.chat.completions.create({
      model: "google/gemini-2.0-flash-001",
      messages: [
        {
          role: "system",
          content: `You are an expert at analyzing government tender documents. Extract all eligibility criteria from the given tender text.

Return ONLY a valid JSON array (no markdown, no explanation). Each element must have:
- "id": a unique short ID like "C1", "C2", etc.
- "name": short name of the criterion
- "description": detailed description
- "type": one of "financial", "technical", or "compliance"
- "mandatory": boolean (true if mandatory, false if optional/preferred)
- "threshold": the threshold value if applicable (e.g. "₹5 Crore", "3 projects"), or null

Example format:
[{"id":"C1","name":"Minimum Turnover","description":"...","type":"financial","mandatory":true,"threshold":"₹5 Crore"}]`
        },
        { role: "user", content: truncatedText }
      ],
    });

    const content = response.choices[0].message.content;
    const parsed = safeParseJSON(content);

    if (!Array.isArray(parsed)) {
      throw new Error("AI did not return an array of criteria.");
    }

    // Ensure each criterion has an id
    return parsed.map((c, i) => ({
      id: c.id || `C${i + 1}`,
      name: c.name || `Criterion ${i + 1}`,
      description: c.description || '',
      type: c.type || 'compliance',
      mandatory: c.mandatory !== undefined ? c.mandatory : true,
      threshold: c.threshold || null
    }));
  },

  /**
   * Evaluate a single bidder's documents against all criteria.
   * Returns evaluations per criterion + overall status.
   */
  async evaluateBidder(bidderText, criteria, bidderName) {
    const criteriaJSON = JSON.stringify(criteria.map(c => ({
      id: c.id,
      name: c.name,
      description: c.description,
      type: c.type,
      mandatory: c.mandatory,
      threshold: c.threshold
    })));

    const response = await openai.chat.completions.create({
      model: "google/gemini-2.0-flash-001",
      messages: [
        {
          role: "system",
          content: `You are an expert procurement evaluator. Evaluate a bidder's submission documents against the given eligibility criteria.

For EACH criterion, determine:
- "status": "eligible", "ineligible", or "review" (if unclear/ambiguous)
- "value": the extracted value from the document (e.g. "₹8.2 Crore")
- "confidence": integer 0-100 (your confidence in the assessment)
- "reason": brief explanation
- "source": which document/section the info was found in

Also determine:
- "overallStatus": "eligible" (all mandatory met), "ineligible" (any mandatory failed with high confidence), or "review" (any mandatory is unclear)
- "overallReason": brief summary

Return ONLY valid JSON (no markdown) in this exact format:
{
  "evaluations": {
    "<criterionId>": {"status":"...", "value":"...", "confidence":85, "reason":"...", "source":"..."},
    ...
  },
  "overallStatus": "eligible|ineligible|review",
  "overallReason": "..."
}

Here are the criteria to evaluate against:
${criteriaJSON}`
        },
        {
          role: "user",
          content: `Bidder: ${bidderName}\n\nSubmission Documents Content:\n${truncateText(bidderText, 40000) || '[No text content available]'}`
        }
      ],
    });

    const content = response.choices[0].message.content;
    const parsed = safeParseJSON(content);

    if (!parsed || typeof parsed !== 'object') {
      throw new Error("AI did not return a valid evaluation object.");
    }

    return {
      evaluations: parsed.evaluations || {},
      overallStatus: parsed.overallStatus || 'review',
      overallReason: parsed.overallReason || ''
    };
  }
};
