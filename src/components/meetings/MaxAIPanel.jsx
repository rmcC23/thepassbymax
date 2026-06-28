import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Sparkles, Loader2, CheckSquare, FileText, Users, Bell,
  BookOpen, TrendingUp, ChevronDown, ChevronRight, Copy,
  Send, Mic, MicOff, ClipboardList
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";

const AI_ACTIONS = [
  { id: "summary",          icon: FileText,      label: "Meeting Summary",         color: "text-blue-400" },
  { id: "actions",          icon: CheckSquare,   label: "Extract Action Items",     color: "text-emerald-400" },
  { id: "attendance",       icon: Users,         label: "Attendance Summary",       color: "text-purple-400" },
  { id: "followup",         icon: Bell,          label: "Follow-up Reminders",      color: "text-amber-400" },
  { id: "training",         icon: BookOpen,      label: "Training Recommendations", color: "text-pink-400" },
  { id: "insights",         icon: TrendingUp,    label: "Operational Insights",     color: "text-cyan-400" },
  { id: "transcript",       icon: Mic,           label: "Format Transcript",        color: "text-orange-400" },
  { id: "tasks",            icon: ClipboardList, label: "Create Task List",         color: "text-rose-400" },
];

function ResultBlock({ result, onCopy }) {
  return (
    <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 mt-2">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-primary" />
          <span className="text-[11px] font-semibold text-primary">Max AI</span>
        </div>
        <button onClick={() => onCopy(result)}
          className="text-muted-foreground hover:text-foreground transition-colors p-0.5">
          <Copy className="w-3 h-3" />
        </button>
      </div>
      <div className="text-xs text-foreground/80 leading-relaxed prose prose-invert prose-xs max-w-none">
        <ReactMarkdown>{result}</ReactMarkdown>
      </div>
    </div>
  );
}

export default function MaxAIPanel({ meeting, notes, attendees, onActionItemsExtracted, onSummaryGenerated }) {
  const [activeAction, setActiveAction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({});
  const [transcript, setTranscript] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [expanded, setExpanded] = useState({});

  const chatMessages = notes.filter(n => n.note_type === "general_note");
  const actionItems = notes.filter(n => n.note_type === "action_item");
  const decisionNotes = notes.filter(n => n.note_type === "decision");

  const buildContext = () => {
    const lines = [];
    lines.push(`Meeting: ${meeting.title}`);
    if (meeting.description) lines.push(`Description: ${meeting.description}`);
    if (meeting.agenda) lines.push(`Agenda:\n${meeting.agenda}`);
    if (meeting.scope) lines.push(`Scope: ${meeting.scope}`);
    if (meeting.scheduled_start) lines.push(`Date: ${new Date(meeting.scheduled_start).toLocaleString()}`);
    if (meeting.duration_minutes) lines.push(`Duration: ${meeting.duration_minutes} minutes`);

    if (attendees.length) {
      lines.push(`\nAttendees (${attendees.length}):`);
      attendees.forEach(a => lines.push(`  - ${a.user_name} (${a.user_role?.replace(/_/g, " ")}) — ${a.attended ? "Present" : "Absent"}`));
    }

    if (decisionNotes.length) {
      lines.push(`\nNotes:`);
      decisionNotes.forEach(n => lines.push(`  - ${n.content}`));
    }

    if (chatMessages.length) {
      lines.push(`\nChat/Discussion:`);
      chatMessages.slice(-30).forEach(n => lines.push(`  [${n.author_name}]: ${n.content}`));
    }

    if (actionItems.length) {
      lines.push(`\nExisting Action Items:`);
      actionItems.forEach(a => lines.push(`  - ${a.content} (${a.action_item_assignee || "unassigned"}) [${a.action_item_status}]`));
    }

    if (transcript) {
      lines.push(`\nTranscript:\n${transcript}`);
    }

    return lines.join("\n");
  };

  const prompts = {
    summary: (ctx) => `You are Max AI, an expert restaurant operations assistant. Analyze this meeting and produce a professional, concise summary.

${ctx}

Write a clear meeting summary with:
1. **Key Discussion Points** (bullet list)
2. **Decisions Made** (bullet list)  
3. **Overall Meeting Outcome** (1-2 sentences)

Keep it actionable and restaurant-operations focused.`,

    actions: (ctx) => `You are Max AI. Extract ALL action items from this meeting.

${ctx}

Return a structured list of action items in this exact format:
**Action Items Extracted:**
- [ ] [ACTION] — Assigned to: [NAME or "Unassigned"] — Due: [DATE or "ASAP"] — Priority: [High/Normal/Low]

Be thorough. Include any implied tasks even if not explicitly stated. Focus on restaurant operations priorities.`,

    attendance: (ctx) => `You are Max AI. Generate an attendance summary for this meeting.

${ctx}

Provide:
1. **Attendance Rate**: X of Y present (%)
2. **Present**: list names and roles
3. **Absent**: list names and roles  
4. **Key Observations**: any attendance patterns or concerns (e.g., senior managers absent, full team present)
5. **Recommendation**: any follow-up needed for absentees?`,

    followup: (ctx) => `You are Max AI. Generate follow-up reminders for this meeting.

${ctx}

Create a structured follow-up plan:
1. **Immediate (Today)**: what needs to happen right now
2. **This Week**: short-term follow-ups with owners
3. **Next Meeting**: items to revisit at the next session
4. **Email Draft**: a brief follow-up email to send to attendees

Keep it practical for a restaurant management team.`,

    training: (ctx) => `You are Max AI, a restaurant training expert. Based on this meeting content, identify training opportunities.

${ctx}

Provide:
1. **Training Gaps Identified**: based on discussion topics and issues raised
2. **Recommended Training Modules**: specific topics to address
3. **Priority Staff**: which roles most need this training
4. **Suggested Timeline**: when to schedule training
5. **Resources**: types of resources needed (SOPs, videos, role-play, etc.)`,

    insights: (ctx) => `You are Max AI, a restaurant operations expert. Analyze this meeting for operational insights.

${ctx}

Provide:
1. **Operational Highlights**: what's going well
2. **Risk Areas**: potential problems identified
3. **Process Improvements**: specific recommendations
4. **Benchmarks to Watch**: KPIs or metrics to track based on discussion
5. **Strategic Recommendations**: 2-3 high-impact suggestions for leadership

Be specific, data-informed where possible, and focused on restaurant excellence.`,

    transcript: (ctx) => `You are Max AI. Clean and format the provided meeting transcript/notes into a professional meeting record.

${ctx}

Format output as:
## Meeting Record: [Title]
**Date:** [date] | **Duration:** [duration] | **Attendees:** [count]

### Discussion Log
[Format each point clearly with speaker attribution where known]

### Key Decisions
[Bulleted decisions]

### Action Items
[Formatted task list]

### Next Steps
[What happens after this meeting]`,

    tasks: (ctx) => `You are Max AI. Create a comprehensive task list from this meeting for the restaurant management team.

${ctx}

Format as a prioritized task checklist:

### 🔴 High Priority (Do Today)
- [ ] Task — Owner — Due

### 🟡 Medium Priority (This Week)
- [ ] Task — Owner — Due

### 🟢 Lower Priority (This Month)
- [ ] Task — Owner — Due

### 🔄 Recurring Tasks Created
- Any ongoing tasks that should become recurring checklists

Be specific and actionable.`,
  };

  const runAction = async (actionId) => {
    if (!actionId) return;
    setLoading(true);
    setActiveAction(actionId);
    const ctx = buildContext();

    const prompt = prompts[actionId]?.(ctx) || `${ctx}\n\nPlease analyze this meeting and provide insights.`;

    const result = await base44.integrations.Core.InvokeLLM({ prompt, model: "claude_sonnet_4_6" });
    const text = typeof result === "string" ? result : JSON.stringify(result);

    setResults(prev => ({ ...prev, [actionId]: text }));
    setExpanded(prev => ({ ...prev, [actionId]: true }));

    // Side effects
    if (actionId === "summary" && onSummaryGenerated) {
      await onSummaryGenerated(text);
    }

    setLoading(false);
    toast.success("Max AI analysis complete");
  };

  const runCustom = async () => {
    if (!customPrompt.trim()) return;
    setLoading(true);
    const ctx = buildContext();
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are Max AI, a restaurant operations expert. Here is meeting context:\n\n${ctx}\n\nUser question: ${customPrompt}`,
      model: "claude_sonnet_4_6"
    });
    const text = typeof result === "string" ? result : JSON.stringify(result);
    setResults(prev => ({ ...prev, custom: text }));
    setExpanded(prev => ({ ...prev, custom: true }));
    setCustomPrompt("");
    setLoading(false);
    toast.success("Max AI responded");
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-primary/20 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold">Max AI</p>
            <p className="text-[10px] text-muted-foreground">Meeting Intelligence</p>
          </div>
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary ml-auto" />}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Transcript input */}
        <div className="p-3 border-b border-border">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Paste Transcript (optional)</p>
          <textarea
            value={transcript}
            onChange={e => setTranscript(e.target.value)}
            placeholder="Paste meeting transcript or additional notes here to enhance AI analysis…"
            rows={3}
            className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground"
          />
        </div>

        {/* Quick actions */}
        <div className="p-3 space-y-1.5">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">AI Actions</p>
          {AI_ACTIONS.map(action => {
            const Icon = action.icon;
            const hasResult = !!results[action.id];
            const isExpanded = expanded[action.id];
            const isRunning = loading && activeAction === action.id;

            return (
              <div key={action.id} className="border border-border rounded-xl overflow-hidden">
                <button
                  onClick={() => {
                    if (hasResult) {
                      setExpanded(prev => ({ ...prev, [action.id]: !prev[action.id] }));
                    } else {
                      runAction(action.id);
                    }
                  }}
                  disabled={loading && activeAction !== action.id}
                  className={cn(
                    "w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-colors",
                    hasResult ? "hover:bg-muted/30" : "hover:bg-primary/5",
                    loading && activeAction !== action.id && "opacity-50"
                  )}
                >
                  {isRunning
                    ? <Loader2 className={cn("w-4 h-4 animate-spin shrink-0", action.color)} />
                    : <Icon className={cn("w-4 h-4 shrink-0", action.color)} />
                  }
                  <span className="text-xs font-medium flex-1">{action.label}</span>
                  {hasResult && (
                    <>
                      <Badge className="text-[9px] px-1.5 py-0 bg-primary/10 text-primary border-primary/20 border">Done</Badge>
                      {isExpanded ? <ChevronDown className="w-3 h-3 text-muted-foreground" /> : <ChevronRight className="w-3 h-3 text-muted-foreground" />}
                    </>
                  )}
                  {!hasResult && !isRunning && <span className="text-[10px] text-muted-foreground">Run →</span>}
                </button>

                {hasResult && isExpanded && (
                  <div className="px-3 pb-3">
                    <ResultBlock result={results[action.id]} onCopy={copyToClipboard} />
                    <button
                      onClick={() => runAction(action.id)}
                      disabled={loading}
                      className="mt-2 text-[10px] text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
                    >
                      <Sparkles className="w-2.5 h-2.5" /> Regenerate
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Custom question */}
        <div className="p-3 border-t border-border">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Ask Max a Question</p>
          <div className="flex gap-2">
            <Input
              value={customPrompt}
              onChange={e => setCustomPrompt(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && runCustom()}
              placeholder="e.g. What were the biggest risks discussed?"
              className="h-8 text-xs rounded-xl"
              disabled={loading}
            />
            <Button size="sm" className="h-8 w-8 p-0 rounded-xl shrink-0" onClick={runCustom} disabled={loading || !customPrompt.trim()}>
              {loading && activeAction === null ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            </Button>
          </div>
          {results.custom && expanded.custom && (
            <ResultBlock result={results.custom} onCopy={copyToClipboard} />
          )}
          {results.custom && !expanded.custom && (
            <button onClick={() => setExpanded(p => ({ ...p, custom: true }))}
              className="mt-1 text-[10px] text-primary hover:underline">Show answer</button>
          )}
        </div>

        {/* Note about credits */}
        <div className="px-4 pb-4">
          <p className="text-[10px] text-muted-foreground/50 text-center">Max uses claude_sonnet_4_6 · uses more integration credits</p>
        </div>
      </div>
    </div>
  );
}