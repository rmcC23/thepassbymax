/**
 * OpenShifts — Managers post unassigned shifts; employees claim them;
 *              managers approve claims; Max recommends best employees.
 */
import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, addDays } from "date-fns";
import { toast } from "sonner";
import {
  Store, Plus, Clock, MapPin, Zap, Check, X, Loader2,
  ChevronDown, ChevronRight, AlertTriangle, Bell, Users, Star,
  ArrowUpRight, Filter, RefreshCw
} from "lucide-react";
import { useRole } from "@/hooks/useRole";

const F = { fontFamily: "Inter, sans-serif" };

const URGENCY = {
  low:      { label: "Low",      color: "#4ADE80",  bg: "rgba(74,222,128,0.1)",   border: "rgba(74,222,128,0.25)"  },
  normal:   { label: "Normal",   color: "#38BDF8",  bg: "rgba(56,189,248,0.1)",   border: "rgba(56,189,248,0.25)"  },
  high:     { label: "High",     color: "#FACC15",  bg: "rgba(250,204,21,0.1)",   border: "rgba(250,204,21,0.25)"  },
  critical: { label: "Critical", color: "#FF4D7A",  bg: "rgba(255,77,122,0.12)",  border: "rgba(255,77,122,0.35)"  },
};

const CLAIM_STATUS = {
  pending:  { label: "Pending",  color: "#FACC15" },
  approved: { label: "Approved", color: "#4ADE80" },
  denied:   { label: "Denied",   color: "#FF4D7A" },
};

function fmtDate(d) {
  if (!d) return "—";
  try { return format(new Date(d + "T00:00:00"), "EEE, MMM d"); } catch { return d; }
}
function fmtT(t) { return t?.slice(0, 5) || "—"; }
function hrs(s, e) {
  if (!s || !e) return 0;
  const [sh, sm] = s.split(":").map(Number);
  const [eh, em] = e.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
}

/* ─── Max AI Recs panel ────────────────────────────────────────── */
function MaxRecs({ shift, employees, allShifts }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recs, setRecs] = useState(null);

  async function fetch() {
    setLoading(true);
    const already = allShifts.filter(s => s.date === shift.date && s.employee_name).map(s => s.employee_name);
    const empCtx = employees.map(e => ({
      name: e.display_name || `${e.first_name} ${e.last_name}`,
      positions: e.position_ids || [],
      maxHrs: e.max_hours_per_week || 40,
    }));
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Restaurant scheduling AI. Open shift needs filling.

Shift: ${shift.date} ${fmtT(shift.start_time)}–${fmtT(shift.end_time)} (${hrs(shift.start_time, shift.end_time).toFixed(1)}h)
Position: ${shift.position_name || "Any"}
Location: ${shift.location_name || "Unknown"}
Urgency: ${shift.urgency || "normal"}
Notes: ${shift.notes || "None"}

Employees already working that day: ${already.join(", ") || "None"}
All active employees: ${JSON.stringify(empCtx)}

Recommend top 3 best fits. Consider:
- Avoid double-booking (already working that day)
- Match position/skills if possible
- Watch overtime (close to 40h/wk)

Return JSON: {"recommendations":[{"name":"...","reason":"...","confidence":"high|medium|low"}]}`,
      response_json_schema: {
        type: "object",
        properties: { recommendations: { type: "array", items: { type: "object" } } }
      }
    });
    setRecs(res?.recommendations || []);
    setLoading(false);
  }

  return (
    <div className="mt-3 rounded-xl overflow-hidden" style={{ border: "1px solid rgba(0,229,255,0.15)" }}>
      <button
        className="w-full flex items-center justify-between px-3 py-2 text-left"
        style={{ background: "rgba(0,229,255,0.05)" }}
        onClick={() => { setOpen(o => !o); if (!open && !recs) fetch(); }}>
        <div className="flex items-center gap-2">
          <Zap style={{ width: 12, height: 12, color: "#00E5FF" }} />
          <span style={{ fontSize: 11, fontWeight: 600, color: "#00E5FF", ...F }}>Max AI Recommendations</span>
        </div>
        <div className="flex items-center gap-2">
          {recs && <button onClick={e => { e.stopPropagation(); fetch(); }}
            className="p-1 rounded" style={{ color: "rgba(0,229,255,0.5)" }}>
            <RefreshCw style={{ width: 10, height: 10 }} />
          </button>}
          {open ? <ChevronDown style={{ width: 13, height: 13, color: "#00E5FF" }} />
                : <ChevronRight style={{ width: 13, height: 13, color: "#00E5FF" }} />}
        </div>
      </button>

      {open && (
        <div style={{ borderTop: "1px solid rgba(0,229,255,0.1)" }}>
          {loading && (
            <div className="flex items-center justify-center gap-2 py-4">
              <Loader2 style={{ width: 14, height: 14, color: "#00E5FF", animation: "spin 1s linear infinite" }} />
              <span style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", ...F }}>Max is analyzing…</span>
            </div>
          )}
          {!loading && recs?.length === 0 && (
            <p style={{ fontSize: 12, color: "rgba(148,185,230,0.35)", padding: "12px", ...F }}>No suitable employees found.</p>
          )}
          {!loading && recs?.map((r, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-2.5"
              style={{ borderTop: i > 0 ? "1px solid rgba(0,229,255,0.06)" : "none" }}>
              <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold"
                style={{ background: "linear-gradient(135deg,#0055cc,#00cfff)", color: "#fff" }}>
                {r.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div className="flex-1 min-w-0">
                <p style={{ fontSize: 12, fontWeight: 600, color: "#E2F0FF", ...F }}>{r.name}</p>
                <p style={{ fontSize: 10, color: "rgba(148,185,230,0.45)", ...F }}>{r.reason}</p>
              </div>
              <span style={{
                fontSize: 9, fontWeight: 700, padding: "2px 7px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.08em",
                background: r.confidence === "high" ? "rgba(74,222,128,0.15)" : r.confidence === "medium" ? "rgba(250,204,21,0.12)" : "rgba(100,116,139,0.1)",
                color: r.confidence === "high" ? "#4ADE80" : r.confidence === "medium" ? "#FACC15" : "#94A3B8",
                ...F
              }}>{r.confidence}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Create Shift Modal ───────────────────────────────────────── */
function CreateShiftModal({ venues, positions, onClose, onSave, saving }) {
  const today = format(new Date(), "yyyy-MM-dd");
  const [form, setForm] = useState({
    date: today, start_time: "09:00", end_time: "17:00",
    position_name: "", location_id: "", location_name: "",
    urgency: "normal", notes: "", hourly_rate: "",
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full md:max-w-lg rounded-t-3xl md:rounded-2xl overflow-hidden flex flex-col max-h-[92vh]"
        style={{ background: "#070F24", border: "1px solid rgba(0,229,255,0.2)" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 shrink-0"
          style={{ borderBottom: "1px solid rgba(0,229,255,0.1)" }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.25)" }}>
              <Plus style={{ width: 16, height: 16, color: "#4ADE80" }} />
            </div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>Post Open Shift</p>
              <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>Employees will be notified to claim</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)" }}>
            <X style={{ width: 14, height: 14 }} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {/* Date + Times */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Date",       key: "date",       type: "date"   },
              { label: "Start Time", key: "start_time", type: "time"   },
              { label: "End Time",   key: "end_time",   type: "time"   },
            ].map(f => (
              <div key={f.key}>
                <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>{f.label}</label>
                <input type={f.type} value={form[f.key]} onChange={e => set(f.key, e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 rounded-xl outline-none text-sm"
                  style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F, colorScheme: "dark" }} />
              </div>
            ))}
          </div>

          {/* Position */}
          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Position</label>
            <input list="pos-list" value={form.position_name} onChange={e => set("position_name", e.target.value)}
              placeholder="e.g. Line Cook, Server…"
              className="mt-1.5 w-full px-3 py-2.5 rounded-xl outline-none text-sm"
              style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }} />
            <datalist id="pos-list">{positions.map(p => <option key={p.id} value={p.name} />)}</datalist>
          </div>

          {/* Location */}
          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Location</label>
            <select value={form.location_id}
              onChange={e => {
                const v = venues.find(v => v.id === e.target.value);
                set("location_id", e.target.value);
                set("location_name", v?.name || "");
              }}
              className="mt-1.5 w-full px-3 py-2.5 rounded-xl outline-none text-sm"
              style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }}>
              <option value="">All Locations</option>
              {venues.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </div>

          {/* Urgency */}
          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Urgency</label>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {Object.entries(URGENCY).map(([k, u]) => (
                <button key={k} onClick={() => set("urgency", k)}
                  className="py-2 rounded-xl text-xs font-semibold transition-all"
                  style={{
                    background: form.urgency === k ? u.bg : "rgba(255,255,255,0.03)",
                    border: `1px solid ${form.urgency === k ? u.border : "rgba(255,255,255,0.06)"}`,
                    color: form.urgency === k ? u.color : "rgba(148,185,230,0.4)",
                    ...F
                  }}>
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          {/* Pay rate + Notes */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Hourly Rate ($)</label>
              <input type="number" value={form.hourly_rate} onChange={e => set("hourly_rate", e.target.value)}
                placeholder="0.00"
                className="mt-1.5 w-full px-3 py-2 rounded-xl outline-none text-sm"
                style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }} />
            </div>
            <div>
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Notes</label>
              <input value={form.notes} onChange={e => set("notes", e.target.value)}
                placeholder="Optional…"
                className="mt-1.5 w-full px-3 py-2 rounded-xl outline-none text-sm"
                style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }} />
            </div>
          </div>
        </div>

        <div className="px-5 py-4 flex gap-3 shrink-0" style={{ borderTop: "1px solid rgba(0,229,255,0.1)" }}>
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-medium"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.6)", ...F }}>
            Cancel
          </button>
          <button onClick={() => onSave(form)} disabled={saving || !form.position_name || !form.date}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40"
            style={{ background: "#4ADE80", color: "#050B1E", ...F }}>
            {saving ? <Loader2 style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 14, height: 14 }} />}
            Post Shift
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Claim Row ─────────────────────────────────────────────────── */
function ClaimRow({ claim, isManager, onApprove, onDeny, approving }) {
  const sc = CLAIM_STATUS[claim.status] || CLAIM_STATUS.pending;
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
      style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
      <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold"
        style={{ background: "linear-gradient(135deg,#0055cc,#00cfff)", color: "#fff" }}>
        {claim.claimer_name?.split(' ').map(n => n[0]).join('').slice(0, 2) || "?"}
      </div>
      <div className="flex-1 min-w-0">
        <p style={{ fontSize: 12, fontWeight: 600, color: "#E2F0FF", ...F }}>{claim.claimer_name}</p>
        <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>
          {claim.created_date ? format(new Date(claim.created_date), "MMM d · h:mm a") : "—"}
        </p>
      </div>
      <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 7px", borderRadius: 4,
        textTransform: "uppercase", letterSpacing: "0.08em", color: sc.color,
        background: `${sc.color}15`, border: `1px solid ${sc.color}30`, ...F }}>
        {sc.label}
      </span>
      {isManager && claim.status === "pending" && (
        <div className="flex gap-1.5">
          <button onClick={() => onApprove(claim)} disabled={approving === claim.id}
            className="w-7 h-7 rounded-lg flex items-center justify-center disabled:opacity-40 transition-opacity hover:opacity-80"
            style={{ background: "rgba(74,222,128,0.15)", border: "1px solid rgba(74,222,128,0.3)" }}>
            {approving === claim.id ? <Loader2 style={{ width: 11, height: 11, color: "#4ADE80", animation: "spin 1s linear infinite" }} />
              : <Check style={{ width: 11, height: 11, color: "#4ADE80" }} />}
          </button>
          <button onClick={() => onDeny(claim)} disabled={approving === claim.id}
            className="w-7 h-7 rounded-lg flex items-center justify-center disabled:opacity-40 transition-opacity hover:opacity-80"
            style={{ background: "rgba(255,77,122,0.1)", border: "1px solid rgba(255,77,122,0.25)" }}>
            <X style={{ width: 11, height: 11, color: "#FF4D7A" }} />
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── Open Shift Card ───────────────────────────────────────────── */
function OpenShiftCard({ shift, claims, isManager, employees, allShifts, onClaim, onFill, onRemove, claiming, approving, onApproveClaim, onDenyClaim }) {
  const [expanded, setExpanded] = useState(false);
  const u = URGENCY[shift.urgency] || URGENCY.normal;
  const myClaims = claims.filter(c => c.shift_id === shift.id);
  const filled = shift.employee_name && shift.employee_name !== "";
  const totalHrs = hrs(shift.start_time, shift.end_time);

  return (
    <div className="rounded-2xl overflow-hidden transition-all"
      style={{ background: "rgba(8,18,42,0.75)", border: `1px solid ${filled ? "rgba(74,222,128,0.2)" : u.border}` }}>

      {/* Header row */}
      <div className="flex items-center gap-3 px-4 py-3 cursor-pointer" onClick={() => setExpanded(e => !e)}>
        {/* Urgency badge + icon */}
        <div className="w-10 h-10 rounded-xl shrink-0 flex flex-col items-center justify-center"
          style={{ background: u.bg, border: `1px solid ${u.border}` }}>
          <Store style={{ width: 15, height: 15, color: u.color }} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", ...F }}>{shift.position_name || "Open Role"}</p>
            <span style={{
              fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.08em",
              background: u.bg, border: `1px solid ${u.border}`, color: u.color, ...F
            }}>{u.label}</span>
            {filled && <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ADE80", textTransform: "uppercase", letterSpacing: "0.08em", ...F }}>Filled</span>}
            {myClaims.filter(c => c.status === "pending").length > 0 && (
              <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, background: "rgba(250,204,21,0.1)", border: "1px solid rgba(250,204,21,0.3)", color: "#FACC15", textTransform: "uppercase", letterSpacing: "0.08em", ...F }}>
                {myClaims.filter(c => c.status === "pending").length} Claims
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-0.5 flex-wrap">
            <span style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>
              <Clock style={{ width: 10, height: 10, display: "inline", marginRight: 3 }} />
              {fmtDate(shift.date)} · {fmtT(shift.start_time)}–{fmtT(shift.end_time)} ({totalHrs.toFixed(1)}h)
            </span>
            {shift.location_name && (
              <span style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>
                <MapPin style={{ width: 10, height: 10, display: "inline", marginRight: 3 }} />
                {shift.location_name}
              </span>
            )}
            {shift.hourly_rate > 0 && (
              <span style={{ fontSize: 11, color: "#4ADE80", fontWeight: 600, ...F }}>${shift.hourly_rate}/hr</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Claim button (employees) */}
          {!isManager && !filled && (
            <button onClick={e => { e.stopPropagation(); onClaim(shift); }} disabled={claiming === shift.id}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold disabled:opacity-40 transition-opacity hover:opacity-80"
              style={{ background: "#4ADE80", color: "#050B1E", ...F }}>
              {claiming === shift.id ? <Loader2 style={{ width: 11, height: 11, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 11, height: 11 }} />}
              Claim
            </button>
          )}
          {/* Manager fill / remove */}
          {isManager && !filled && (
            <button onClick={e => { e.stopPropagation(); onFill(shift); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-opacity hover:opacity-80"
              style={{ background: "rgba(0,229,255,0.1)", border: "1px solid rgba(0,229,255,0.2)", color: "#00E5FF", ...F }}>
              <Users style={{ width: 11, height: 11 }} /> Assign
            </button>
          )}
          {isManager && (
            <button onClick={e => { e.stopPropagation(); onRemove(shift); }}
              className="w-7 h-7 flex items-center justify-center rounded-lg transition-opacity hover:opacity-70"
              style={{ color: "rgba(148,185,230,0.3)", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
              <X style={{ width: 12, height: 12 }} />
            </button>
          )}
          <ChevronDown style={{ width: 14, height: 14, color: "rgba(148,185,230,0.3)", transform: expanded ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 space-y-3" style={{ borderTop: "1px solid rgba(0,229,255,0.06)" }}>
          {shift.notes && (
            <div className="mt-3 px-3 py-2 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
              <p style={{ fontSize: 11, color: "rgba(148,185,230,0.55)", ...F }}>"{shift.notes}"</p>
            </div>
          )}

          {/* Claims list */}
          {myClaims.length > 0 && (
            <div>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8, ...F }}>
                Claims ({myClaims.length})
              </p>
              <div className="space-y-2">
                {myClaims.map(c => (
                  <ClaimRow key={c.id} claim={c} isManager={isManager} onApprove={onApproveClaim} onDeny={onDenyClaim} approving={approving} />
                ))}
              </div>
            </div>
          )}

          {/* Max recs (managers only) */}
          {isManager && !filled && (
            <MaxRecs shift={shift} employees={employees} allShifts={allShifts} />
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Assign Modal (manager picks employee directly) ──────────── */
function AssignModal({ shift, employees, onClose, onAssign, saving }) {
  const [selected, setSelected] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-sm rounded-2xl overflow-hidden"
        style={{ background: "#070F24", border: "1px solid rgba(0,229,255,0.2)" }}>
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid rgba(0,229,255,0.1)" }}>
          <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>Assign Employee</p>
          <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.4)" }}>
            <X style={{ width: 13, height: 13 }} />
          </button>
        </div>
        <div className="px-5 py-4 space-y-2 max-h-72 overflow-y-auto">
          {employees.map(e => {
            const name = e.display_name || `${e.first_name} ${e.last_name}`;
            return (
              <button key={e.id} onClick={() => setSelected(name)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all"
                style={{
                  background: selected === name ? "rgba(0,229,255,0.1)" : "rgba(255,255,255,0.02)",
                  border: `1px solid ${selected === name ? "rgba(0,229,255,0.3)" : "rgba(255,255,255,0.05)"}`,
                }}>
                <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold"
                  style={{ background: "linear-gradient(135deg,#0055cc,#00cfff)", color: "#fff" }}>
                  {name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <span style={{ fontSize: 12, fontWeight: selected === name ? 600 : 400, color: selected === name ? "#E2F0FF" : "rgba(148,185,230,0.7)", ...F }}>{name}</span>
                {selected === name && <Check style={{ width: 13, height: 13, color: "#00E5FF", marginLeft: "auto" }} />}
              </button>
            );
          })}
        </div>
        <div className="px-5 py-4 flex gap-3" style={{ borderTop: "1px solid rgba(0,229,255,0.1)" }}>
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)", ...F }}>Cancel</button>
          <button onClick={() => selected && onAssign(selected)} disabled={!selected || saving}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold disabled:opacity-40 flex items-center justify-center gap-2"
            style={{ background: "#00E5FF", color: "#050B1E", ...F }}>
            {saving ? <Loader2 style={{ width: 13, height: 13, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 13, height: 13 }} />}
            Assign
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Real-time notification toast ────────────────────────────── */
function useOpenShiftNotifications(shifts) {
  const prevIdsRef = useState(() => new Set())[0];
  useEffect(() => {
    if (!shifts?.length) return;
    const newShifts = shifts.filter(s => !prevIdsRef.has(s.id));
    if (prevIdsRef.size > 0 && newShifts.length > 0) {
      newShifts.forEach(s => toast(`🟢 New open shift: ${s.position_name} on ${fmtDate(s.date)}`, {
        description: `${fmtT(s.start_time)}–${fmtT(s.end_time)} · ${s.location_name || "All Locations"}`,
      }));
    }
    shifts.forEach(s => prevIdsRef.add(s.id));
  }, [shifts]);
}

/* ─── Main ─────────────────────────────────────────────────────── */
export default function OpenShifts() {
  const qc = useQueryClient();
  const { isManager, userName } = useRole();
  const [showCreate, setShowCreate] = useState(false);
  const [assignTarget, setAssignTarget] = useState(null);
  const [claiming, setClaiming] = useState(null);
  const [approving, setApproving] = useState(null);
  const [urgencyFilter, setUrgencyFilter] = useState("all");

  const { data: openShifts = [] } = useQuery({
    queryKey: ["open-shifts"],
    queryFn: () => base44.entities.ScheduleShift.filter({ is_open_shift: true }),
    refetchInterval: 30000,
    staleTime: 1000 * 30,
  });
  const { data: swapRequests = [] } = useQuery({
    queryKey: ["open-shift-claims"],
    queryFn: () => base44.entities.ShiftSwapRequest.filter({ swap_type: "claim" }),
    refetchInterval: 30000,
    staleTime: 1000 * 30,
  });
  const { data: employees = [] } = useQuery({
    queryKey: ["employees-active"],
    queryFn: () => base44.entities.Employee.filter({ status: "active" }),
    staleTime: 1000 * 60 * 5,
  });
  const { data: allShifts = [] } = useQuery({
    queryKey: ["shifts-ref"],
    queryFn: () => base44.entities.ScheduleShift.list("-date", 100),
    staleTime: 1000 * 60 * 5,
  });
  const { data: venues = [] } = useQuery({
    queryKey: ["venues"],
    queryFn: () => base44.entities.Venue.list(),
  });
  const { data: positions = [] } = useQuery({
    queryKey: ["positions"],
    queryFn: () => base44.entities.Position.list(),
  });

  useOpenShiftNotifications(openShifts);

  const createShift = useMutation({
    mutationFn: d => base44.entities.ScheduleShift.create(d),
    onSuccess: async (newShift) => {
      qc.invalidateQueries({ queryKey: ["open-shifts"] });
      setShowCreate(false);
      toast.success("Open shift posted — employees will be notified.");
      // Broadcast notification to all employees
      await Promise.allSettled(employees.map(e =>
        base44.entities.Notification.create({
          recipient_id: e.user_id || e.id,
          recipient_name: e.display_name || `${e.first_name} ${e.last_name}`,
          type: "schedule_change",
          priority: newShift.urgency === "critical" ? "urgent" : newShift.urgency === "high" ? "high" : "normal",
          title: `New Open Shift: ${newShift.position_name}`,
          body: `${fmtDate(newShift.date)} · ${fmtT(newShift.start_time)}–${fmtT(newShift.end_time)}${newShift.location_name ? ` at ${newShift.location_name}` : ""}`,
          action_url: "/scheduling",
          action_label: "View & Claim",
          related_entity_type: "ScheduleShift",
          related_entity_id: newShift.id,
        })
      ));
    },
  });

  const updateShift = useMutation({
    mutationFn: ({ id, data }) => base44.entities.ScheduleShift.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["open-shifts"] }),
  });

  const createClaim = useMutation({
    mutationFn: d => base44.entities.ShiftSwapRequest.create(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["open-shift-claims"] });
      toast.success("Claim submitted — waiting for manager approval.");
    },
  });

  const updateClaim = useMutation({
    mutationFn: ({ id, data }) => base44.entities.ShiftSwapRequest.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["open-shift-claims"] }),
  });

  async function handleCreate(form) {
    await createShift.mutateAsync({
      ...form,
      is_open_shift: true,
      status: "published",
      hourly_rate: form.hourly_rate ? parseFloat(form.hourly_rate) : null,
      week_start: form.date,
    });
  }

  async function handleClaim(shift) {
    setClaiming(shift.id);
    await createClaim.mutateAsync({
      requesting_employee_name: userName,
      requesting_employee_id: userName,
      shift_id: shift.id,
      shift_date: shift.date,
      shift_start: shift.start_time,
      shift_end: shift.end_time,
      role: shift.position_name,
      swap_type: "claim",
      reason: "Claiming open shift",
      status: "pending",
      claimer_name: userName,
    });
    // Notify managers
    await base44.entities.Notification.create({
      recipient_id: "manager",
      type: "approval_needed",
      priority: "high",
      title: `${userName} claimed a shift`,
      body: `${shift.position_name} · ${fmtDate(shift.date)} ${fmtT(shift.start_time)}–${fmtT(shift.end_time)}`,
      action_url: "/scheduling",
      action_label: "Review Claim",
    }).catch(() => {});
    setClaiming(null);
  }

  async function handleAssign(employeeName) {
    if (!assignTarget) return;
    await updateShift.mutateAsync({ id: assignTarget.id, data: {
      ...assignTarget,
      employee_name: employeeName,
      is_open_shift: false,
      status: "published",
    }});
    setAssignTarget(null);
    toast.success(`Shift assigned to ${employeeName}`);
  }

  async function handleApproveClaim(claim) {
    setApproving(claim.id);
    const shift = openShifts.find(s => s.id === claim.shift_id);
    await updateClaim.mutateAsync({ id: claim.id, data: { ...claim, status: "approved" }});
    if (shift) await updateShift.mutateAsync({ id: shift.id, data: { ...shift, employee_name: claim.claimer_name, is_open_shift: false, status: "published" }});
    toast.success(`Claim approved — shift assigned to ${claim.claimer_name}`);
    setApproving(null);
  }

  async function handleDenyClaim(claim) {
    setApproving(claim.id);
    await updateClaim.mutateAsync({ id: claim.id, data: { ...claim, status: "denied" }});
    toast.success("Claim denied");
    setApproving(null);
  }

  async function handleRemove(shift) {
    await updateShift.mutateAsync({ id: shift.id, data: { ...shift, status: "cancelled" }});
    toast.success("Open shift removed");
  }

  const today = format(new Date(), "yyyy-MM-dd");
  const filteredShifts = useMemo(() => {
    const upcoming = openShifts.filter(s => s.status !== "cancelled" && (!s.date || s.date >= today));
    if (urgencyFilter === "all") return upcoming;
    return upcoming.filter(s => s.urgency === urgencyFilter);
  }, [openShifts, urgencyFilter, today]);

  const stats = [
    { label: "Open",    value: filteredShifts.filter(s => !s.employee_name).length, color: "#4ADE80" },
    { label: "Claimed", value: swapRequests.filter(c => c.status === "pending").length, color: "#FACC15" },
    { label: "Filled",  value: openShifts.filter(s => s.employee_name && s.status !== "cancelled").length, color: "#38BDF8" },
    { label: "Critical",value: filteredShifts.filter(s => s.urgency === "critical" && !s.employee_name).length, color: "#FF4D7A" },
  ];

  return (
    <div className="space-y-4" style={{ ...F }}>
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "#E2F0FF", ...F }}>Open Shifts</h2>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", marginTop: 2, ...F }}>
            {filteredShifts.filter(s => !s.employee_name).length} available · {swapRequests.filter(c => c.status === "pending").length} pending claims
          </p>
        </div>
        {isManager && (
          <button onClick={() => setShowCreate(true)}
            className="ml-auto flex items-center gap-2 px-4 rounded-xl text-sm font-bold transition-opacity hover:opacity-90"
            style={{ background: "#4ADE80", color: "#050B1E", height: 40, ...F }}>
            <Plus style={{ width: 14, height: 14 }} /> Post Shift
          </button>
        )}
      </div>

      {/* Compact urgency filter + stat chips on one row */}
      <div className="flex items-center gap-2 flex-wrap">
        {["all", "critical", "high", "normal", "low"].map(f => {
          const u = URGENCY[f] || { color: "#94A3B8", bg: "rgba(100,116,139,0.1)", border: "rgba(100,116,139,0.2)" };
          const count = f === "all" ? filteredShifts.length : filteredShifts.filter(s => s.urgency === f && !s.employee_name).length;
          return (
            <button key={f} onClick={() => setUrgencyFilter(f)}
              className="flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold transition-all"
              style={{
                height: 32,
                background: urgencyFilter === f ? u.bg : "rgba(255,255,255,0.03)",
                border: `1px solid ${urgencyFilter === f ? u.border : "rgba(255,255,255,0.06)"}`,
                color: urgencyFilter === f ? u.color : "rgba(148,185,230,0.4)",
                ...F
              }}>
              {f === "all" ? "All" : URGENCY[f]?.label}
              {count > 0 && <span style={{ fontSize: 10, opacity: 0.75 }}>({count})</span>}
            </button>
          );
        })}
      </div>

      {/* Shift list */}
      <div className="space-y-2">
        {filteredShifts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 rounded-3xl"
            style={{ background: "rgba(14,23,45,0.4)", border: "1px solid rgba(74,222,128,0.08)" }}>
            <Store style={{ width: 32, height: 32, color: "rgba(74,222,128,0.2)", marginBottom: 10 }} />
            <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>No open shifts right now</p>
            {isManager && <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", marginTop: 4, ...F }}>Post a shift above to get started.</p>}
          </div>
        ) : filteredShifts.map(shift => (
          <OpenShiftCard
            key={shift.id}
            shift={shift}
            claims={swapRequests}
            isManager={isManager}
            employees={employees}
            allShifts={allShifts}
            onClaim={handleClaim}
            onFill={setAssignTarget}
            onRemove={handleRemove}
            claiming={claiming}
            approving={approving}
            onApproveClaim={handleApproveClaim}
            onDenyClaim={handleDenyClaim}
          />
        ))}
      </div>

      {showCreate && (
        <CreateShiftModal
          venues={venues}
          positions={positions}
          onClose={() => setShowCreate(false)}
          onSave={handleCreate}
          saving={createShift.isPending}
        />
      )}

      {assignTarget && (
        <AssignModal
          shift={assignTarget}
          employees={employees}
          onClose={() => setAssignTarget(null)}
          onAssign={handleAssign}
          saving={updateShift.isPending}
        />
      )}
    </div>
  );
}