/**
 * BriefGenerator
 * Generates the daily briefing text — max 60 words / ~20 seconds spoken.
 * Pulls live data summary from app entities for context.
 */
import { base44 } from "@/api/base44Client";

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

/**
 * Gather lightweight context from dashboards to feed the LLM.
 * Returns a short context string — never throws.
 */
async function gatherContext() {
  try {
    const today = new Date().toISOString().split("T")[0];
    const [sales, schedules, lowStock, wasteLogs] = await Promise.allSettled([
      base44.entities.ActualSales.list("-date", 2),
      base44.entities.ScheduleShift.filter({ date: today }),
      base44.entities.Ingredient.filter({ in_stock: false }),
      base44.entities.WasteLog.list("-date", 5),
    ]);

    const salesData  = sales.status === "fulfilled" ? sales.value : [];
    const shifts     = schedules.status === "fulfilled" ? schedules.value : [];
    const stock      = lowStock.status === "fulfilled" ? lowStock.value : [];
    const waste      = wasteLogs.status === "fulfilled" ? wasteLogs.value : [];

    const todaySales = salesData[0]?.total_sales;
    const prevSales  = salesData[1]?.total_sales;
    const delta = todaySales && prevSales
      ? (((todaySales - prevSales) / prevSales) * 100).toFixed(1)
      : null;

    const noShows   = shifts.filter(s => s.status === "no_show").length;
    const published = shifts.filter(s => s.status === "published").length;

    const parts = [];
    if (delta) parts.push(`Sales ${delta > 0 ? "up" : "down"} ${Math.abs(delta)}% vs yesterday`);
    if (stock.length > 0) parts.push(`${stock.length} low-stock items`);
    if (noShows > 0) parts.push(`${noShows} no-show(s) today`);
    if (published > 0) parts.push(`${published} shifts scheduled`);
    if (waste.length > 0) parts.push(`${waste.length} recent waste entries`);

    return parts.length ? parts.join("; ") : "All systems nominal";
  } catch {
    return "Operations data unavailable";
  }
}

export async function generateBrief({ firstName = "Commander", today }) {
  const context = await gatherContext();
  const timeOfDay = getTimeOfDay();

  const prompt = `You are Max — a warm, intelligent AI chief of operations for a restaurant group. Generate a spoken daily briefing for ${firstName} on ${today}.

OPERATIONAL DATA:
${context}

VOICE CHARACTER:
Max sounds like a trusted operations director who knows the business inside and out. Warm, confident, slightly energetic. Never robotic. Uses contractions naturally — "you've", "we're", "here's", "let's". Never says "I am", "you are", or "processing". Favors phrases like "I've got some news", "Here's where we stand", "Worth keeping an eye on", "Let's get into it".

FORMAT — 5 to 7 sentences spoken aloud, conversational flow:
- Open with a natural good ${timeOfDay} greeting to ${firstName} — vary the phrasing, don't just say "Good ${timeOfDay}".
- Weave in 2 key data points from the operational context using natural transitions ("So,", "Also,", "One thing worth noting —", "Here's the good news —", "Heads up —").
- One sentence on the top priority action for today, phrased as a recommendation, not a command.
- Close warmly and briefly — like handing over to them, not signing off a report.

RULES:
- Plain text only. No markdown, no bullet points, no lists.
- Spell out all numbers and percentages in words (e.g. "twenty-eight percent", "four invoices").
- Vary sentence length — mix short punchy sentences with longer flowing ones.
- Never repeat the same sentence structure twice in a row.
- Sound like a real person, not a script.
- Maximum 7 sentences total.

Write the briefing now:`;

  const result = await base44.integrations.Core.InvokeLLM({ prompt });
  return result;
}

export function getFallbackBrief(firstName = "Commander") {
  const time = getTimeOfDay();
  const greetings = [
    `Hey ${firstName}, good ${time} — glad you're here.`,
    `Good ${time}, ${firstName}. Let's see what today's looking like.`,
    `${firstName}! Good ${time} — I've been keeping an eye on things for you.`,
  ];
  const greeting = greetings[Math.floor(Math.random() * greetings.length)];
  return `${greeting} Everything's looking solid across the board right now. I haven't spotted any major issues, so you're set up for a good shift. I'll flag anything the moment it changes — until then, you've got this.`;
}

/**
 * Extract up to 3 recommended action cards from briefing text + context.
 * Returns array of { label, route, priority }
 */
export async function generateActionCards({ briefText }) {
  try {
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Based on this daily briefing: "${briefText}"
      
Extract exactly 3 priority action items. For each, pick the most relevant route from this list:
/labor-dashboard, /food-cost-dashboard, /inventory, /daily-sales, /scheduling, /training-center, /manager-logbook, /ai-assistant, /reports, /vendor-portal

Return JSON only, no explanation:
{"cards": [{"label": "View Labor", "route": "/labor-dashboard", "priority": 1}, ...]}`,
      response_json_schema: {
        type: "object",
        properties: {
          cards: {
            type: "array",
            items: {
              type: "object",
              properties: {
                label: { type: "string" },
                route: { type: "string" },
                priority: { type: "number" }
              }
            }
          }
        }
      }
    });
    return result?.cards || getDefaultCards();
  } catch {
    return getDefaultCards();
  }
}

function getDefaultCards() {
  return [
    { label: "View Sales", route: "/daily-sales", priority: 1 },
    { label: "View Labor", route: "/labor-dashboard", priority: 2 },
    { label: "View Inventory", route: "/inventory", priority: 3 },
  ];
}