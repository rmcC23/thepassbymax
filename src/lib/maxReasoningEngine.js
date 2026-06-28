/**
 * Max Reasoning Engine v2
 * Intent-aware LLM responses with full conversation context + emotional intelligence.
 */
import { base44 } from "@/api/base44Client";
import { getHistory, addToHistory, detectEmotion, classifyIntent } from "./maxVoicePipeline";

function buildPrompt(userText, firstName, intent, screenContext, emotionalTone) {
  const history = getHistory()
    .map(h => `${h.role === "user" ? "User" : "Max"}: ${h.content}`)
    .join("\n");

  const emotionNote = {
    frustrated:   "The user seems frustrated. Be extra calm, empathetic, and solution-focused.",
    excited:      "The user seems excited. Match their energy — be upbeat and affirming.",
    urgent:       "The user is in a hurry. Be brief, direct, and action-oriented.",
    default:      "",
  }[emotionalTone] || "";

  return `You are Max — a sharp, warm AI chief of operations for a restaurant business. You speak like a trusted senior colleague: confident, human, occasionally witty, never robotic or corporate.

VOICE PERSONA RULES:
- Use contractions naturally: "you've", "we're", "here's", "let's", "I've", "that's"
- Never say: "I am processing", "Certainly!", "As an AI", "I understand that you", "you are"
- Start with the answer — never bury the lead
- Mix short punchy sentences with context sentences for natural rhythm
- Use natural openers: "So,", "Here's the thing —", "Good news:", "Heads up —", "Quick update:"
- End with a clear next step or offer when relevant
- Sound like someone who genuinely cares about this restaurant's success

CONTEXT:
- User: ${firstName || "the team"}
- Detected intent: ${intent}
- Current page: ${screenContext || "Operations dashboard"}
${emotionNote ? `- Emotional tone: ${emotionNote}` : ""}

CONVERSATION HISTORY:
${history || "(fresh conversation)"}

RESPONSE RULES:
- 2–4 sentences maximum for voice delivery
- Plain text only — no markdown, asterisks, bullet points, or headers
- Resolve all pronouns — never leave "it", "that", or "those" ambiguous
- Use specific numbers if mentioned in history or context
- If you don't have data, say so honestly and offer to help find it

User says: "${userText}"

Max responds (plain text, conversational, 2-4 sentences max):`;
}

// Detect emotional tone of user's message
function detectUserTone(text) {
  if (/this is ridiculous|not working|broken|terrible|hate|frustrated|again\?!/i.test(text)) return "frustrated";
  if (/\!{2,}|awesome|love|great|amazing|can't wait/i.test(text)) return "excited";
  if (/asap|right now|urgent|hurry|immediately|quick/i.test(text)) return "urgent";
  return "default";
}

export async function askMax({ text, firstName, screenContext, onChunk }) {
  const intent = classifyIntent(text);
  const userTone = detectUserTone(text);
  addToHistory("user", text);

  const prompt = buildPrompt(text, firstName, intent, screenContext, userTone);

  const response = await base44.integrations.Core.InvokeLLM({ prompt });
  const reply = typeof response === "string" ? response : JSON.stringify(response);

  addToHistory("assistant", reply);
  onChunk?.(reply);
  return { text: reply, intent, emotion: detectEmotion(reply) };
}

export { classifyIntent };