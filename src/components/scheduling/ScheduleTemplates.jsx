/**
 * ScheduleTemplates — Save, edit, clone, apply weekly schedule templates.
 * Max AI recommends the best template based on forecasted sales.
 */
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfWeek, addDays } from "date-fns";
import { toast } from "sonner";
import {
  Repeat2, Plus, Copy, Edit2, Trash2, Play, Zap, Check, X,
  Loader2, ChevronDown, ChevronRight, Star, Tag, Calendar,
  DollarSign, Clock, Users, Sparkles
} from "lucide-react";
import { useRole } from "@/hooks/useRole";
import TemplateShiftEditor from "./TemplateShiftEditor";

const F = { fontFamily: "Inter, sans-serif" };
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SEASON_COLORS = {
  spring:     { color: "#4ADE80", bg: "rgba(74,222,128,0.1)",   border: "rgba(74,222,128,0.25)"  },
  summer:     { color: "#FACC15", bg: "rgba(250,204,21,0.1)",   border: "rgba(250,204,21,0.25)"  },
  fall:       { color: "#FB923C", bg: "rgba(251,146,60,0.1)",   border: "rgba(251,146,60,0.25)"  },
  winter:     { color: "#38BDF8", bg: "rgba(56,189,248,0.1)",   border: "rgba(56,189,248,0.25)"  },
  year_round: { color: "#A78BFA", bg: "rgba(167,139,250,0.1)",  border: "rgba(167,139,250,0.25)" },
  custom:     { color: "#94A3B8", bg: "rgba(100,116,139,0.1)",  border: "rgba(100,116,139,0.2)"  },
};

const PRESET_TAGS = ["high_volume", "wedding_season", "holiday", "slow_season", "brunch", "late_night", "events", "reduced_staff"];

function hrs(s, e) {
  if (!s || !e) return 0;
  const [sh, sm] = s.split(":").map(Number);
  const [eh, em] = e.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
}
function calcTotals(shifts = []) {
  const totalHrs = shifts.reduce((s, sh) => s + hrs(sh.start_time, sh.end_time) * (sh.min_staff || 1), 0);
  const cost = shifts.reduce((s, sh) => s + hrs(sh.start_time, sh.end_time) * (sh.min_staff || 1) * (parseFloat(sh.hourly_rate) || 0), 0);
  return { totalHrs, cost };
}

const EXAMPLE_TEMPLATES = [
  {
    name: "Summer Schedule",
    description: "High-volume summer schedule with extended hours and full staff coverage",
    season: "summer",
    tags: ["high_volume"],
    avg_covers: 300,
    target_revenue_range: { min: 15000, max: 25000 },
    shifts: [
      { day_of_week: 1, position_name: "Server", start_time: "10:00", end_time: "22:00", min_staff: 4, hourly_rate: 12 },
      { day_of_week: 1, position_name: "Line Cook", start_time: "09:00", end_time: "21:00", min_staff: 3, hourly_rate: 18 },
      { day_of_week: 1, position_name: "Bartender", start_time: "14:00", end_time: "23:00", min_staff: 2, hourly_rate: 14 },
      { day_of_week: 5, position_name: "Server", start_time: "10:00", end_time: "23:00", min_staff: 5, hourly_rate: 12 },
      { day_of_week: 5, position_name: "Line Cook", start_time: "09:00", end_time: "22:00", min_staff: 4, hourly_rate: 18 },
      { day_of_week: 6, position_name: "Server", start_time: "09:00", end_time: "23:00", min_staff: 6, hourly_rate: 12 },
      { day_of_week: 0, position_name: "Server", start_time: "10:00", end_time: "21:00", min_staff: 4, hourly_rate: 12 },
    ]
  },
  {
    name: "Winter Schedule",
    description: "Reduced staffing for slower winter months with focus on peak dinner hours",
    season: "winter",
    tags: ["slow_season"],
    avg_covers: 150,
    target_revenue_range: { min: 8000, max: 14000 },
    shifts: [
      { day_of_week: 2, position_name: "Server", start_time: "16:00", end_time: "22:00", min_staff: 2, hourly_rate: 12 },
      { day_of_week: 2, position_name: "Line Cook", start_time: "15:00", end_time: "22:00", min_staff: 2, hourly_rate: 18 },
      { day_of_week: 5, position_name: "Server", start_time: "16:00", end_time: "23:00", min_staff: 3, hourly_rate: 12 },
      { day_of_week: 6, position_name: "Server", start_time: "11:00", end_time: "22:00", min_staff: 3, hourly_rate: 12 },
      { day_of_week: 0, position_name: "Server", start_time: "11:00", end_time: "20:00", min_staff: 2, hourly_rate: 12 },
    ]
  },
  {
    name: "Wedding Season",
    description: "All hands on deck for peak wedding and event season",
    season: "summer",
    tags: ["wedding_season", "high_volume", "events"],
    avg_covers: 400,
    target_revenue_range: { min: 20000, max: 40000 },
    shifts: [
      { day_of_week: 5, position_name: "Server", start_time: "14:00", end_time: "24:00", min_staff: 8, hourly_rate: 13 },
      { day_of_week: 5, position_name: "Bartender", start_time: "16:00", end_time: "24:00", min_staff: 3, hourly_rate: 15 },
      { day_of_week: 6, position_name: "Server", start_time: "10:00", end_time: "24:00", min_staff: 10, hourly_rate: 13 },
      { day_of_week: 6, position_name: "Line Cook", start_time: "08:00", end_time: "23:00", min_staff: 5, hourly_rate: 19 },
    ]
  },
  {
    name: "Holiday Schedule",
    description: "Maximum coverage for Thanksgiving, Christmas, and New Year's weeks",
    season: "winter",
    tags: ["holiday", "high_volume"],
    avg_covers: 350,
    target_revenue_range: { min: 18000, max: 30000 },
    shifts: [
      { day_of_week: 4, position_name: "Server", start_time: "11:00", end_time: "22:00", min_staff: 6, hourly_rate: 12 },
      { day_of_week: 4, position_name: "Line Cook", start_time: "08:00", end_time: "21:00", min_staff: 4, hourly_rate: 18 },
      { day_of_week: 0, position_name: "Server", start_time: "10:00", end_time: "21:00", min_staff: 5, hourly_rate: 12 },
    ]
  },
  {
    name: "Off Season Schedule",
    description: "Lean staffing during the slowest months to manage labor costs",
    season: "fall",
    tags: ["slow_season", "reduced_staff"],
    avg_covers: 80,
    target_revenue_range: { min: 4000, max: 9000 },
    shifts: [
      { day_of_week: 3, position_name: "Server", start_time: "16:00", end_time: "21:00", min_staff: 1, hourly_rate: 12 },
      { day_of_week: 5, position_name: "Server", start_time: "16:00", end_time: "22:00", min_staff: 2, hourly_rate: 12 },
      { day_of_week: 6, position_name: "Server", start_time: "11:00", end_time: "21:00", min_staff: 2, hourly_rate: 12 },
    ]
  }
];

/* ─── Max AI Recommender ───────────────────────────────────────── */
function MaxRecommender({ templates, forecasts }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  async function analyze() {
    setLoading(true);
    setResult(null);
    const tplCtx = templates.map(t => ({
      id: t.id,
      name: t.name,
      season: t.season,
      tags: t.tags,
      avg_covers: t.avg_covers,
      revenue_range: t.target_revenue_range,
      weekly_hours: t.total_weekly_hours,
      estimated_cost: t.estimated_weekly_cost,
    }));
    const fcCtx = forecasts.slice(0, 14).map(f => ({ date: f.date, forecasted_sales: f.forecasted_sales, covers: f.covers }));

    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a restaurant scheduling AI. Based on upcoming sales forecasts, recommend the best schedule template.

Available templates: ${JSON.stringify(tplCtx)}

Upcoming forecasted sales data: ${fcCtx.length > 0 ? JSON.stringify(fcCtx) : "No forecast data available — use seasonality for current month (June)."}

Current month: June. Current season: Summer.

Analyze and recommend the best template. Consider:
- Match template revenue range to forecasted sales
- Match template avg_covers to forecasted covers
- Consider seasonality and tags
- Consider labor cost efficiency

Return JSON: {
  "recommended_template_name": "...",
  "confidence": "high|medium|low",
  "reason": "2-3 sentence explanation",
  "runner_up_name": "...",
  "runner_up_reason": "...",
  "weekly_forecast_summary": "1 sentence summary of what the coming week looks like"
}`,
      response_json_schema: {
        type: "object",
        properties: {
          recommended_template_name: { type: "string" },
          confidence: { type: "string" },
          reason: { type: "string" },
          runner_up_name: { type: "string" },
          runner_up_reason: { type: "string" },
          weekly_forecast_summary: { type: "string" },
        }
      }
    });
    setResult(res);
    setLoading(false);
  }

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(8,18,42,0.75)", border: "1px solid rgba(0,229,255,0.2)" }}>
      <button className="w-full flex items-center justify-between px-4 py-3"
        onClick={() => { setOpen(o => !o); if (!open && !result) analyze(); }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.25)" }}>
            <Sparkles style={{ width: 14, height: 14, color: "#00E5FF" }} />
          </div>
          <div className="text-left">
            <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", ...F }}>Max Template Recommender</p>
            <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>Best template for this week based on forecast</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {result && (
            <button onClick={e => { e.stopPropagation(); analyze(); }}
              className="p-1.5 rounded-lg transition-opacity hover:opacity-70"
              style={{ background: "rgba(0,229,255,0.08)", color: "#00E5FF" }}>
              <Repeat2 style={{ width: 12, height: 12 }} />
            </button>
          )}
          {open ? <ChevronDown style={{ width: 14, height: 14, color: "#00E5FF" }} />
                : <ChevronRight style={{ width: 14, height: 14, color: "#00E5FF" }} />}
        </div>
      </button>

      {open && (
        <div style={{ borderTop: "1px solid rgba(0,229,255,0.1)" }}>
          {loading && (
            <div className="flex items-center justify-center gap-2 py-6">
              <Loader2 style={{ width: 14, height: 14, color: "#00E5FF", animation: "spin 1s linear infinite" }} />
              <span style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", ...F }}>Max is analyzing forecasts…</span>
            </div>
          )}
          {!loading && result && (
            <div className="px-4 py-3 space-y-3">
              {/* Forecast summary */}
              {result.weekly_forecast_summary && (
                <div className="px-3 py-2 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <p style={{ fontSize: 11, color: "rgba(148,185,230,0.6)", ...F }}>📊 {result.weekly_forecast_summary}</p>
                </div>
              )}
              {/* Primary rec */}
              <div className="px-4 py-3 rounded-xl" style={{ background: "rgba(0,229,255,0.06)", border: "1px solid rgba(0,229,255,0.2)" }}>
                <div className="flex items-center gap-2 mb-2">
                  <Star style={{ width: 13, height: 13, color: "#00E5FF" }} />
                  <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#00E5FF", ...F }}>Recommended</p>
                  <span style={{
                    fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.08em",
                    background: result.confidence === "high" ? "rgba(74,222,128,0.15)" : "rgba(250,204,21,0.12)",
                    color: result.confidence === "high" ? "#4ADE80" : "#FACC15",
                    border: `1px solid ${result.confidence === "high" ? "rgba(74,222,128,0.3)" : "rgba(250,204,21,0.25)"}`,
                    ...F
                  }}>{result.confidence}</span>
                </div>
                <p style={{ fontSize: 15, fontWeight: 800, color: "#E2F0FF", ...F }}>{result.recommended_template_name}</p>
                <p style={{ fontSize: 11, color: "rgba(148,185,230,0.6)", marginTop: 4, lineHeight: 1.5, ...F }}>{result.reason}</p>
              </div>
              {/* Runner up */}
              {result.runner_up_name && (
                <div className="px-3 py-2.5 rounded-xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3, ...F }}>Also Consider</p>
                  <p style={{ fontSize: 13, fontWeight: 600, color: "#E2F0FF", ...F }}>{result.runner_up_name}</p>
                  <p style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", lineHeight: 1.5, ...F }}>{result.runner_up_reason}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Template Form Modal ──────────────────────────────────────── */
function TemplateModal({ template, venues, onClose, onSave, saving }) {
  const [form, setForm] = useState(template ? { ...template } : {
    name: "", description: "", season: "year_round", tags: [], location_id: "", location_name: "",
    shifts: [], avg_covers: "", notes: "",
    target_revenue_range: { min: "", max: "" },
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const { totalHrs, cost } = calcTotals(form.shifts);

  function toggleTag(t) {
    const tags = form.tags || [];
    set("tags", tags.includes(t) ? tags.filter(x => x !== t) : [...tags, t]);
  }

  function handleSave() {
    onSave({
      ...form,
      total_weekly_hours: totalHrs,
      estimated_weekly_cost: cost,
      location_name: venues.find(v => v.id === form.location_id)?.name || form.location_name || "",
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center"
      style={{ background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full md:max-w-2xl rounded-t-3xl md:rounded-2xl overflow-hidden flex flex-col max-h-[94vh]"
        style={{ background: "#060E22", border: "1px solid rgba(0,229,255,0.2)" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 shrink-0"
          style={{ borderBottom: "1px solid rgba(0,229,255,0.1)" }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(0,229,255,0.1)", border: "1px solid rgba(0,229,255,0.25)" }}>
              <Repeat2 style={{ width: 16, height: 16, color: "#00E5FF" }} />
            </div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>{template ? "Edit Template" : "New Template"}</p>
              <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>{totalHrs.toFixed(0)}h/wk{cost > 0 ? ` · ~$${cost.toFixed(0)}/wk` : ""}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)" }}>
            <X style={{ width: 14, height: 14 }} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {/* Name + Description */}
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Template Name *</label>
              <input value={form.name} onChange={e => set("name", e.target.value)} placeholder="e.g. Summer Schedule"
                className="mt-1.5 w-full px-3 py-2.5 rounded-xl outline-none text-sm"
                style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }} />
            </div>
            <div>
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Location</label>
              <select value={form.location_id} onChange={e => set("location_id", e.target.value)}
                className="mt-1.5 w-full px-3 py-2.5 rounded-xl outline-none text-sm"
                style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }}>
                <option value="">All Locations</option>
                {venues.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Description</label>
            <input value={form.description} onChange={e => set("description", e.target.value)} placeholder="Brief description of when to use this template"
              className="mt-1.5 w-full px-3 py-2.5 rounded-xl outline-none text-sm"
              style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }} />
          </div>

          {/* Season + Revenue */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <div className="col-span-2">
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Season</label>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {Object.entries(SEASON_COLORS).map(([k, s]) => (
                  <button key={k} onClick={() => set("season", k)}
                    className="py-1.5 rounded-lg text-xs font-semibold capitalize transition-all"
                    style={{
                      background: form.season === k ? s.bg : "rgba(255,255,255,0.02)",
                      border: `1px solid ${form.season === k ? s.border : "rgba(255,255,255,0.05)"}`,
                      color: form.season === k ? s.color : "rgba(148,185,230,0.35)",
                      ...F
                    }}>{k.replace("_", " ")}</button>
                ))}
              </div>
            </div>
            <div>
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Avg Covers/Wk</label>
              <input type="number" value={form.avg_covers} onChange={e => set("avg_covers", e.target.value)}
                placeholder="0"
                className="mt-1.5 w-full px-3 py-2 rounded-xl outline-none text-sm"
                style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }} />
            </div>
            <div>
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Target Revenue</label>
              <input value={`${form.target_revenue_range?.min || ""}–${form.target_revenue_range?.max || ""}`}
                onChange={e => {
                  const [mn, mx] = e.target.value.split("–");
                  set("target_revenue_range", { min: parseFloat(mn) || 0, max: parseFloat(mx) || 0 });
                }}
                placeholder="5000–12000"
                className="mt-1.5 w-full px-3 py-2 rounded-xl outline-none text-sm"
                style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }} />
            </div>
          </div>

          {/* Tags */}
          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Tags</label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESET_TAGS.map(t => {
                const active = (form.tags || []).includes(t);
                return (
                  <button key={t} onClick={() => toggleTag(t)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all"
                    style={{
                      background: active ? "rgba(0,229,255,0.12)" : "rgba(255,255,255,0.03)",
                      border: `1px solid ${active ? "rgba(0,229,255,0.3)" : "rgba(255,255,255,0.06)"}`,
                      color: active ? "#00E5FF" : "rgba(148,185,230,0.4)",
                      ...F
                    }}>
                    {active && <Check style={{ width: 9, height: 9 }} />}
                    {t.replace("_", " ")}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shift Editor */}
          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8, display: "block", ...F }}>Weekly Shifts</label>
            <TemplateShiftEditor shifts={form.shifts || []} onChange={shifts => set("shifts", shifts)} />
          </div>
        </div>

        <div className="px-5 py-4 flex gap-3 shrink-0" style={{ borderTop: "1px solid rgba(0,229,255,0.1)" }}>
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)", ...F }}>Cancel</button>
          <button onClick={handleSave} disabled={saving || !form.name.trim()}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40"
            style={{ background: "#00E5FF", color: "#050B1E", ...F }}>
            {saving ? <Loader2 style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 14, height: 14 }} />}
            Save Template
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Apply Confirmation ───────────────────────────────────────── */
function ApplyModal({ template, onClose, onApply, applying }) {
  const nextMonday = format(startOfWeek(addDays(new Date(), 7), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const [weekStart, setWeekStart] = useState(nextMonday);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-sm rounded-2xl overflow-hidden"
        style={{ background: "#070F24", border: "1px solid rgba(74,222,128,0.25)" }}>
        <div className="px-5 py-4" style={{ borderBottom: "1px solid rgba(74,222,128,0.1)" }}>
          <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>Apply Template</p>
          <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", marginTop: 2, ...F }}>"{template.name}" · {template.shifts?.length || 0} shifts</p>
        </div>
        <div className="px-5 py-4 space-y-3">
          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Week Starting (Monday)</label>
            <input type="date" value={weekStart} onChange={e => setWeekStart(e.target.value)}
              className="mt-1.5 w-full px-3 py-2.5 rounded-xl outline-none text-sm"
              style={{ background: "rgba(74,222,128,0.05)", border: "1px solid rgba(74,222,128,0.2)", color: "#E2F0FF", ...F, colorScheme: "dark" }} />
          </div>
          <div className="px-3 py-2 rounded-xl" style={{ background: "rgba(74,222,128,0.05)", border: "1px solid rgba(74,222,128,0.12)" }}>
            <p style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>
              This will create {template.shifts?.length || 0} draft shifts for the selected week. Existing shifts are not replaced.
            </p>
          </div>
        </div>
        <div className="px-5 py-4 flex gap-3" style={{ borderTop: "1px solid rgba(74,222,128,0.08)" }}>
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)", ...F }}>Cancel</button>
          <button onClick={() => onApply(weekStart)} disabled={applying}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40"
            style={{ background: "#4ADE80", color: "#050B1E", ...F }}>
            {applying ? <Loader2 style={{ width: 13, height: 13, animation: "spin 1s linear infinite" }} /> : <Play style={{ width: 13, height: 13 }} />}
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Template Card ─────────────────────────────────────────────── */
function TemplateCard({ tpl, onEdit, onClone, onApply, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const sc = SEASON_COLORS[tpl.season] || SEASON_COLORS.year_round;
  const { totalHrs, cost } = calcTotals(tpl.shifts);
  const byDay = useMemo(() => {
    const map = {};
    (tpl.shifts || []).forEach(s => {
      const d = s.day_of_week;
      if (!map[d]) map[d] = [];
      map[d].push(s);
    });
    return map;
  }, [tpl.shifts]);

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(8,18,42,0.75)", border: `1px solid ${sc.border}` }}>
      <div className="flex items-start gap-3 px-4 py-3 cursor-pointer" onClick={() => setExpanded(e => !e)}>
        {/* Season icon */}
        <div className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center mt-0.5"
          style={{ background: sc.bg, border: `1px solid ${sc.border}` }}>
          <Repeat2 style={{ width: 16, height: 16, color: sc.color }} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>{tpl.name}</p>
            <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.08em",
              background: sc.bg, border: `1px solid ${sc.border}`, color: sc.color, ...F }}>
              {(tpl.season || "").replace("_", " ")}
            </span>
          </div>
          {tpl.description && <p style={{ fontSize: 11, color: "rgba(148,185,230,0.45)", marginTop: 2, ...F }}>{tpl.description}</p>}

          {/* Stats row */}
          <div className="flex items-center gap-4 mt-1.5 flex-wrap">
            <span style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>
              <Clock style={{ width: 10, height: 10, display: "inline", marginRight: 2 }} />
              {totalHrs.toFixed(0)}h/wk
            </span>
            {cost > 0 && (
              <span style={{ fontSize: 11, color: "#4ADE80", ...F }}>
                <DollarSign style={{ width: 10, height: 10, display: "inline" }} />
                ~${cost.toFixed(0)}/wk
              </span>
            )}
            <span style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>
              <Calendar style={{ width: 10, height: 10, display: "inline", marginRight: 2 }} />
              {tpl.shifts?.length || 0} shifts
            </span>
            {tpl.times_applied > 0 && (
              <span style={{ fontSize: 11, color: "rgba(148,185,230,0.35)", ...F }}>Used {tpl.times_applied}×</span>
            )}
          </div>

          {/* Tags */}
          {(tpl.tags || []).length > 0 && (
            <div className="flex gap-1.5 flex-wrap mt-1.5">
              {tpl.tags.map(t => (
                <span key={t} style={{ fontSize: 9, padding: "1px 5px", borderRadius: 3, background: "rgba(0,229,255,0.06)", border: "1px solid rgba(0,229,255,0.12)", color: "rgba(0,229,255,0.6)", ...F }}>
                  {t.replace("_", " ")}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1.5 shrink-0" onClick={e => e.stopPropagation()}>
          <button onClick={() => onApply(tpl)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-opacity hover:opacity-80"
            style={{ background: "#4ADE80", color: "#050B1E", ...F }}>
            <Play style={{ width: 10, height: 10 }} /> Apply
          </button>
          <button onClick={() => onEdit(tpl)}
            className="w-7 h-7 flex items-center justify-center rounded-lg transition-opacity hover:opacity-70"
            style={{ background: "rgba(0,229,255,0.08)", border: "1px solid rgba(0,229,255,0.15)", color: "#00E5FF" }}>
            <Edit2 style={{ width: 11, height: 11 }} />
          </button>
          <button onClick={() => onClone(tpl)}
            className="w-7 h-7 flex items-center justify-center rounded-lg transition-opacity hover:opacity-70"
            style={{ background: "rgba(167,139,250,0.08)", border: "1px solid rgba(167,139,250,0.15)", color: "#A78BFA" }}>
            <Copy style={{ width: 11, height: 11 }} />
          </button>
          <button onClick={() => onDelete(tpl)}
            className="w-7 h-7 flex items-center justify-center rounded-lg transition-opacity hover:opacity-70"
            style={{ background: "rgba(255,77,122,0.06)", border: "1px solid rgba(255,77,122,0.15)", color: "#FF4D7A" }}>
            <Trash2 style={{ width: 11, height: 11 }} />
          </button>
          <ChevronDown style={{ width: 13, height: 13, color: "rgba(148,185,230,0.3)", transform: expanded ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
        </div>
      </div>

      {/* Expanded: weekly grid preview */}
      {expanded && (tpl.shifts || []).length > 0 && (
        <div className="px-4 pb-4" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
          <div className="mt-3 grid grid-cols-7 gap-1">
            {DAYS.map((d, di) => {
              const dayShifts = byDay[di] || [];
              return (
                <div key={di} className="rounded-xl p-1.5 min-h-14"
                  style={{ background: dayShifts.length > 0 ? "rgba(0,229,255,0.04)" : "rgba(255,255,255,0.01)", border: `1px solid ${dayShifts.length > 0 ? "rgba(0,229,255,0.1)" : "rgba(255,255,255,0.03)"}` }}>
                  <p style={{ fontSize: 9, fontWeight: 700, color: dayShifts.length > 0 ? sc.color : "rgba(148,185,230,0.2)", textAlign: "center", marginBottom: 3, ...F }}>{d}</p>
                  {dayShifts.map((sh, si) => (
                    <div key={si} className="mb-1 px-1 py-0.5 rounded text-center"
                      style={{ background: `${sc.color}15`, border: `1px solid ${sc.color}20` }}>
                      <p style={{ fontSize: 8, fontWeight: 600, color: sc.color, ...F, lineHeight: 1.2 }}>{sh.position_name?.slice(0, 6)}</p>
                      <p style={{ fontSize: 7, color: "rgba(148,185,230,0.4)", ...F }}>{sh.start_time?.slice(0, 5)}–{sh.end_time?.slice(0, 5)}</p>
                      {sh.min_staff > 1 && <p style={{ fontSize: 7, color: "rgba(148,185,230,0.35)", ...F }}>×{sh.min_staff}</p>}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Main ─────────────────────────────────────────────────────── */
export default function ScheduleTemplates() {
  const qc = useQueryClient();
  const { isManager, userName } = useRole();
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [applyTarget, setApplyTarget] = useState(null);
  const [applying, setApplying] = useState(false);
  const [seasonFilter, setSeasonFilter] = useState("all");

  const { data: templates = [] } = useQuery({
    queryKey: ["weekly-schedule-templates"],
    queryFn: () => base44.entities.WeeklyScheduleTemplate.list("-created_date"),
  });
  const { data: venues = [] } = useQuery({
    queryKey: ["venues"],
    queryFn: () => base44.entities.Venue.list(),
  });
  const { data: forecasts = [] } = useQuery({
    queryKey: ["forecasted-sales-ref"],
    queryFn: () => base44.entities.ForecastedSales.list("-date", 14),
  });

  const createTpl = useMutation({
    mutationFn: d => base44.entities.WeeklyScheduleTemplate.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["weekly-schedule-templates"] }); setShowModal(false); setEditTarget(null); toast.success("Template saved."); },
  });
  const updateTpl = useMutation({
    mutationFn: ({ id, data }) => base44.entities.WeeklyScheduleTemplate.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["weekly-schedule-templates"] }); setShowModal(false); setEditTarget(null); toast.success("Template updated."); },
  });
  const deleteTpl = useMutation({
    mutationFn: id => base44.entities.WeeklyScheduleTemplate.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["weekly-schedule-templates"] }); toast.success("Template deleted."); },
  });

  async function handleSave(form) {
    if (editTarget?.id) {
      await updateTpl.mutateAsync({ id: editTarget.id, data: { ...form, created_by_name: editTarget.created_by_name || userName } });
    } else {
      await createTpl.mutateAsync({ ...form, created_by_name: userName });
    }
  }

  function handleEdit(tpl) { setEditTarget(tpl); setShowModal(true); }
  function handleClone(tpl) {
    setEditTarget(null);
    setShowModal(true);
    setEditTarget({ ...tpl, id: null, name: `${tpl.name} (Copy)`, times_applied: 0, last_applied_date: null });
  }
  async function handleDelete(tpl) {
    if (!window.confirm(`Delete "${tpl.name}"?`)) return;
    await deleteTpl.mutateAsync(tpl.id);
  }

  async function handleApply(weekStart) {
    if (!applyTarget) return;
    setApplying(true);
    const shiftsToCreate = (applyTarget.shifts || []).map(s => {
      const base = new Date(weekStart + "T00:00:00");
      const dow = s.day_of_week;
      const dayOffset = (dow - 1 + 7) % 7; // Mon=0
      const shiftDate = format(addDays(base, dayOffset), "yyyy-MM-dd");
      return {
        date: shiftDate,
        week_start: weekStart,
        start_time: s.start_time,
        end_time: s.end_time,
        position_name: s.position_name,
        role: s.position_name,
        hourly_rate: s.hourly_rate || null,
        is_open_shift: true,
        status: "draft",
        template_id: applyTarget.id,
        notes: s.notes || `Applied from template: ${applyTarget.name}`,
        location_id: applyTarget.location_id || "",
        location_name: applyTarget.location_name || "",
      };
    });
    await Promise.all(shiftsToCreate.map(s => base44.entities.ScheduleShift.create(s)));
    // Bump times_applied
    await base44.entities.WeeklyScheduleTemplate.update(applyTarget.id, {
      ...applyTarget,
      times_applied: (applyTarget.times_applied || 0) + 1,
      last_applied_date: weekStart,
    }).catch(() => {});
    qc.invalidateQueries({ queryKey: ["weekly-schedule-templates"] });
    setApplying(false);
    setApplyTarget(null);
    toast.success(`Applied "${applyTarget.name}" — ${shiftsToCreate.length} draft shifts created.`);
  }

  async function seedExamples() {
    await Promise.all(EXAMPLE_TEMPLATES.map(t => createTpl.mutateAsync({ ...t, created_by_name: userName })));
  }

  const filtered = useMemo(() =>
    seasonFilter === "all" ? templates : templates.filter(t => t.season === seasonFilter),
    [templates, seasonFilter]
  );

  const isSaving = createTpl.isPending || updateTpl.isPending;

  return (
    <div className="space-y-4" style={{ ...F }}>
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "#E2F0FF", ...F }}>Schedule Templates</h2>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", marginTop: 2, ...F }}>Reusable weekly patterns — apply in one click</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {templates.length === 0 && (
            <button onClick={seedExamples} disabled={createTpl.isPending}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-80 disabled:opacity-40"
              style={{ background: "rgba(167,139,250,0.1)", border: "1px solid rgba(167,139,250,0.25)", color: "#A78BFA", ...F }}>
              <Sparkles style={{ width: 12, height: 12 }} /> Load Examples
            </button>
          )}
          {isManager && (
            <button onClick={() => { setEditTarget(null); setShowModal(true); }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-opacity hover:opacity-90"
              style={{ background: "#00E5FF", color: "#050B1E", ...F }}>
              <Plus style={{ width: 14, height: 14 }} /> New Template
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[
          { label: "Total",      value: templates.length,                                          color: "#00E5FF" },
          { label: "Summer",     value: templates.filter(t => t.season === "summer").length,       color: "#FACC15" },
          { label: "Winter",     value: templates.filter(t => t.season === "winter").length,       color: "#38BDF8" },
          { label: "Times Used", value: templates.reduce((s, t) => s + (t.times_applied || 0), 0), color: "#4ADE80" },
        ].map(s => (
          <div key={s.label} className="px-4 py-3 rounded-2xl"
            style={{ background: "rgba(8,18,42,0.75)", border: `1px solid ${s.color}18` }}>
            <p style={{ fontSize: 22, fontWeight: 800, color: s.color, lineHeight: 1, ...F }}>{s.value}</p>
            <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 3, ...F }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Max Recommender */}
      {templates.length > 0 && <MaxRecommender templates={templates} forecasts={forecasts} />}

      {/* Season filter */}
      <div className="flex items-center gap-2 flex-wrap">
        {["all", ...Object.keys(SEASON_COLORS)].map(f => {
          const sc = SEASON_COLORS[f] || { color: "#94A3B8", bg: "rgba(100,116,139,0.08)", border: "rgba(100,116,139,0.2)" };
          return (
            <button key={f} onClick={() => setSeasonFilter(f)}
              className="px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all"
              style={{
                background: seasonFilter === f ? sc.bg : "rgba(255,255,255,0.02)",
                border: `1px solid ${seasonFilter === f ? sc.border : "rgba(255,255,255,0.05)"}`,
                color: seasonFilter === f ? sc.color : "rgba(148,185,230,0.35)",
                ...F
              }}>{f === "all" ? "All" : f.replace("_", " ")}</button>
          );
        })}
      </div>

      {/* Template list */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 rounded-3xl"
            style={{ background: "rgba(14,23,45,0.4)", border: "1px solid rgba(0,229,255,0.06)" }}>
            <Repeat2 style={{ width: 32, height: 32, color: "rgba(0,229,255,0.15)", marginBottom: 10 }} />
            <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>No templates yet</p>
            <p style={{ fontSize: 12, color: "rgba(148,185,230,0.35)", marginTop: 4, ...F }}>Create a template or load the examples above.</p>
          </div>
        ) : filtered.map(tpl => (
          <TemplateCard
            key={tpl.id}
            tpl={tpl}
            onEdit={handleEdit}
            onClone={handleClone}
            onApply={setApplyTarget}
            onDelete={handleDelete}
          />
        ))}
      </div>

      {showModal && (
        <TemplateModal
          template={editTarget}
          venues={venues}
          onClose={() => { setShowModal(false); setEditTarget(null); }}
          onSave={handleSave}
          saving={isSaving}
        />
      )}

      {applyTarget && (
        <ApplyModal
          template={applyTarget}
          onClose={() => setApplyTarget(null)}
          onApply={handleApply}
          applying={applying}
        />
      )}
    </div>
  );
}