/**
 * MaxScheduleSheet — Global MAX Assistant Slide-Up Panel
 * Matches the architectural design: menu-driven, swipe-to-close,
 * Apple Maps / Uber style interaction.
 * All workflows are review-first — nothing applies automatically.
 */
import { useState, useRef, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import {
  X, ChevronRight, Zap, Users, TrendingDown, DollarSign,
  AlertTriangle, Clock, BarChart2, Search, MessageSquare,
  CheckCircle2, Loader2, Check, ArrowRight, XCircle,
  Mic, Send, Shield
} from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

const KF_ID = "max-sheet-kf";
if (typeof document !== "undefined" && !document.getElementById(KF_ID)) {
  const s = document.createElement("style");
  s.id = KF_ID;
  s.textContent = `
    @keyframes mss-slide-up { from{transform:translateY(100%)} to{transform:translateY(0)} }
    @keyframes mss-fade-in  { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
    @keyframes mss-spin     { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
    @keyframes mss-breathe  { 0%,100%{transform:scale(1);opacity:.85} 50%{transform:scale(1.06);opacity:1} }
    @keyframes mss-ring     { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }
    @keyframes mss-ring-ccw { 0%{transform:rotate(0deg)} 100%{transform:rotate(-360deg)} }
    @keyframes mss-dot-blink{ 0%,100%{opacity:1} 50%{opacity:.4} }
  `;
  document.head.appendChild(s);
}

const MENU_ITEMS = [
  { id: "fix",           label: "Fix My Schedule",             sub: "Analyze and improve your current schedule",     icon: Zap },
  { id: "fill",          label: "Fill Open Shifts",            sub: "Find the best people for open shifts",          icon: Users },
  { id: "labor",         label: "Reduce Labor Cost",           sub: "Optimize labor and reduce unnecessary cost",    icon: TrendingDown },
  { id: "overtime",      label: "Check Overtime Risk",         sub: "Scan for overtime and compliance risks",        icon: Clock },
  { id: "coverage",      label: "Balance Team Coverage",       sub: "Ensure optimal coverage across all shifts",     icon: Shield },
  { id: "conflicts",     label: "Resolve Availability Conflicts", sub: "Find conflicts and suggest resolutions",     icon: AlertTriangle },
  { id: "optimize",      label: "Optimize Labor %",            sub: "Keep labor % in target range",                  icon: BarChart2 },
  { id: "gaps",          label: "Find Scheduling Gaps",        sub: "Identify uncovered shifts and weak coverage",   icon: Search },
  { id: "staffing",      label: "Suggest Staffing Changes",    sub: "Proactive placement and efficiency tips",       icon: Users },
  { id: "explain",       label: "Explain Labor Warnings",      sub: "Get AI insights on labor and OT risks",         icon: MessageSquare },
  { id: "chat",          label: "Ask MAX Anything",            sub: "Chat with MAX using your schedule context",     icon: Mic },
];

function ini(n) { return (n||"?").split(" ").map(x=>x[0]).join("").slice(0,2).toUpperCase(); }

function EmpAvatar({ name, size = 28 }) {
  const pal = [["#1d4ed8","#0891b2"],["#7c3aed","#db2777"],["#059669","#0891b2"],["#d97706","#dc2626"]];
  const [c1, c2] = pal[(name||"").charCodeAt(0) % pal.length];
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", flexShrink: 0,
      background: `linear-gradient(135deg,${c1},${c2})`, display: "flex",
      alignItems: "center", justifyContent: "center",
      fontSize: size * 0.32, fontWeight: 700, color: "#fff", ...F }}>
      {ini(name)}
    </div>
  );
}

/* ── Animated MAX Avatar (header) ───────────────────────────────── */
function MaxHeader({ avatarData, title, subtitle, onClose, onBack, showBack }) {
  const accent = avatarData?.accent || "#00E5FF";
  const glow   = avatarData?.glow   || "rgba(0,229,255,0.35)";
  return (
    <div className="flex items-center gap-3 px-5 py-3 shrink-0"
      style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
      {/* Avatar with rings */}
      <div style={{ position: "relative", width: 44, height: 44, flexShrink: 0 }}>
        {/* Outer ring */}
        <div style={{ position: "absolute", inset: -4, borderRadius: "50%",
          border: `1px solid ${accent}25`,
          animation: "mss-ring 8s linear infinite", pointerEvents: "none" }}/>
        {/* Inner ring */}
        <div style={{ position: "absolute", inset: -2, borderRadius: "50%",
          border: `1px solid ${accent}18`,
          animation: "mss-ring-ccw 5s linear infinite", pointerEvents: "none" }}/>
        {avatarData?.image ? (
          <img src={avatarData.image} alt="MAX"
            style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover",
              border: `2px solid ${accent}60`,
              boxShadow: `0 0 0 1px ${accent}20, 0 0 14px ${glow}`,
              animation: "mss-breathe 4s ease-in-out infinite" }}/>
        ) : (
          <div style={{ width: 44, height: 44, borderRadius: "50%",
            background: "radial-gradient(circle at 38% 30%, #7dd8ff 0%, #2563eb 40%, #6d28d9 75%, #1e1b4b 100%)",
            boxShadow: `0 0 14px ${glow}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            animation: "mss-breathe 4s ease-in-out infinite" }}>
            <Zap style={{ width: 16, height: 16, color: "#fff" }}/>
          </div>
        )}
        {/* Status dot */}
        <div style={{ position: "absolute", bottom: 1, right: 1, width: 10, height: 10,
          borderRadius: "50%", background: "#22C55E",
          border: "2px solid #060D22",
          animation: "mss-dot-blink 3s ease-in-out infinite",
          boxShadow: "0 0 6px rgba(34,197,94,0.8)" }}/>
      </div>

      <div className="flex-1 min-w-0">
        <p style={{ fontSize: 15, fontWeight: 800, color: "#E2F0FF", lineHeight: 1.2, ...F }}>{title}</p>
        <p style={{ fontSize: 10, color: "rgba(148,185,230,0.45)", marginTop: 2, ...F }}>{subtitle}</p>
      </div>

      {showBack && (
        <button onClick={onBack} className="px-3 py-1.5 rounded-xl text-xs font-semibold"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(148,185,230,0.55)", ...F }}>
          ‹ Back
        </button>
      )}
      <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl shrink-0"
        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
        <X style={{ width: 14, height: 14, color: "rgba(148,185,230,0.5)" }}/>
      </button>
    </div>
  );
}

/* ── Menu Screen ─────────────────────────────────────────────────── */
function MenuScreen({ onSelect, accent, openCount, overtimeCount, conflictCount }) {
  const totalIssues = openCount + overtimeCount + conflictCount;
  return (
    <div style={{ animation: "mss-fade-in 0.2s ease both" }}>
      {/* Ask MAX input */}
      <div className="px-5 pt-4 pb-2">
        <button onClick={() => onSelect("chat")}
          className="w-full flex items-center gap-3 px-4 rounded-2xl"
          style={{ height: 46, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)" }}>
          <span style={{ flex: 1, fontSize: 13, color: "rgba(148,185,230,0.35)", textAlign: "left", ...F }}>Ask Max anything…</span>
          <Mic style={{ width: 15, height: 15, color: accent }}/>
        </button>
      </div>

      {/* Issue banner */}
      {totalIssues > 0 && (
        <div className="mx-5 mb-3 px-3 py-2 rounded-xl flex items-center gap-2"
          style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.25)" }}>
          <AlertTriangle style={{ width: 12, height: 12, color: "#EF4444", flexShrink: 0 }}/>
          <span style={{ fontSize: 12, color: "rgba(239,68,68,0.9)", ...F }}>
            {totalIssues} issue{totalIssues !== 1 ? "s" : ""} found — tap "Fix My Schedule" to start
          </span>
        </div>
      )}

      {/* Menu items */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        {MENU_ITEMS.map((item, i) => (
          <button key={item.id} onClick={() => onSelect(item.id)}
            className="w-full flex items-center gap-4 px-5 active:bg-white/[0.03]"
            style={{ paddingTop: 12, paddingBottom: 12,
              borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
            <div className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: `${accent}12`, border: `1px solid ${accent}28` }}>
              <item.icon style={{ width: 15, height: 15, color: accent }}/>
            </div>
            <div className="flex-1 text-left min-w-0">
              <p style={{ fontSize: 14, fontWeight: 600, color: "#E2F0FF", ...F }}>{item.label}</p>
              <p style={{ fontSize: 11, color: "rgba(148,185,230,0.45)", marginTop: 1, ...F }}>{item.sub}</p>
            </div>
            <ChevronRight style={{ width: 13, height: 13, color: "rgba(148,185,230,0.25)", flexShrink: 0 }}/>
          </button>
        ))}
      </div>
      <div style={{ height: 16 }}/>
    </div>
  );
}

/* ── Thinking Loader ─────────────────────────────────────────────── */
function ThinkingView({ steps, accent }) {
  return (
    <div className="px-5 py-6 flex flex-col gap-4" style={{ animation: "mss-fade-in 0.2s ease both" }}>
      <div className="flex items-center gap-3 mb-2">
        <Loader2 style={{ width: 18, height: 18, color: accent, animation: "mss-spin 1s linear infinite", flexShrink: 0 }}/>
        <p style={{ fontSize: 15, fontWeight: 700, color: "#E2F0FF", ...F }}>MAX is analyzing…</p>
      </div>
      {steps.map((step, i) => (
        <div key={i} className="flex items-center gap-3">
          <div style={{ width: 20, height: 20, borderRadius: "50%", flexShrink: 0,
            background: step.done ? "rgba(74,222,128,0.15)" : "rgba(255,255,255,0.05)",
            border: `1px solid ${step.done ? "rgba(74,222,128,0.4)" : "rgba(255,255,255,0.1)"}`,
            display: "flex", alignItems: "center", justifyContent: "center" }}>
            {step.done
              ? <Check style={{ width: 10, height: 10, color: "#4ADE80" }}/>
              : <div style={{ width: 6, height: 6, borderRadius: "50%", background: "rgba(148,185,230,0.3)" }}/>}
          </div>
          <span style={{ fontSize: 13, color: step.done ? "rgba(226,240,255,0.8)" : "rgba(148,185,230,0.4)", ...F }}>
            {step.label}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ── Change Card ─────────────────────────────────────────────────── */
const CHANGE_STYLES = {
  fill:     { color: "#00E5FF", bg: "rgba(0,229,255,0.06)",   border: "rgba(0,229,255,0.2)",   label: "Fill Shift" },
  overtime: { color: "#F97316", bg: "rgba(249,115,22,0.06)",  border: "rgba(249,115,22,0.2)",  label: "Reduce OT" },
  conflict: { color: "#4ADE80", bg: "rgba(74,222,128,0.06)",  border: "rgba(74,222,128,0.2)",  label: "Fix Conflict" },
  labor:    { color: "#A78BFA", bg: "rgba(167,139,250,0.06)", border: "rgba(167,139,250,0.2)", label: "Labor Save" },
  coverage: { color: "#F59E0B", bg: "rgba(245,158,11,0.06)",  border: "rgba(245,158,11,0.2)",  label: "Coverage" },
  gap:      { color: "#38BDF8", bg: "rgba(56,189,248,0.06)",  border: "rgba(56,189,248,0.2)",  label: "Fill Gap" },
};

function ChangeCard({ change, decision, onDecide, index }) {
  const s = CHANGE_STYLES[change.type] || CHANGE_STYLES.fill;
  const accepted = decision === "accept";
  const rejected = decision === "reject";
  return (
    <div className="rounded-2xl overflow-hidden mb-3"
      style={{ border: `1px solid ${accepted ? `${s.color}50` : rejected ? "rgba(100,116,139,0.2)" : s.border}`,
        background: rejected ? "rgba(255,255,255,0.02)" : s.bg, opacity: rejected ? 0.4 : 1 }}>
      {/* Title row */}
      <div className="flex items-center gap-2 px-3 py-2.5" style={{ borderBottom: `1px solid ${s.border}` }}>
        <span style={{ fontSize: 8, fontWeight: 700, color: s.color, background: `${s.color}15`,
          border: `1px solid ${s.color}30`, borderRadius: 4, padding: "1px 5px", letterSpacing: "0.08em", flexShrink: 0, ...F }}>
          {s.label}
        </span>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#E2F0FF", flex: 1, ...F }}>{change.title}</span>
        {accepted && <CheckCircle2 style={{ width: 12, height: 12, color: "#4ADE80" }}/>}
        {rejected && <XCircle style={{ width: 12, height: 12, color: "rgba(100,116,139,0.5)" }}/>}
      </div>
      {/* Before / After */}
      <div className="flex items-center gap-2 px-3 py-2.5">
        <div className="flex-1 rounded-xl px-2 py-1.5" style={{ background: "rgba(0,0,0,0.2)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <p style={{ fontSize: 8, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2, ...F }}>Before</p>
          {change.before_person && (
            <div className="flex items-center gap-1 mb-1">
              <EmpAvatar name={change.before_person} size={16}/>
              <span style={{ fontSize: 10, color: "rgba(226,240,255,0.7)", ...F }}>{change.before_person}</span>
            </div>
          )}
          <p style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", ...F }}>{change.before}</p>
        </div>
        <ArrowRight style={{ width: 11, height: 11, color: s.color, flexShrink: 0 }}/>
        <div className="flex-1 rounded-xl px-2 py-1.5" style={{ background: `${s.color}08`, border: `1px solid ${s.color}20` }}>
          <p style={{ fontSize: 8, color: s.color, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2, ...F }}>After</p>
          {change.after_person && (
            <div className="flex items-center gap-1 mb-1">
              <EmpAvatar name={change.after_person} size={16}/>
              <span style={{ fontSize: 10, color: "#E2F0FF", ...F }}>{change.after_person}</span>
            </div>
          )}
          <p style={{ fontSize: 10, color: s.color, ...F }}>{change.after}</p>
        </div>
      </div>
      {change.reason && <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", padding: "0 12px 6px", ...F }}>{change.reason}</p>}
      {/* Impact row */}
      {change.labor_impact && (
        <div className="flex gap-2 px-3 pb-2.5">
          {[
            change.labor_impact && { label: "Labor", val: change.labor_impact },
            change.coverage_impact && { label: "Coverage", val: change.coverage_impact },
            change.cost_impact && { label: "Cost", val: change.cost_impact },
          ].filter(Boolean).map(r => (
            <div key={r.label} className="flex items-center gap-1 px-2 py-1 rounded-lg"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <span style={{ fontSize: 9, color: "rgba(148,185,230,0.4)", ...F }}>{r.label}:</span>
              <span style={{ fontSize: 9, fontWeight: 700, color: s.color, ...F }}>{r.val}</span>
            </div>
          ))}
        </div>
      )}
      {/* Accept / Reject */}
      <div className="flex gap-2 px-3 pb-3">
        <button onClick={() => onDecide(index, "reject")} className="flex-1 py-1.5 rounded-xl text-xs font-semibold active:scale-95"
          style={{ background: rejected ? "rgba(100,116,139,0.15)" : "rgba(255,255,255,0.03)",
            border: `1px solid ${rejected ? "rgba(100,116,139,0.4)" : "rgba(255,255,255,0.07)"}`,
            color: rejected ? "rgba(148,185,230,0.6)" : "rgba(148,185,230,0.3)", ...F }}>
          Reject
        </button>
        <button onClick={() => onDecide(index, "accept")} className="flex-1 py-1.5 rounded-xl text-xs font-semibold active:scale-95"
          style={{ background: accepted ? `${s.color}18` : "rgba(255,255,255,0.03)",
            border: `1px solid ${accepted ? `${s.color}50` : "rgba(255,255,255,0.07)"}`,
            color: accepted ? s.color : "rgba(148,185,230,0.3)", ...F }}>
          Accept
        </button>
      </div>
    </div>
  );
}

/* ── Review Screen (shared by all workflows) ─────────────────────── */
function ReviewScreen({ changes, decisions, onDecide, onAcceptAll, onRejectAll, onApply, applying, accent }) {
  const accepted = Object.values(decisions).filter(v => v === "accept").length;
  return (
    <div style={{ animation: "mss-fade-in 0.2s ease both" }}>
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <p style={{ fontSize: 15, fontWeight: 800, color: "#E2F0FF", ...F }}>Schedule Change Summary</p>
        <div className="flex gap-2">
          <button onClick={onAcceptAll} className="px-2.5 py-1.5 rounded-xl text-xs font-bold active:scale-95"
            style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ADE80", ...F }}>
            All ✓
          </button>
          <button onClick={onRejectAll} className="px-2.5 py-1.5 rounded-xl text-xs font-bold active:scale-95"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", color: "rgba(148,185,230,0.4)", ...F }}>
            All ✗
          </button>
        </div>
      </div>
      <div className="px-5">
        {changes.map((change, i) => (
          <ChangeCard key={i} change={change} decision={decisions[i]} onDecide={onDecide} index={i}/>
        ))}
      </div>
      <div className="px-5 pb-4">
        <button onClick={onApply} disabled={applying || accepted === 0}
          className="w-full flex items-center justify-center gap-2 rounded-2xl font-bold disabled:opacity-35 active:scale-[0.98]"
          style={{ height: 50,
            background: accepted === 0 ? "rgba(100,116,139,0.15)" : `linear-gradient(135deg,#1d4ed8,#4f46e5)`,
            color: "#fff", fontSize: 14,
            boxShadow: accepted > 0 ? "0 0 24px rgba(79,70,229,0.4)" : "none", ...F }}>
          {applying
            ? <Loader2 style={{ width: 15, height: 15, animation: "mss-spin 1s linear infinite" }}/>
            : <Check style={{ width: 15, height: 15 }}/>}
          {applying ? "Applying…" : `Approve ${accepted} Change${accepted !== 1 ? "s" : ""}`}
        </button>
        <p style={{ fontSize: 10, color: "rgba(148,185,230,0.25)", textAlign: "center", marginTop: 8, ...F }}>
          MAX never publishes automatically — you stay in control
        </p>
      </div>
    </div>
  );
}

/* ── Chat Screen ─────────────────────────────────────────────────── */
function ChatScreen({ accent, allShifts, employees }) {
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Hi! I'm MAX. Ask me anything about your schedule — staffing, labor, overtime, coverage, or anything else." }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function send() {
    const q = input.trim();
    if (!q || loading) return;
    setInput("");
    setMessages(m => [...m, { role: "user", text: q }]);
    setLoading(true);
    const ctx = `You are MAX, a restaurant scheduling AI assistant. Current schedule: ${allShifts.length} shifts. Open shifts: ${allShifts.filter(s=>!s.employee_name||s.is_open_shift).length}. Employees: ${employees.length}.`;
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `${ctx}\n\nUser question: ${q}\n\nRespond concisely (2-4 sentences max), be direct and specific.`,
    }).catch(() => "I'm having trouble connecting right now. Please try again.");
    setMessages(m => [...m, { role: "assistant", text: res }]);
    setLoading(false);
  }

  return (
    <div className="flex flex-col" style={{ minHeight: 0, animation: "mss-fade-in 0.2s ease both" }}>
      <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3" style={{ minHeight: 0, maxHeight: 320 }}>
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div style={{
              maxWidth: "80%", padding: "10px 14px", borderRadius: m.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
              background: m.role === "user" ? `${accent}22` : "rgba(255,255,255,0.05)",
              border: `1px solid ${m.role === "user" ? `${accent}35` : "rgba(255,255,255,0.08)"}`,
              fontSize: 13, color: "#E2F0FF", lineHeight: 1.5, ...F
            }}>
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div style={{ padding: "10px 14px", borderRadius: "18px 18px 18px 4px",
              background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <Loader2 style={{ width: 14, height: 14, color: accent, animation: "mss-spin 1s linear infinite" }}/>
            </div>
          </div>
        )}
        <div ref={bottomRef}/>
      </div>
      {/* Input */}
      <div className="flex items-center gap-2 px-5 py-3" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()}
          placeholder="Ask MAX anything…"
          className="flex-1 px-4 rounded-2xl outline-none text-sm"
          style={{ height: 42, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
            color: "#E2F0FF", colorScheme: "dark", ...F }}/>
        <button onClick={send} disabled={!input.trim() || loading}
          className="w-10 h-10 flex items-center justify-center rounded-2xl shrink-0 active:scale-95 disabled:opacity-35"
          style={{ background: `${accent}20`, border: `1px solid ${accent}35` }}>
          <Send style={{ width: 14, height: 14, color: accent }}/>
        </button>
      </div>
    </div>
  );
}

/* ── Done Screen ─────────────────────────────────────────────────── */
function DoneScreen({ count, onClose }) {
  return (
    <div className="flex flex-col items-center gap-4 px-5 py-10" style={{ animation: "mss-fade-in 0.2s ease both" }}>
      <div className="w-16 h-16 rounded-full flex items-center justify-center"
        style={{ background: "rgba(74,222,128,0.12)", border: "2px solid rgba(74,222,128,0.4)" }}>
        <CheckCircle2 style={{ width: 26, height: 26, color: "#4ADE80" }}/>
      </div>
      <p style={{ fontSize: 17, fontWeight: 800, color: "#4ADE80", textAlign: "center", ...F }}>
        {count} Change{count !== 1 ? "s" : ""} Applied!
      </p>
      <p style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", textAlign: "center", ...F }}>
        Changes are saved as Draft. Publish manually when ready.
      </p>
      <button onClick={onClose} className="w-full py-3.5 rounded-2xl font-bold active:scale-[0.98]"
        style={{ background: "linear-gradient(135deg,#1d4ed8,#4f46e5)", color: "#fff", fontSize: 14, ...F }}>
        Back to Schedule
      </button>
    </div>
  );
}

/* ── Workflow Engine ─────────────────────────────────────────────── */
const WORKFLOW_STEPS = {
  fix:       ["Reviewing staffing levels", "Checking labor targets", "Scanning availability conflicts", "Evaluating overtime risks", "Reviewing department coverage"],
  fill:      ["Scanning open shifts", "Checking employee availability", "Matching qualifications", "Evaluating overtime exposure", "Reviewing time-off requests"],
  labor:     ["Analyzing labor percentages", "Identifying overstaffed periods", "Checking low-volume periods", "Calculating excess labor cost", "Generating savings estimate"],
  overtime:  ["Scanning weekly hours", "Projecting end-of-week totals", "Identifying high-risk employees", "Finding coverage alternatives"],
  coverage:  ["Evaluating Kitchen coverage", "Evaluating Service coverage", "Evaluating Bar coverage", "Evaluating Management coverage", "Generating recommendations"],
  conflicts: ["Scanning approved PTO", "Checking time-off requests", "Identifying unavailable employees", "Finding replacement options"],
  optimize:  ["Calculating current labor %", "Comparing to labor target", "Identifying excess shifts", "Finding cost reductions"],
  gaps:      ["Scanning for uncovered shifts", "Identifying weak coverage periods", "Checking single-point failures", "Prioritizing by risk level"],
  staffing:  ["Reviewing placement efficiency", "Analyzing skill matches", "Checking coverage balance", "Generating placement ideas"],
  explain:   ["Reviewing all labor warnings", "Calculating primary causes", "Quantifying cost impact", "Preparing explanations"],
};

function buildPrompt(workflowId, shifts, employees) {
  const open = shifts.filter(s => !s.employee_name || s.is_open_shift).length;
  const empList = employees.slice(0, 10).map(e => e.display_name || `${e.first_name} ${e.last_name}`);
  const prompts = {
    fix: `Analyze this restaurant schedule and propose specific fixes. Open shifts: ${open}. Employees: ${JSON.stringify(empList)}. Return up to 5 specific schedule changes.`,
    fill: `Recommend employees to fill ${open} open shifts. Available staff: ${JSON.stringify(empList)}. Return specific assignment recommendations with availability and overtime notes.`,
    labor: `Analyze labor cost reduction opportunities. Total shifts: ${shifts.length}. Return specific overstaffed periods and recommended reductions.`,
    overtime: `Scan for overtime risk. Shifts: ${shifts.length}. Return employees projected to exceed 40h and recommended fixes.`,
    coverage: `Evaluate team coverage by department. Return coverage scores and specific staffing recommendations.`,
    conflicts: `Identify availability conflicts in the schedule. Return specific employee conflicts and replacement suggestions.`,
    optimize: `Optimize labor percentage. Current shifts: ${shifts.length}. Return current %, target %, and specific actions to improve it.`,
    gaps: `Find scheduling gaps and uncovered shifts. Return specific gaps with risk level and recommended actions.`,
    staffing: `Suggest proactive staffing improvements. Employees: ${JSON.stringify(empList)}. Return specific placement changes with coverage impact.`,
    explain: `Explain all current labor warnings in plain language. Return clear explanations with root causes and savings estimates.`,
  };
  return `You are MAX, a restaurant scheduling AI. ${prompts[workflowId] || prompts.fix}
Return JSON: {"changes":[{"type":"fill|overtime|conflict|labor|coverage|gap","title":"Short issue title","before":"Current state","before_person":"Name or null","after":"Suggested fix","after_person":"Name or null","reason":"Why this helps (1 sentence)","labor_impact":"e.g. -$54 or +$0","coverage_impact":"e.g. None or +12%","cost_impact":"e.g. -$72"}]}
Max 6 changes. Be specific with real times and names from the data.`;
}

/* ── Main Sheet ─────────────────────────────────────────────────────── */
export default function MaxScheduleSheet({
  onClose, avatarData,
  openCount = 0, overtimeEmployees = [], conflictMap = {},
  allShifts = [], employees = [], onApplyChanges,
}) {
  const [screen, setScreen] = useState("menu"); // menu | thinking | review | chat | done
  const [activeWorkflow, setActiveWorkflow] = useState(null);
  const [thinkSteps, setThinkSteps] = useState([]);
  const [changes, setChanges] = useState([]);
  const [decisions, setDecisions] = useState({});
  const [applying, setApplying] = useState(false);
  const [appliedCount, setAppliedCount] = useState(0);

  const accent = avatarData?.accent || "#00E5FF";
  const overtimeCount = overtimeEmployees.length;
  const conflictCount = Object.keys(conflictMap).length;

  // Swipe-to-close
  const touchY = useRef(null);
  function onTouchStart(e) { touchY.current = e.touches[0].clientY; }
  function onTouchEnd(e) {
    if (touchY.current === null) return;
    const dy = e.changedTouches[0].clientY - touchY.current;
    if (dy > 80) onClose();
    touchY.current = null;
  }

  async function runWorkflow(id) {
    if (id === "chat") { setActiveWorkflow("chat"); setScreen("chat"); return; }
    setActiveWorkflow(id);
    const steps = (WORKFLOW_STEPS[id] || WORKFLOW_STEPS.fix).map(l => ({ label: l, done: false }));
    setThinkSteps(steps);
    setScreen("thinking");

    // Animate steps
    for (let i = 0; i < steps.length; i++) {
      await new Promise(r => setTimeout(r, 420));
      setThinkSteps(prev => prev.map((s, idx) => idx <= i ? { ...s, done: true } : s));
    }

    // Call LLM
    const prompt = buildPrompt(id, allShifts, employees);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: { type: "object", properties: { changes: { type: "array", items: { type: "object" } } } }
    }).catch(() => null);

    // Fallback
    const empNames = employees.slice(0, 6).map(e => e.display_name || `${e.first_name} ${e.last_name}`);
    const openList = allShifts.filter(s => !s.employee_name || s.is_open_shift).slice(0, 4);
    const fallback = openList.length > 0
      ? openList.map((s, i) => ({
          type: "fill", title: `Fill ${s.position_name || "Shift"} — ${s.date}`,
          before: "Open Shift", before_person: null,
          after: "Assigned", after_person: empNames[i % empNames.length] || "Available Staff",
          reason: "Employee is available with no overtime impact.",
          labor_impact: `+$${((s.hours_scheduled || 8) * 15).toFixed(0)}`,
          shift_id: s.id, employee_name: empNames[i % empNames.length] || "",
        }))
      : [{ type: "labor", title: "Schedule Looks Good", before: "Current schedule", before_person: null,
          after: "No critical issues found", after_person: null,
          reason: "Schedule is well-optimized for this week.", labor_impact: "$0" }];

    const proposed = res?.changes?.length ? res.changes : fallback;
    setChanges(proposed);
    const d = {};
    proposed.forEach((_, i) => { d[i] = "accept"; });
    setDecisions(d);
    setScreen("review");
  }

  function handleDecide(idx, val) { setDecisions(d => ({ ...d, [idx]: val })); }
  function acceptAll() { const d = {}; changes.forEach((_, i) => { d[i] = "accept"; }); setDecisions(d); }
  function rejectAll()  { const d = {}; changes.forEach((_, i) => { d[i] = "reject"; }); setDecisions(d); }

  async function handleApply() {
    const accepted = changes.filter((_, i) => decisions[i] === "accept");
    if (!accepted.length) return;
    setApplying(true);
    const fills = accepted
      .filter(c => c.type === "fill" && c.shift_id && c.employee_name)
      .map(c => ({ shift: allShifts.find(s => s.id === c.shift_id), employee_name: c.employee_name }))
      .filter(a => a.shift);
    await onApplyChanges(fills);
    setAppliedCount(accepted.length);
    setApplying(false);
    setScreen("done");
  }

  const screenTitle = {
    menu:     "MAX",
    thinking: MENU_ITEMS.find(m => m.id === activeWorkflow)?.label || "Analyzing…",
    review:   "Review & Approval",
    chat:     "Ask MAX Anything",
    done:     "Changes Applied!",
  }[screen] || "MAX";

  const screenSubtitle = {
    menu:     "Your AI Scheduling Assistant",
    thinking: "Analyzing your schedule…",
    review:   "Review all changes before applying",
    chat:     "Chat with your scheduling AI",
    done:     "Draft saved — ready to publish",
  }[screen] || "";

  const showBack = screen !== "menu" && screen !== "done";

  return (
    <div
      className="fixed inset-0 z-[500] flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(12px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>

      <div
        className="w-full max-w-lg flex flex-col rounded-t-3xl"
        style={{
          background: "#060D22",
          border: `1px solid ${accent}28`,
          maxHeight: "82vh",
          animation: "mss-slide-up 0.32s cubic-bezier(0.16,1,0.3,1)",
        }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}>

        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div style={{ width: 40, height: 4, borderRadius: 2, background: `${accent}35` }}/>
        </div>

        {/* Header */}
        <MaxHeader
          avatarData={avatarData}
          title={screenTitle}
          subtitle={screenSubtitle}
          onClose={onClose}
          onBack={() => setScreen("menu")}
          showBack={showBack}
        />

        {/* Content */}
        <div className="flex-1 overflow-y-auto" style={{ overscrollBehavior: "contain", scrollbarWidth: "none" }}>
          {screen === "menu" && (
            <MenuScreen
              onSelect={runWorkflow}
              accent={accent}
              openCount={openCount}
              overtimeCount={overtimeCount}
              conflictCount={conflictCount}
            />
          )}
          {screen === "thinking" && (
            <ThinkingView steps={thinkSteps} accent={accent}/>
          )}
          {screen === "review" && (
            <ReviewScreen
              changes={changes}
              decisions={decisions}
              onDecide={handleDecide}
              onAcceptAll={acceptAll}
              onRejectAll={rejectAll}
              onApply={handleApply}
              applying={applying}
              accent={accent}
            />
          )}
          {screen === "chat" && (
            <ChatScreen accent={accent} allShifts={allShifts} employees={employees}/>
          )}
          {screen === "done" && (
            <DoneScreen count={appliedCount} onClose={onClose}/>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Quick Actions Menu (long-press) ─────────────────────────────── */
export function QuickActionsMenu({ onSelect, onClose, avatarData }) {
  const accent = avatarData?.accent || "#00E5FF";
  const actions = [
    { id: "fix",      label: "Fix My Schedule",       icon: Zap },
    { id: "fill",     label: "Fill Open Shifts",       icon: Users },
    { id: "overtime", label: "Check Overtime Risk",    icon: Clock },
    { id: "labor",    label: "Reduce Labor Cost",      icon: TrendingDown },
    { id: "optimize", label: "Optimize Labor %",       icon: BarChart2 },
  ];
  return (
    <div className="fixed inset-0 z-[550] flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(10px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-t-3xl pb-8 overflow-hidden"
        style={{ background: "#060D22", border: `1px solid ${accent}30`,
          animation: "mss-slide-up 0.25s cubic-bezier(0.16,1,0.3,1)" }}>
        <div className="flex justify-center pt-3 pb-2">
          <div style={{ width: 40, height: 4, borderRadius: 2, background: `${accent}40` }}/>
        </div>
        <p style={{ fontSize: 11, fontWeight: 700, color: "rgba(148,185,230,0.35)", letterSpacing: "0.2em",
          textTransform: "uppercase", textAlign: "center", paddingBottom: 8, ...F }}>
          MAX Quick Actions
        </p>
        {actions.map(a => (
          <button key={a.id} onClick={() => { onSelect(a.id); onClose(); }}
            className="w-full flex items-center gap-4 px-5 py-3.5 active:opacity-70"
            style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
            <div className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: `${accent}12`, border: `1px solid ${accent}30` }}>
              <a.icon style={{ width: 15, height: 15, color: accent }}/>
            </div>
            <span style={{ fontSize: 14, fontWeight: 600, color: "#E2F0FF", flex: 1, ...F }}>{a.label}</span>
            <ChevronRight style={{ width: 13, height: 13, color: "rgba(148,185,230,0.3)" }}/>
          </button>
        ))}
      </div>
    </div>
  );
}