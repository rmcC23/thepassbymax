import { useState, useRef, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { format, startOfWeek, addDays, subWeeks } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Bot, Send, Loader2, Sparkles, Calendar, AlertTriangle,
  TrendingUp, TrendingDown, Users, Clock, DollarSign,
  CheckCircle, XCircle, ChevronRight, RefreshCw, Zap
} from "lucide-react";
import SchedulePreviewGrid from "../components/scheduling/SchedulePreviewGrid";

const QUICK_PROMPTS = [
  { label: "Generate this week's schedule", icon: Calendar },
  { label: "Find overtime risks", icon: AlertTriangle },
  { label: "Recommend staffing cuts", icon: TrendingDown },
  { label: "Identify coverage gaps", icon: Users },
  { label: "Optimize labor cost", icon: DollarSign },
  { label: "Copy last week's schedule", icon: RefreshCw },
];

export default function MaxScheduler() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hi! I'm Max, your AI scheduling assistant. I can generate schedules, flag overtime risks, identify coverage gaps, and optimize your labor costs.\n\nWhat would you like to do this week?",
      type: "greeting"
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedShifts, setGeneratedShifts] = useState(null);
  const [publishLoading, setPublishLoading] = useState(false);
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 0 }));
  const messagesEndRef = useRef(null);

  const weekStartStr = format(weekStart, "yyyy-MM-dd");
  const weekEndStr = format(addDays(weekStart, 6), "yyyy-MM-dd");

  const { data: employees = [] } = useQuery({
    queryKey: ["employees-active"],
    queryFn: () => base44.entities.Employee.filter({ status: "active" }),
  });

  const { data: existingShifts = [] } = useQuery({
    queryKey: ["schedule-shifts", weekStartStr],
    queryFn: () => base44.entities.ScheduleShift.filter({ week_start: weekStartStr }),
  });

  const { data: lastWeekShifts = [] } = useQuery({
    queryKey: ["schedule-shifts", format(subWeeks(weekStart, 1), "yyyy-MM-dd")],
    queryFn: () => base44.entities.ScheduleShift.filter({
      week_start: format(subWeeks(weekStart, 1), "yyyy-MM-dd")
    }),
  });

  const { data: timeOffRequests = [] } = useQuery({
    queryKey: ["time-off-approved"],
    queryFn: () => base44.entities.TimeOffRequest.filter({ status: "approved" }),
  });

  const { data: availability = [] } = useQuery({
    queryKey: ["availability"],
    queryFn: () => base44.entities.EmployeeAvailability.list(),
  });

  const { data: laborTargets = [] } = useQuery({
    queryKey: ["labor-targets"],
    queryFn: () => base44.entities.LaborTarget.list(),
  });

  const { data: forecastedSales = [] } = useQuery({
    queryKey: ["forecasted-sales", weekStartStr],
    queryFn: () => base44.entities.ForecastedSales.filter({ week_start: weekStartStr }),
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(text) {
    const userMsg = text || input;
    if (!userMsg.trim()) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setLoading(true);

    const context = buildContext();

    try {
      const result = await base44.integrations.Core.InvokeLLM({
        model: "claude_sonnet_4_6",
        prompt: buildPrompt(userMsg, context),
        response_json_schema: {
          type: "object",
          properties: {
            message: { type: "string" },
            recommendations: { type: "array", items: { type: "object" } },
            generated_shifts: { type: "array", items: { type: "object" } },
            summary: { type: "object" },
            has_schedule: { type: "boolean" }
          }
        }
      });

      const aiReply = result;
      if (aiReply.generated_shifts?.length > 0) {
        setGeneratedShifts(aiReply.generated_shifts);
      }
      setMessages(prev => [...prev, {
        role: "assistant",
        content: aiReply.message,
        recommendations: aiReply.recommendations || [],
        summary: aiReply.summary,
        has_schedule: aiReply.has_schedule
      }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "Sorry, I ran into an issue analyzing your schedule. Please try again.",
        type: "error"
      }]);
    }
    setLoading(false);
  }

  function buildContext() {
    const approvedTimeOff = timeOffRequests.filter(t => {
      const start = new Date(t.start_date);
      const end = new Date(t.end_date);
      const wStart = new Date(weekStartStr);
      const wEnd = new Date(weekEndStr);
      return start <= wEnd && end >= wStart;
    });

    const totalForecast = forecastedSales.reduce((a, s) => a + (s.forecast_total || 0), 0);
    const laborTarget = laborTargets[0];

    return {
      week: `${weekStartStr} to ${weekEndStr}`,
      employee_count: employees.length,
      employees: employees.map(e => ({
        id: e.id,
        name: `${e.first_name} ${e.last_name}`,
        role: e.role,
        position: e.primary_position_id,
        max_hours: e.max_hours_per_week || 40,
        rate: e.default_hourly_rate || 15,
      })),
      existing_shifts: existingShifts.length,
      last_week_shifts: lastWeekShifts.length,
      time_off_conflicts: approvedTimeOff.map(t => ({
        employee: t.employee_name,
        dates: `${t.start_date} to ${t.end_date}`
      })),
      forecasted_revenue: totalForecast,
      labor_target_pct: laborTarget?.target_labor_pct || 28,
      labor_budget: totalForecast * ((laborTarget?.target_labor_pct || 28) / 100),
    };
  }

  function buildPrompt(userMessage, ctx) {
    return `You are Max, an expert AI scheduling assistant for a restaurant called "The Pass". You help managers create optimal schedules that balance labor costs, employee satisfaction, and restaurant operations.

CONTEXT FOR THIS WEEK (${ctx.week}):
- Active Employees: ${ctx.employee_count}
- Forecasted Revenue: $${ctx.forecasted_revenue.toLocaleString()}
- Labor Target: ${ctx.labor_target_pct}% (budget: $${ctx.labor_budget.toFixed(0)})
- Existing Shifts This Week: ${ctx.existing_shifts}
- Last Week Shifts Reference: ${ctx.last_week_shifts}
- Time Off Conflicts: ${JSON.stringify(ctx.time_off_conflicts)}

EMPLOYEES AVAILABLE:
${ctx.employees.map(e => `- ${e.name} (${e.role}, max ${e.max_hours}h/wk, $${e.rate}/hr)`).join("\n")}

MANAGER REQUEST: "${userMessage}"

INSTRUCTIONS:
1. Respond conversationally and helpfully as Max
2. If generating a schedule, create realistic shift data for the week
3. Flag any overtime risks (>40h), coverage gaps, or budget issues
4. Explain your reasoning clearly
5. If generating shifts, populate generated_shifts array with realistic restaurant shifts (FOH/BOH, morning/evening)
6. Common positions: Server, Host, Bartender, Line Cook, Prep Cook, Dishwasher, Expo
7. Typical shift times: 7a-3p, 9a-5p, 11a-7p, 3p-11p, 5p-11p, 10p-2a
8. Set has_schedule: true if you generated shifts
9. Keep labor % at or below the target

Respond with message, recommendations (type: overtime|gap|overage|suggestion, severity: high|medium|low), and if generating: generated_shifts and summary.`;
  }

  async function handlePublish() {
    if (!generatedShifts?.length) return;
    setPublishLoading(true);
    try {
      for (const shift of generatedShifts) {
        await base44.entities.ScheduleShift.create({
          ...shift,
          week_start: weekStartStr,
          location_id: "default",
          status: "published",
          published_at: new Date().toISOString(),
        });
      }
      setMessages(prev => [...prev, {
        role: "assistant",
        content: `✅ Published ${generatedShifts.length} shifts for the week of ${format(weekStart, "MMM d")}. All employees will be notified.`,
        type: "success"
      }]);
      setGeneratedShifts(null);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "Failed to publish shifts. Please try again.",
        type: "error"
      }]);
    }
    setPublishLoading(false);
  }

  const severityColor = {
    high: "text-red-400 bg-red-500/10 border-red-500/20",
    medium: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    low: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  };

  const severityIcon = {
    high: <XCircle className="w-4 h-4" />,
    medium: <AlertTriangle className="w-4 h-4" />,
    low: <ChevronRight className="w-4 h-4" />,
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/20 flex items-center justify-center">
            <Bot className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-heading font-bold text-lg">Max — AI Scheduler</h1>
            <p className="text-xs text-muted-foreground">Week of {format(weekStart, "MMM d, yyyy")}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setWeekStart(w => subWeeks(w, 1))}>← Prev</Button>
          <Button variant="outline" size="sm" onClick={() => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 0 }))}>This Week</Button>
          <Button variant="outline" size="sm" onClick={() => setWeekStart(w => addDays(w, 7))}>Next →</Button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "assistant" && (
              <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
            )}
            <div className={`max-w-[85%] space-y-3 ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col`}>
              <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border text-foreground"
              }`}>
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>

              {/* Recommendations */}
              {msg.recommendations?.length > 0 && (
                <div className="space-y-2 w-full">
                  {msg.recommendations.map((rec, ri) => (
                    <div key={ri} className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${severityColor[rec.severity] || severityColor.low}`}>
                      {severityIcon[rec.severity]}
                      <div>
                        <p className="font-semibold">{rec.title}</p>
                        <p className="opacity-80 mt-0.5">{rec.detail}</p>
                        {rec.action && <p className="mt-1 font-medium">→ {rec.action}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Summary stats */}
              {msg.summary && (
                <div className="grid grid-cols-3 gap-2 w-full">
                  {[
                    { label: "Total Hours", value: `${msg.summary.total_hours}h`, icon: Clock },
                    { label: "Labor Cost", value: `$${(msg.summary.total_cost || 0).toLocaleString()}`, icon: DollarSign },
                    { label: "Labor %", value: `${msg.summary.labor_pct?.toFixed(1)}%`, icon: TrendingUp },
                    { label: "Shifts", value: msg.summary.shifts_count, icon: Calendar },
                    { label: "OT Risks", value: msg.summary.overtime_risks, icon: AlertTriangle },
                    { label: "Gaps", value: msg.summary.coverage_gaps, icon: Users },
                  ].map((stat, si) => (
                    <div key={si} className="bg-card border border-border rounded-xl p-2 text-center">
                      <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                      <p className="text-sm font-bold text-foreground">{stat.value}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Schedule preview + publish */}
              {msg.has_schedule && generatedShifts?.length > 0 && (
                <div className="w-full space-y-3">
                  <SchedulePreviewGrid shifts={generatedShifts} weekStart={weekStart} />
                  <div className="flex gap-2">
                    <Button
                      className="flex-1 gap-2"
                      onClick={handlePublish}
                      disabled={publishLoading}
                    >
                      {publishLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                      Publish Schedule
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setGeneratedShifts(null)}
                      className="gap-2"
                    >
                      <XCircle className="w-4 h-4" /> Discard
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-primary" />
            </div>
            <div className="bg-card border border-border rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                Max is thinking...
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick prompts */}
      {messages.length <= 1 && (
        <div className="px-4 pb-3 grid grid-cols-2 md:grid-cols-3 gap-2 shrink-0">
          {QUICK_PROMPTS.map((p, i) => (
            <button
              key={i}
              onClick={() => sendMessage(p.label)}
              className="flex items-center gap-2 text-left text-xs bg-card border border-border hover:border-primary/40 hover:bg-primary/5 rounded-xl px-3 py-2.5 transition-colors"
            >
              <p.icon className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="text-foreground">{p.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t border-border shrink-0">
        <div className="flex gap-2">
          <Textarea
            placeholder="Ask Max anything about your schedule..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
            }}
            rows={1}
            className="resize-none min-h-[42px] max-h-32"
          />
          <Button onClick={() => sendMessage()} disabled={!input.trim() || loading} size="icon" className="shrink-0 h-[42px] w-[42px]">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground mt-1.5 text-center">Max uses claude_sonnet_4_6 — uses more integration credits</p>
      </div>
    </div>
  );
}