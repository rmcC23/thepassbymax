/**
 * TimeOffImpactPanel — Max AI analyzes scheduling impact for a time off request.
 * Shows: Staffing Risk, Coverage Impact, Replacement Recommendations.
 */
import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { format, eachDayOfInterval, parseISO } from "date-fns";
import { Zap, Loader2, RefreshCw, ChevronDown, ChevronRight, AlertTriangle, Users, Shield } from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

const RISK_CONFIG = {
  low:      { color: "#4ADE80", bg: "rgba(74,222,128,0.1)",   border: "rgba(74,222,128,0.25)",  label: "Low Risk"      },
  medium:   { color: "#FACC15", bg: "rgba(250,204,21,0.1)",   border: "rgba(250,204,21,0.25)",  label: "Medium Risk"   },
  high:     { color: "#FB923C", bg: "rgba(251,146,60,0.1)",   border: "rgba(251,146,60,0.25)",  label: "High Risk"     },
  critical: { color: "#FF4D7A", bg: "rgba(255,77,122,0.12)",  border: "rgba(255,77,122,0.35)",  label: "Critical Risk" },
};

export default function TimeOffImpactPanel({ request, allShifts, employees }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  async function analyze() {
    setLoading(true);
    setAnalysis(null);

    // Build context: shifts during requested days
    const days = eachDayOfInterval({
      start: parseISO(request.start_date),
      end: parseISO(request.end_date),
    }).map(d => format(d, "yyyy-MM-dd"));

    const affectedShifts = allShifts.filter(s =>
      days.includes(s.date) && s.employee_name === request.employee_name
    );

    const teamOnThoseDays = allShifts.filter(s =>
      days.includes(s.date) && s.employee_name !== request.employee_name
    );

    const empCtx = employees.map(e => ({
      name: e.display_name || `${e.first_name} ${e.last_name}`,
      positions: e.position_ids || [],
      maxHrs: e.max_hours_per_week || 40,
    }));

    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a restaurant scheduling AI analyzing a time off request.

Employee: ${request.employee_name}
Request Type: ${request.request_type}
Date Range: ${request.start_date} to ${request.end_date} (${request.days_count || days.length} days)
Reason: ${request.reason || "None given"}

Their scheduled shifts during this period:
${affectedShifts.length === 0 ? "None scheduled" : affectedShifts.map(s => `- ${s.date} ${s.start_time}–${s.end_time} (${s.position_name || s.role || "unknown role"})`).join("\n")}

Other team members scheduled on those days:
${teamOnThoseDays.length === 0 ? "None" : [...new Set(teamOnThoseDays.map(s => `${s.employee_name} (${s.date})`))].slice(0, 15).join(", ")}

Active employees who could cover: ${JSON.stringify(empCtx.slice(0, 20))}

Analyze and return:
1. staffing_risk: "low"|"medium"|"high"|"critical"
2. coverage_impact: 1-2 sentence summary of coverage gaps
3. affected_shifts: number of shifts impacted
4. recommendations: array of 3 replacement employee suggestions with name, reason, confidence (high/medium/low)
5. manager_note: brief advice for the manager

Return JSON: {
  "staffing_risk": "low|medium|high|critical",
  "coverage_impact": "...",
  "affected_shifts": 0,
  "recommendations": [{"name":"...","reason":"...","confidence":"high|medium|low"}],
  "manager_note": "..."
}`,
      response_json_schema: {
        type: "object",
        properties: {
          staffing_risk: { type: "string" },
          coverage_impact: { type: "string" },
          affected_shifts: { type: "number" },
          recommendations: { type: "array", items: { type: "object" } },
          manager_note: { type: "string" },
        }
      }
    });

    setAnalysis(res);
    setLoading(false);
  }

  const risk = analysis ? (RISK_CONFIG[analysis.staffing_risk] || RISK_CONFIG.low) : null;

  return (
    <div className="mt-3 rounded-xl overflow-hidden" style={{ border: "1px solid rgba(0,229,255,0.15)" }}>
      <button
        className="w-full flex items-center justify-between px-3 py-2.5 text-left"
        style={{ background: "rgba(0,229,255,0.05)" }}
        onClick={() => { setOpen(o => !o); if (!open && !analysis) analyze(); }}>
        <div className="flex items-center gap-2">
          <Zap style={{ width: 12, height: 12, color: "#00E5FF" }} />
          <span style={{ fontSize: 11, fontWeight: 600, color: "#00E5FF", ...F }}>Max AI Impact Analysis</span>
          {analysis && risk && (
            <span style={{
              fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.08em",
              background: risk.bg, border: `1px solid ${risk.border}`, color: risk.color, ...F
            }}>{risk.label}</span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {analysis && (
            <button onClick={e => { e.stopPropagation(); analyze(); }}
              className="p-1 rounded transition-opacity hover:opacity-70" style={{ color: "rgba(0,229,255,0.4)" }}>
              <RefreshCw style={{ width: 10, height: 10 }} />
            </button>
          )}
          {open ? <ChevronDown style={{ width: 13, height: 13, color: "#00E5FF" }} />
                : <ChevronRight style={{ width: 13, height: 13, color: "#00E5FF" }} />}
        </div>
      </button>

      {open && (
        <div style={{ borderTop: "1px solid rgba(0,229,255,0.1)" }}>
          {loading && (
            <div className="flex items-center justify-center gap-2 py-5">
              <Loader2 style={{ width: 14, height: 14, color: "#00E5FF", animation: "spin 1s linear infinite" }} />
              <span style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", ...F }}>Max is analyzing scheduling impact…</span>
            </div>
          )}

          {!loading && analysis && (
            <div className="px-3 py-3 space-y-3">
              {/* Risk + Stats row */}
              <div className="grid grid-cols-3 gap-2">
                <div className="px-3 py-2 rounded-xl text-center"
                  style={{ background: risk.bg, border: `1px solid ${risk.border}` }}>
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <AlertTriangle style={{ width: 11, height: 11, color: risk.color }} />
                    <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: risk.color, ...F }}>Risk</span>
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: risk.color, ...F }}>{risk.label.split(" ")[0]}</p>
                </div>
                <div className="px-3 py-2 rounded-xl text-center"
                  style={{ background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.2)" }}>
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <Shield style={{ width: 11, height: 11, color: "#38BDF8" }} />
                    <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#38BDF8", ...F }}>Shifts</span>
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: "#38BDF8", ...F }}>{analysis.affected_shifts ?? "—"}</p>
                </div>
                <div className="px-3 py-2 rounded-xl text-center"
                  style={{ background: "rgba(167,139,250,0.08)", border: "1px solid rgba(167,139,250,0.2)" }}>
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <Users style={{ width: 11, height: 11, color: "#A78BFA" }} />
                    <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#A78BFA", ...F }}>Recs</span>
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: "#A78BFA", ...F }}>{analysis.recommendations?.length ?? 0}</p>
                </div>
              </div>

              {/* Coverage impact */}
              <div className="px-3 py-2 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <p style={{ fontSize: 10, fontWeight: 600, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4, ...F }}>Coverage Impact</p>
                <p style={{ fontSize: 12, color: "#D8EAFF", lineHeight: 1.5, ...F }}>{analysis.coverage_impact}</p>
              </div>

              {/* Recommendations */}
              {analysis.recommendations?.length > 0 && (
                <div>
                  <p style={{ fontSize: 10, fontWeight: 600, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6, ...F }}>Replacement Recommendations</p>
                  <div className="space-y-1.5">
                    {analysis.recommendations.map((r, i) => (
                      <div key={i} className="flex items-center gap-3 px-3 py-2 rounded-xl"
                        style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
                        <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[9px] font-bold"
                          style={{ background: "linear-gradient(135deg,#0055cc,#00cfff)", color: "#fff" }}>
                          {r.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p style={{ fontSize: 12, fontWeight: 600, color: "#E2F0FF", ...F }}>{r.name}</p>
                          <p style={{ fontSize: 10, color: "rgba(148,185,230,0.45)", ...F }}>{r.reason}</p>
                        </div>
                        <span style={{
                          fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.08em",
                          background: r.confidence === "high" ? "rgba(74,222,128,0.15)" : r.confidence === "medium" ? "rgba(250,204,21,0.12)" : "rgba(100,116,139,0.1)",
                          color: r.confidence === "high" ? "#4ADE80" : r.confidence === "medium" ? "#FACC15" : "#94A3B8",
                          ...F
                        }}>{r.confidence}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Manager note */}
              {analysis.manager_note && (
                <div className="flex items-start gap-2 px-3 py-2 rounded-xl"
                  style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.12)" }}>
                  <Zap style={{ width: 11, height: 11, color: "#00E5FF", marginTop: 2, flexShrink: 0 }} />
                  <p style={{ fontSize: 11, color: "#D8EAFF", lineHeight: 1.5, ...F }}>{analysis.manager_note}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}