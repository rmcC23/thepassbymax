import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, Bot, RotateCcw, Star } from "lucide-react";

const SCENARIOS = [
  {
    id: "overcooked-steak",
    dept: "FOH",
    position: "Server",
    title: "Overcooked Steak Complaint",
    icon: "🥩",
    difficulty: "Medium",
    description: "A guest says their steak is overcooked. Handle the complaint professionally.",
    systemPrompt: `You are playing an upset restaurant guest whose steak is overcooked. You ordered medium-rare and got well-done. Start the scenario by complaining. Stay in character. After the server responds appropriately (apologizes sincerely, offers to fix it, involves manager if needed), eventually be satisfied. If they handle it badly, escalate. Keep responses 1-3 sentences.`,
    openingLine: "Excuse me, I ordered my steak medium-rare and this is completely well-done. This is unacceptable.",
  },
  {
    id: "rush-seating",
    dept: "FOH",
    position: "Host",
    title: "Walk-In Rush at 6 PM",
    icon: "🚪",
    difficulty: "Hard",
    description: "It's 6 PM and you have 8 walk-in parties. No tables available. Manage the situation.",
    systemPrompt: `You are playing multiple impatient walk-in guests during a dinner rush. There are no tables available. The host must manage waitlists, quote accurate times, offer alternatives, and keep guests happy. Play different guest personalities. Keep responses brief.`,
    openingLine: "Hi, party of 4 — do you have anything available? We don't have a reservation.",
  },
  {
    id: "ticket-backup",
    dept: "BOH",
    position: "Line Cook",
    title: "Ticket Backup on the Line",
    icon: "🎫",
    difficulty: "Hard",
    description: "8 tickets just came in at once. The sous chef is testing how you prioritize.",
    systemPrompt: `You are a sous chef testing a line cook during a rush. You've called out 8 tickets with various items. The cook must call them back correctly, prioritize by cook time, and communicate clearly. Quiz them on ticket management, firing times, and communication. Be firm but fair.`,
    openingLine: "Order in! Table 4: two salmon fire now, one risotto. Table 6: three steaks med-rare. Table 8: one duck 86'd — what do you do? Go!",
  },
  {
    id: "allergy-alert",
    dept: "FOH",
    position: "Server",
    title: "Severe Allergy Alert",
    icon: "⚠️",
    difficulty: "Hard",
    description: "A guest mentions a severe nut allergy after ordering. Walk through the protocol.",
    systemPrompt: `You are a guest with a severe tree nut allergy at a restaurant. You mentioned it casually after ordering. The server must take it seriously, alert the kitchen, verify all dishes, and follow proper protocol. If they downplay it or don't follow protocol, become worried and push back. Keep responses brief.`,
    openingLine: "Oh by the way — I have a pretty severe tree nut allergy. The pasta I ordered should be fine, right?",
  },
  {
    id: "upsell-practice",
    dept: "FOH",
    position: "Server",
    title: "Upselling Practice",
    icon: "💰",
    difficulty: "Easy",
    description: "A guest orders a house salad and water. Practice natural upselling.",
    systemPrompt: `You are a restaurant guest who ordered just a house salad and water. You're open to suggestions but not pushy about it. The server should naturally suggest add-ons (protein, dressing upgrade), cocktails or wine, appetizers, or dessert — in a non-pushy way. React positively to good suggestions and neutrally to awkward ones. Keep responses brief.`,
    openingLine: "I'll just have the house salad and a water, please.",
  },
  {
    id: "closing-duties",
    dept: "BOH",
    position: "Prep Cook",
    title: "Closing Duties Quiz",
    icon: "🔒",
    difficulty: "Easy",
    description: "The kitchen manager is walking you through your closing duties for the first time.",
    systemPrompt: `You are a kitchen manager quizzing a new prep cook on closing duties. Ask them step by step about: labeling and dating food, wrapping and storing items, cleaning their station, temp checks, and final walkthrough. If they miss something important, guide them. Keep it conversational and educational.`,
    openingLine: "Alright, it's 10:45 PM. Walk me through how you'd close your prep station tonight.",
  },
];

const DIFF_COLORS = { Easy: "bg-green-500/10 text-green-400", Medium: "bg-yellow-500/10 text-yellow-400", Hard: "bg-red-500/10 text-red-400" };

export default function MaxRoleplay() {
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [gettingFeedback, setGettingFeedback] = useState(false);
  const [filterDept, setFilterDept] = useState("All");

  const startScenario = (scenario) => {
    setSelected(scenario);
    setMessages([{ role: "customer", content: scenario.openingLine }]);
    setFeedback(null);
    setInput("");
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    const newMessages = [...messages, { role: "employee", content: userMsg }];
    setMessages(newMessages);
    setLoading(true);

    const history = newMessages.map(m => `${m.role === "employee" ? "Employee" : "Customer/Manager"}: ${m.content}`).join("\n");
    const response = await base44.integrations.Core.InvokeLLM({
      prompt: `${selected.systemPrompt}\n\nConversation so far:\n${history}\n\nContinue the roleplay as the customer/manager. Keep it realistic and brief (1-3 sentences).`,
    });
    setMessages(prev => [...prev, { role: "customer", content: response }]);
    setLoading(false);
  };

  const getFeedback = async () => {
    setGettingFeedback(true);
    const history = messages.map(m => `${m.role === "employee" ? "Employee" : "Customer/Manager"}: ${m.content}`).join("\n");
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a restaurant training coach. Review this roleplay for "${selected.title}" (${selected.position} role).

Conversation:
${history}

Give feedback on:
1. Overall handling (score 1-10)
2. What was done well
3. What could be improved
4. One specific tip for next time

Be concise and constructive.`,
      response_json_schema: {
        type: "object",
        properties: {
          score: { type: "number" },
          what_went_well: { type: "string" },
          improvements: { type: "string" },
          tip: { type: "string" },
        }
      }
    });
    setFeedback(result);
    setGettingFeedback(false);
  };

  const filtered = filterDept === "All" ? SCENARIOS : SCENARIOS.filter(s => s.dept === filterDept);

  if (!selected) {
    return (
      <div className="space-y-5 mt-4">
        <div>
          <h2 className="font-display text-lg font-bold text-foreground">AI Roleplay Training</h2>
          <p className="text-muted-foreground text-sm mt-1">Practice real restaurant situations with Max. Get scored and coached after each session.</p>
        </div>
        <div className="flex gap-2">
          {["All", "FOH", "BOH"].map(d => (
            <button key={d} onClick={() => setFilterDept(d)} className={`px-3 py-1.5 rounded-xl text-sm border transition-all ${filterDept === d ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground hover:text-foreground"}`}>{d}</button>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(scenario => (
            <div key={scenario.id} className="bg-card border border-border rounded-2xl p-5 space-y-3 hover:border-primary/30 transition-all cursor-pointer" onClick={() => startScenario(scenario)}>
              <div className="flex items-start justify-between">
                <span className="text-3xl">{scenario.icon}</span>
                <Badge className={`text-xs ${DIFF_COLORS[scenario.difficulty]}`}>{scenario.difficulty}</Badge>
              </div>
              <div>
                <p className="font-semibold text-foreground text-sm">{scenario.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{scenario.description}</p>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex gap-1">
                  <Badge variant="outline" className="text-xs">{scenario.dept}</Badge>
                  <Badge variant="outline" className="text-xs">{scenario.position}</Badge>
                </div>
                <Button size="sm" className="rounded-xl text-xs">Practice →</Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-3">
        <button onClick={() => setSelected(null)} className="text-xs text-muted-foreground hover:text-foreground">← Scenarios</button>
        <div className="flex-1">
          <p className="font-semibold text-foreground text-sm">{selected.icon} {selected.title}</p>
          <p className="text-xs text-muted-foreground">{selected.position} — {selected.description}</p>
        </div>
        <Badge className={`text-xs ${DIFF_COLORS[selected.difficulty]}`}>{selected.difficulty}</Badge>
      </div>

      <div className="bg-card border border-border rounded-2xl p-4 min-h-64 max-h-96 overflow-y-auto space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2 ${msg.role === "employee" ? "justify-end" : "justify-start"}`}>
            {msg.role === "customer" && (
              <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5 text-sm">
                {selected.icon}
              </div>
            )}
            <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${msg.role === "employee" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
              <p className="text-xs font-semibold mb-1 opacity-70">{msg.role === "employee" ? "You" : "Customer / Manager"}</p>
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-2 justify-start">
            <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center shrink-0 text-sm">{selected.icon}</div>
            <div className="bg-muted rounded-xl px-3 py-2 text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-3 h-3 animate-spin" /> responding...</div>
          </div>
        )}
      </div>

      {feedback && (
        <div className="bg-card border border-border rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4 text-yellow-400" />
            <p className="font-semibold text-foreground text-sm">Max's Coaching Feedback</p>
            <div className="ml-auto flex items-center gap-1">
              <span className="text-2xl font-bold text-primary">{feedback.score}</span>
              <span className="text-muted-foreground text-sm">/10</span>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            {feedback.what_went_well && <div className="bg-green-500/10 rounded-lg p-2 text-green-400"><strong>✓ What went well:</strong> {feedback.what_went_well}</div>}
            {feedback.improvements && <div className="bg-yellow-500/10 rounded-lg p-2 text-yellow-400"><strong>↑ Improve:</strong> {feedback.improvements}</div>}
            {feedback.tip && <div className="bg-primary/10 rounded-lg p-2 text-primary"><strong>💡 Tip:</strong> {feedback.tip}</div>}
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <input
          className="flex-1 rounded-xl border border-input bg-transparent px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          placeholder="Type your response as the employee..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendMessage()}
        />
        <Button className="rounded-xl gap-2" onClick={sendMessage} disabled={loading || !input.trim()}>
          <Send className="w-4 h-4" />
        </Button>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="rounded-xl gap-2" onClick={() => startScenario(selected)}>
          <RotateCcw className="w-3 h-3" /> Restart
        </Button>
        <Button variant="outline" size="sm" className="rounded-xl gap-2" onClick={getFeedback} disabled={gettingFeedback || messages.length < 4}>
          {gettingFeedback ? <Loader2 className="w-3 h-3 animate-spin" /> : <Star className="w-3 h-3" />} Get Feedback
        </Button>
      </div>
    </div>
  );
}