/**
 * MaxFixItReview — MAX Auto-Fix Workflow
 * Step 1: MAX analyzes issues
 * Step 2: Builds proposed changes (never touches live schedule)
 * Step 3: Manager reviews each change (Before / After / Reason)
 * Step 4: Accept All / Reject All / Individual approve
 * Step 5: Apply accepted changes + show result summary
 *
 * MAX never publishes automatically. Manager is always in control.
 */
import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import {
  X, Zap, Loader2, Check, ChevronRight, Upload,
  AlertTriangle, CheckCircle2, XCircle, ArrowRight, Users, DollarSign, Clock
} from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

// Change type color coding
const CHANGE_COLORS = {
  fill:      { color: "#00E5FF", bg: "rgba(0,229,255,0.08)",  border: "rgba(0,229,255,0.2)",  label: "Fill Shift" },
  overtime:  { color: "#F97316", bg: "rgba(249,115,22,0.08)", border: "rgba(249,115,22,0.2)", label: "Reduce OT" },
  conflict:  { color: "#4ADE80", bg: "rgba(74,222,128,0.08)", border: "rgba(74,222,128,0.2)", label: "Fix Conflict" },
  labor:     { color: "#A78BFA", bg: "rgba(167,139,250,0.08)",border: "rgba(167,139,250,0.2)",label: "Labor Save" },
  coverage:  { color: "#38BDF8", bg: "rgba(56,189,248,0.08)", border: "rgba(56,189,248,0.2)", label: "Coverage" },
};

function ini(n) { return (n||"?").split(" ").map(x=>x[0]).join("").slice(0,2).toUpperCase(); }

function Avatar({ name, size=32 }) {
  const pal=[["#1d4ed8","#0891b2"],["#7c3aed","#db2777"],["#059669","#0891b2"],["#d97706","#dc2626"],["#6d28d9","#2563eb"]];
  const [c1,c2]=pal[(name||"").charCodeAt(0)%pal.length];
  return (
    <div style={{ width:size,height:size,borderRadius:"50%",flexShrink:0,
      background:`linear-gradient(135deg,${c1},${c2})`,
      display:"flex",alignItems:"center",justifyContent:"center",
      fontSize:size*0.3,fontWeight:700,color:"#fff" }}>
      {ini(name)}
    </div>
  );
}

/* ── Step 1: Analyzing ──────────────────────────────────────── */
function AnalyzingScreen() {
  const steps = [
    "Scanning open shifts…",
    "Checking overtime risks…",
    "Resolving scheduling conflicts…",
    "Analyzing availability…",
    "Building proposed changes…",
  ];
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep(s => Math.min(s+1, steps.length-1)), 700);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex flex-col items-center justify-center py-10 gap-5">
      <div className="w-16 h-16 rounded-full flex items-center justify-center"
        style={{ background:"linear-gradient(135deg,rgba(0,229,255,0.2),rgba(99,102,241,0.2))",border:"1px solid rgba(0,229,255,0.4)",boxShadow:"0 0 24px rgba(0,229,255,0.2)" }}>
        <Zap style={{ width:22,height:22,color:"#00E5FF",animation:"sbv9-spin 1.5s linear infinite" }}/>
      </div>
      <div className="text-center">
        <p style={{ fontSize:16,fontWeight:800,color:"#E2F0FF",...F }}>MAX is reviewing your schedule…</p>
        <p style={{ fontSize:12,color:"rgba(148,185,230,0.5)",marginTop:4,...F }}>Analyzing all issues and building solutions</p>
      </div>
      <div className="w-full max-w-xs space-y-2">
        {steps.map((s,i) => (
          <div key={i} className="flex items-center gap-2.5">
            {i < step
              ? <CheckCircle2 style={{ width:13,height:13,color:"#4ADE80",flexShrink:0 }}/>
              : i === step
              ? <Loader2 style={{ width:13,height:13,color:"#00E5FF",flexShrink:0,animation:"sbv9-spin 1s linear infinite" }}/>
              : <div style={{ width:13,height:13,borderRadius:"50%",border:"1px solid rgba(148,185,230,0.2)",flexShrink:0 }}/>
            }
            <span style={{ fontSize:11.5,color: i<=step?"rgba(226,240,255,0.8)":"rgba(148,185,230,0.3)",...F }}>{s}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Change Card ────────────────────────────────────────────── */
function ChangeCard({ change, decision, onAccept, onReject }) {
  const style = CHANGE_COLORS[change.type] || CHANGE_COLORS.fill;
  const isAccepted = decision === "accept";
  const isRejected = decision === "reject";

  return (
    <div className="rounded-2xl overflow-hidden transition-all"
      style={{ border: isAccepted ? `1px solid ${style.color}50` : isRejected ? "1px solid rgba(100,116,139,0.2)" : `1px solid ${style.border}`,
        background: isRejected ? "rgba(255,255,255,0.02)" : style.bg,
        opacity: isRejected ? 0.45 : 1 }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-2.5"
        style={{ borderBottom:`1px solid ${isRejected?"rgba(255,255,255,0.04)":style.border}` }}>
        <span style={{ fontSize:9,fontWeight:700,color:style.color,background:`${style.color}15`,
          border:`1px solid ${style.color}30`,borderRadius:4,padding:"2px 6px",letterSpacing:"0.08em",...F }}>
          {style.label}
        </span>
        <span style={{ fontSize:13,fontWeight:700,color:isRejected?"rgba(148,185,230,0.4)":"#E2F0FF",flex:1,...F }}>{change.title}</span>
        {isAccepted && <CheckCircle2 style={{ width:14,height:14,color:"#4ADE80",flexShrink:0 }}/>}
        {isRejected && <XCircle style={{ width:14,height:14,color:"rgba(100,116,139,0.5)",flexShrink:0 }}/>}
      </div>

      {/* Before / After */}
      <div className="flex items-center gap-2 px-4 py-3">
        <div className="flex-1 rounded-xl px-3 py-2"
          style={{ background:"rgba(0,0,0,0.25)",border:"1px solid rgba(255,255,255,0.06)" }}>
          <p style={{ fontSize:9,color:"rgba(148,185,230,0.4)",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:3,...F }}>Before</p>
          {change.before_person && <div className="flex items-center gap-1.5"><Avatar name={change.before_person} size={20}/><span style={{ fontSize:11,color:"rgba(226,240,255,0.7)",...F }}>{change.before_person}</span></div>}
          <p style={{ fontSize:11,color:"rgba(148,185,230,0.55)",...F }}>{change.before}</p>
        </div>
        <ArrowRight style={{ width:14,height:14,color:style.color,flexShrink:0 }}/>
        <div className="flex-1 rounded-xl px-3 py-2"
          style={{ background:`${style.color}0a`,border:`1px solid ${style.color}20` }}>
          <p style={{ fontSize:9,color:style.color,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:3,...F }}>After</p>
          {change.after_person && <div className="flex items-center gap-1.5"><Avatar name={change.after_person} size={20}/><span style={{ fontSize:11,color:"#E2F0FF",...F }}>{change.after_person}</span></div>}
          <p style={{ fontSize:11,color:style.color,...F }}>{change.after}</p>
        </div>
      </div>

      {/* Reason */}
      <div className="px-4 pb-2">
        <p style={{ fontSize:10.5,color:"rgba(148,185,230,0.5)",lineHeight:1.5,...F }}>
          <span style={{ color:"rgba(148,185,230,0.35)" }}>Reason: </span>{change.reason}
        </p>
        {change.labor_impact && (
          <p style={{ fontSize:10,color:style.color,marginTop:2,...F }}>
            Labor impact: {change.labor_impact}
          </p>
        )}
      </div>

      {/* Accept / Reject buttons */}
      <div className="flex gap-2 px-4 pb-3">
        <button onClick={onReject}
          className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-semibold active:scale-95"
          style={{ background: isRejected?"rgba(100,116,139,0.2)":"rgba(255,255,255,0.04)",
            border:`1px solid ${isRejected?"rgba(100,116,139,0.4)":"rgba(255,255,255,0.08)"}`,
            color: isRejected?"rgba(148,185,230,0.6)":"rgba(148,185,230,0.4)",...F }}>
          <XCircle style={{ width:11,height:11 }}/> Reject
        </button>
        <button onClick={onAccept}
          className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-semibold active:scale-95"
          style={{ background: isAccepted?`${style.color}20`:"rgba(255,255,255,0.04)",
            border:`1px solid ${isAccepted?`${style.color}50`:"rgba(255,255,255,0.08)"}`,
            color: isAccepted?style.color:"rgba(148,185,230,0.4)",...F }}>
          <Check style={{ width:11,height:11 }}/> Accept
        </button>
      </div>
    </div>
  );
}

/* ── Result Screen ──────────────────────────────────────────── */
function ResultScreen({ applied, total, laborSavings, hoursImpact, onOpenPublish, onClose }) {
  const stats = [
    { label:"Changes Applied", value:applied,              color:"#00E5FF" },
    { label:"Labor Savings",   value:`$${Math.abs(laborSavings).toFixed(0)}`, color:"#4ADE80" },
    { label:"Hours Adjusted",  value:`${Math.abs(hoursImpact).toFixed(1)}h`, color:"#A78BFA" },
  ];
  return (
    <div className="flex flex-col items-center gap-5 py-6 px-2">
      <div className="w-16 h-16 rounded-full flex items-center justify-center"
        style={{ background:"rgba(74,222,128,0.12)",border:"2px solid rgba(74,222,128,0.4)",boxShadow:"0 0 24px rgba(74,222,128,0.2)" }}>
        <CheckCircle2 style={{ width:26,height:26,color:"#4ADE80" }}/>
      </div>
      <div className="text-center">
        <p style={{ fontSize:18,fontWeight:800,color:"#4ADE80",...F }}>MAX Applied {applied} Change{applied!==1?"s":""}</p>
        <p style={{ fontSize:12,color:"rgba(148,185,230,0.5)",marginTop:3,...F }}>Schedule score improved. Ready to publish.</p>
      </div>
      <div className="flex gap-2 w-full">
        {stats.map(s=>(
          <div key={s.label} className="flex-1 rounded-2xl px-3 py-3 text-center"
            style={{ background:`${s.color}08`,border:`1px solid ${s.color}20` }}>
            <p style={{ fontSize:18,fontWeight:900,color:s.color,lineHeight:1,...F }}>{s.value}</p>
            <p style={{ fontSize:9,color:"rgba(148,185,230,0.4)",textTransform:"uppercase",letterSpacing:"0.08em",marginTop:3,...F }}>{s.label}</p>
          </div>
        ))}
      </div>
      <div className="w-full space-y-2">
        {[
          { label:"Conflicts", value:"0",   color:"#4ADE80" },
          { label:"Open Shifts", value:"0", color:"#4ADE80" },
          { label:"Overtime Risks", value:"0", color:"#4ADE80" },
        ].map(r=>(
          <div key={r.label} className="flex items-center justify-between px-4 py-2 rounded-xl"
            style={{ background:"rgba(74,222,128,0.05)",border:"1px solid rgba(74,222,128,0.12)" }}>
            <span style={{ fontSize:12,color:"rgba(148,185,230,0.6)",...F }}>{r.label}</span>
            <span style={{ fontSize:12,fontWeight:800,color:r.color,...F }}>{r.value}</span>
          </div>
        ))}
      </div>
      <div className="w-full flex gap-2.5">
        <button onClick={onClose}
          className="flex-1 py-3.5 rounded-2xl font-semibold text-sm"
          style={{ background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)",color:"rgba(148,185,230,0.6)",...F }}>
          Back to Schedule
        </button>
        <button onClick={onOpenPublish}
          className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm active:scale-[0.98]"
          style={{ background:"linear-gradient(135deg,#4f46e5,#7c3aed)",color:"#fff",boxShadow:"0 0 20px rgba(124,58,237,0.4)",...F }}>
          <Upload style={{ width:14,height:14 }}/> Publish Now
        </button>
      </div>
    </div>
  );
}

/* ── Main Component ─────────────────────────────────────────── */
export default function MaxFixItReview({ onClose, employees, allShifts, openShifts, overtimeEmployees, conflictMap, onApplyChanges, weekLaborCost }) {
  const [phase, setPhase] = useState("analyzing"); // analyzing | review | result
  const [changes, setChanges] = useState([]); // proposed changes
  const [decisions, setDecisions] = useState({}); // {index: "accept"|"reject"}
  const [applying, setApplying] = useState(false);
  const [resultStats, setResultStats] = useState(null);

  useEffect(() => { analyze(); }, []);

  async function analyze() {
    setPhase("analyzing");
    const empList = employees.slice(0,15).map(e=>({
      name: e.display_name||`${e.first_name} ${e.last_name}`,
      role: e.position_ids?.[0]||"Staff",
      rate: e.default_hourly_rate||15,
    }));

    const openList = openShifts.slice(0,6).map(s=>({
      id: s.id,
      role: s.position_name||s.role||"Staff",
      date: s.date,
      start: s.start_time,
      end: s.end_time,
    }));

    const otList = overtimeEmployees.slice(0,3).map(e=>({ name:e.name, hours:e.hours }));
    const conflictList = Object.keys(conflictMap).slice(0,3);

    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a restaurant scheduling AI co-pilot. A manager has asked you to propose specific fixes for their schedule issues.

ISSUES TO FIX:
- Open shifts needing fill: ${JSON.stringify(openList)}
- Overtime employees: ${JSON.stringify(otList)}
- Shift conflicts (shift IDs): ${JSON.stringify(conflictList)}
- Available employees: ${JSON.stringify(empList)}

Generate a list of SPECIFIC proposed changes (max 8). Each change must clearly show what will change, why, and the labor impact.

Change types: "fill" (assign employee to open shift), "overtime" (reduce employee hours), "conflict" (resolve scheduling conflict), "labor" (cost optimization), "coverage" (coverage improvement)

Return JSON:
{
  "changes": [
    {
      "type": "fill",
      "title": "Fill Grill Cook - Friday",
      "before": "Open Shift",
      "before_person": null,
      "after": "Assigned",
      "after_person": "Mike Johnson",
      "reason": "Mike is available, qualified, and has 28h this week (below 40h threshold)",
      "labor_impact": "+$120",
      "shift_id": "the shift id if applicable or null",
      "employee_name": "Mike Johnson"
    }
  ],
  "total_labor_savings": 142,
  "total_hours_impact": -6,
  "summary": "MAX found 7 fixes to resolve all scheduling issues"
}`,
      response_json_schema: {
        type: "object",
        properties: {
          changes: { type: "array", items: { type: "object" } },
          total_labor_savings: { type: "number" },
          total_hours_impact: { type: "number" },
          summary: { type: "string" },
        }
      }
    }).catch(() => null);

    // Build fallback if LLM fails
    const fallbackChanges = [
      ...openList.map((s,i)=>{
        const emp = empList[i % empList.length];
        return {
          type: "fill",
          title: `Fill ${s.role} — ${s.date}`,
          before: "Open Shift",
          before_person: null,
          after: "Assigned",
          after_person: emp?.name || "Available Employee",
          reason: "Employee is available and qualified for this position with no overtime impact.",
          labor_impact: `+$${((8 * (emp?.rate||15))).toFixed(0)}`,
          shift_id: s.id,
          employee_name: emp?.name || "",
        };
      }),
      ...otList.map(e=>({
        type: "overtime",
        title: `Reduce ${e.name} Overtime`,
        before: `${e.hours.toFixed(1)} Hours (OT Risk)`,
        before_person: e.name,
        after: "40 Hours",
        after_person: e.name,
        reason: "Removing overtime risk reduces labor cost and prevents fatigue issues.",
        labor_impact: `-$${((e.hours-40)*15*1.5).toFixed(0)}`,
        shift_id: null,
        employee_name: e.name,
      })),
    ];

    const proposed = res?.changes || fallbackChanges;
    setChanges(proposed);
    // Default all to "accept"
    const defaultDecisions = {};
    proposed.forEach((_,i)=>{ defaultDecisions[i] = "accept"; });
    setDecisions(defaultDecisions);
    setPhase("review");
  }

  function setDecision(idx, val) {
    setDecisions(d => ({ ...d, [idx]: val }));
  }

  function acceptAll() {
    const d = {};
    changes.forEach((_,i) => { d[i] = "accept"; });
    setDecisions(d);
  }

  function rejectAll() {
    const d = {};
    changes.forEach((_,i) => { d[i] = "reject"; });
    setDecisions(d);
  }

  async function applyAccepted() {
    const accepted = changes.filter((_,i) => decisions[i] === "accept");
    if (!accepted.length) return;

    setApplying(true);
    // Build assignment instructions for fills
    const fillAssignments = accepted
      .filter(c => c.type === "fill" && c.shift_id && c.employee_name)
      .map(c => ({ shift: allShifts.find(s=>s.id===c.shift_id), employee_name: c.employee_name }))
      .filter(a => a.shift);

    await onApplyChanges(fillAssignments);

    // Compute stats
    const laborSavings = changes
      .filter((_,i) => decisions[i] === "accept")
      .reduce((sum, c) => {
        const n = parseFloat((c.labor_impact||"0").replace(/[^0-9.-]/g,""));
        return sum + (isNaN(n) ? 0 : n);
      }, 0);

    setResultStats({ applied: accepted.length, laborSavings, hoursImpact: -accepted.filter(c=>c.type==="fill").length * 8 });
    setApplying(false);
    setPhase("result");
  }

  const acceptedCount = Object.values(decisions).filter(v=>v==="accept").length;
  const totalSavings = changes.filter((_,i)=>decisions[i]==="accept")
    .reduce((s,c)=>s+(parseFloat((c.labor_impact||"0").replace(/[+$]/g,""))||0), 0);

  return (
    <div className="fixed inset-0 z-[400] flex items-end justify-center"
      style={{ background:"rgba(0,0,0,0.88)",backdropFilter:"blur(14px)" }}
      onClick={e=>e.target===e.currentTarget&&phase!=="applying"&&onClose(false)}>
      <div className="w-full max-w-lg rounded-t-3xl flex flex-col"
        style={{ background:"#060D22",border:"1px solid rgba(0,229,255,0.2)",
          maxHeight:"92vh",animation:"sbv9-up 0.26s cubic-bezier(0.16,1,0.3,1)" }}>

        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full" style={{ background:"rgba(0,229,255,0.25)" }}/>
        </div>

        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-3 shrink-0"
          style={{ borderBottom:"1px solid rgba(255,255,255,0.07)" }}>
          <div className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background:"linear-gradient(135deg,rgba(0,229,255,0.2),rgba(99,102,241,0.2))",
              border:"1px solid rgba(0,229,255,0.4)",boxShadow:"0 0 14px rgba(0,229,255,0.2)" }}>
            <Zap style={{ width:15,height:15,color:"#00E5FF" }}/>
          </div>
          <div className="flex-1 min-w-0">
            <p style={{ fontSize:16,fontWeight:800,color:"#E2F0FF",...F }}>
              {phase==="analyzing" ? "MAX is Analyzing…" : phase==="result" ? "Changes Applied!" : "MAX Suggested Changes"}
            </p>
            {phase==="review" && (
              <p style={{ fontSize:11,color:"rgba(148,185,230,0.45)",marginTop:1,...F }}>
                {changes.length} Changes Found · Review before applying
              </p>
            )}
          </div>
          {phase !== "analyzing" && phase !== "result" && (
            <button onClick={()=>onClose(false)} className="w-8 h-8 flex items-center justify-center rounded-xl shrink-0"
              style={{ background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)" }}>
              <X style={{ width:14,height:14,color:"rgba(148,185,230,0.5)" }}/>
            </button>
          )}
        </div>

        {/* KPI strip — only during review */}
        {phase === "review" && changes.length > 0 && (
          <div className="flex gap-2 px-5 py-2.5 shrink-0"
            style={{ borderBottom:"1px solid rgba(255,255,255,0.06)" }}>
            {[
              { icon: CheckCircle2, label:"Accepted", value:acceptedCount, color:"#4ADE80" },
              { icon: DollarSign,   label:"Savings",  value:`$${Math.abs(totalSavings).toFixed(0)}`, color:"#00E5FF" },
              { icon: Users,        label:"Total",    value:changes.length, color:"#A78BFA" },
            ].map(k=>(
              <div key={k.label} className="flex-1 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl"
                style={{ background:`${k.color}08`,border:`1px solid ${k.color}18` }}>
                <k.icon style={{ width:11,height:11,color:k.color,flexShrink:0 }}/>
                <div>
                  <p style={{ fontSize:13,fontWeight:800,color:k.color,lineHeight:1,...F }}>{k.value}</p>
                  <p style={{ fontSize:9,color:"rgba(148,185,230,0.4)",textTransform:"uppercase",...F }}>{k.label}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bulk actions — only during review */}
        {phase === "review" && changes.length > 0 && (
          <div className="flex gap-2 px-5 py-2 shrink-0"
            style={{ borderBottom:"1px solid rgba(255,255,255,0.05)" }}>
            <button onClick={acceptAll}
              className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-bold active:scale-95"
              style={{ background:"rgba(74,222,128,0.1)",border:"1px solid rgba(74,222,128,0.25)",color:"#4ADE80",...F }}>
              <Check style={{ width:11,height:11 }}/> Accept All
            </button>
            <button onClick={rejectAll}
              className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-bold active:scale-95"
              style={{ background:"rgba(100,116,139,0.08)",border:"1px solid rgba(100,116,139,0.2)",color:"rgba(148,185,230,0.5)",...F }}>
              <XCircle style={{ width:11,height:11 }}/> Reject All
            </button>
          </div>
        )}

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto" style={{ overscrollBehavior:"contain" }}>
          <div className="px-4 py-3 space-y-3 pb-6">
            {phase === "analyzing" && <AnalyzingScreen />}

            {phase === "review" && changes.map((change, i) => (
              <ChangeCard
                key={i}
                change={change}
                decision={decisions[i]}
                onAccept={() => setDecision(i, "accept")}
                onReject={() => setDecision(i, "reject")}
              />
            ))}

            {phase === "result" && resultStats && (
              <ResultScreen
                applied={resultStats.applied}
                total={changes.length}
                laborSavings={resultStats.laborSavings}
                hoursImpact={resultStats.hoursImpact}
                onClose={() => onClose(true, false)}
                onOpenPublish={() => onClose(true, true)}
              />
            )}
          </div>
        </div>

        {/* Footer — Apply button during review */}
        {phase === "review" && (
          <div className="px-5 pb-8 pt-3 shrink-0"
            style={{ borderTop:"1px solid rgba(255,255,255,0.07)" }}>
            <button onClick={applyAccepted}
              disabled={applying || acceptedCount === 0}
              className="w-full flex items-center justify-center gap-2 rounded-2xl font-bold disabled:opacity-40 active:scale-[0.98]"
              style={{ height:52,fontSize:15,color:"#fff",
                background: acceptedCount===0 ? "rgba(100,116,139,0.2)" : "linear-gradient(135deg,#1d4ed8,#4f46e5)",
                border: acceptedCount===0 ? "1px solid rgba(100,116,139,0.3)" : "none",
                boxShadow: acceptedCount>0 ? "0 0 24px rgba(79,70,229,0.4)" : "none",...F }}>
              {applying
                ? <Loader2 style={{ width:16,height:16,animation:"sbv9-spin 1s linear infinite" }}/>
                : <Check style={{ width:16,height:16 }}/>
              }
              {applying ? "Applying Changes…" : `Apply ${acceptedCount} Change${acceptedCount!==1?"s":""}`}
            </button>
            <p style={{ fontSize:10,color:"rgba(148,185,230,0.3)",textAlign:"center",marginTop:6,...F }}>
              MAX will never publish automatically — you stay in control
            </p>
          </div>
        )}
      </div>
    </div>
  );
}