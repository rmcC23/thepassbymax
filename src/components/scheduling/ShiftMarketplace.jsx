/**
 * ShiftMarketplace — Employee give-away, request, swap, claim.
 *                    Manager approve, monitor, Max AI recommendations.
 */
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, addDays } from "date-fns";
import { toast } from "sonner";
import {
  Store, Gift, ArrowLeftRight, Search, Plus, Check, X,
  Clock, Users, Zap, AlertTriangle, Loader2, ChevronRight,
  Bell, Eye, Filter, RefreshCw, Star
} from "lucide-react";
import { useRole } from "@/hooks/useRole";

const F = { fontFamily: "Inter, sans-serif" };

function hrs(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
}
function fmtT(t) { return t?.slice(0, 5) || "—"; }
function fmtDate(d) { if (!d) return "—"; try { return format(new Date(d + "T00:00:00"), "EEE, MMM d"); } catch { return d; } }

const STATUS_COLORS = {
  pending_cover:    { bg: "rgba(251,146,60,0.12)",  border: "rgba(251,146,60,0.3)",  text: "#FB923C",  label: "Seeking Cover" },
  pending_approval: { bg: "rgba(250,204,21,0.10)",  border: "rgba(250,204,21,0.3)",  text: "#FACC15",  label: "Pending Approval" },
  approved:         { bg: "rgba(74,222,128,0.10)",  border: "rgba(74,222,128,0.3)",  text: "#4ADE80",  label: "Approved" },
  denied:           { bg: "rgba(255,77,122,0.10)",  border: "rgba(255,77,122,0.3)",  text: "#FF4D7A",  label: "Denied" },
  cancelled:        { bg: "rgba(100,116,139,0.1)",  border: "rgba(100,116,139,0.3)", text: "#94A3B8",  label: "Cancelled" },
};

const TABS = [
  { id: "available",  label: "Open Shifts", icon: Store },
  { id: "requested",  label: "My Requests", icon: Gift  },
  { id: "approvals",  label: "Approvals",   icon: Bell  },
  { id: "activity",   label: "Activity",    icon: Eye   },
];

/* ─── Max AI Recommendations ───────────────────────────────────── */
function MaxRecommendations({ swap, employees, shifts, onSuggest }) {
  const [loading, setLoading] = useState(false);
  const [recs, setRecs] = useState(null);

  async function getRecs() {
    setLoading(true);
    setRecs(null);
    const empContext = employees.map(e => ({
      name: e.display_name || `${e.first_name} ${e.last_name}`,
      role: e.position_ids?.[0] || "Team Member",
      maxHours: e.max_hours_per_week || 40,
    }));
    const shiftContext = shifts.filter(s => s.date === swap.shift_date).map(s => ({
      employee: s.employee_name, time: `${fmtT(s.start_time)}–${fmtT(s.end_time)}`
    }));
    const prompt = `You are a restaurant scheduling AI. A shift needs coverage.

Shift: ${swap.shift_date} ${fmtT(swap.shift_start)}–${fmtT(swap.shift_end)} (${hrs(swap.shift_start, swap.shift_end).toFixed(1)}h)
Originally for: ${swap.requesting_employee_name}
Role needed: ${swap.role || "Any"}
Reason given: ${swap.reason || "None provided"}

Available employees: ${JSON.stringify(empContext)}
Already working that day: ${JSON.stringify(shiftContext)}

Recommend the 3 best qualified employees to cover this shift. Consider:
- Don't recommend employees already working that day
- Prefer employees with matching role/experience
- Consider overtime risk (close to 40h/week)
- Brief reason for each pick

Return JSON:
{ "recommendations": [{ "name": "...", "reason": "...", "confidence": "high|medium|low" }] }`;

    const res = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: { recommendations: { type: "array", items: { type: "object" } } }
      }
    });
    setRecs(res?.recommendations || []);
    setLoading(false);
  }

  return (
    <div className="mt-2 rounded-xl overflow-hidden" style={{ border: "1px solid rgba(0,229,255,0.15)" }}>
      <div className="flex items-center justify-between px-3 py-2"
        style={{ background: "rgba(0,229,255,0.06)", borderBottom: recs ? "1px solid rgba(0,229,255,0.1)" : "none" }}>
        <div className="flex items-center gap-2">
          <Zap style={{ width: 12, height: 12, color: "#00E5FF" }} />
          <span style={{ fontSize: 11, fontWeight: 600, color: "#00E5FF", ...F }}>Max Recommendations</span>
        </div>
        <button onClick={getRecs} disabled={loading}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs transition-opacity hover:opacity-80"
          style={{ background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.25)", color: "#00E5FF", ...F }}>
          {loading ? <Loader2 style={{ width: 11, height: 11, animation: "spin 1s linear infinite" }} /> : <Zap style={{ width: 11, height: 11 }} />}
          {recs ? "Refresh" : "Get Recs"}
        </button>
      </div>
      {recs && (
        <div className="divide-y" style={{ divideColor: "rgba(0,229,255,0.06)" }}>
          {recs.length === 0 && (
            <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", padding: "10px 12px", ...F }}>No suitable employees found.</p>
          )}
          {recs.map((r, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-2">
              <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold"
                style={{ background: "linear-gradient(135deg,#0066ff,#00cfff)", color: "#fff" }}>
                {r.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div className="flex-1 min-w-0">
                <p style={{ fontSize: 12, fontWeight: 600, color: "#E2F0FF", ...F }}>{r.name}</p>
                <p style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", ...F }}>{r.reason}</p>
              </div>
              <div className="flex items-center gap-2">
                <span style={{
                  fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.08em",
                  background: r.confidence === "high" ? "rgba(74,222,128,0.15)" : r.confidence === "medium" ? "rgba(250,204,21,0.12)" : "rgba(100,116,139,0.1)",
                  color: r.confidence === "high" ? "#4ADE80" : r.confidence === "medium" ? "#FACC15" : "#94A3B8",
                  ...F
                }}>{r.confidence}</span>
                <button onClick={() => onSuggest?.(r.name)}
                  className="text-xs px-2 py-1 rounded-lg transition-opacity hover:opacity-80"
                  style={{ background: "rgba(0,229,255,0.1)", border: "1px solid rgba(0,229,255,0.2)", color: "#00E5FF", ...F }}>
                  Assign
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Give Away / Request Shift Modal ──────────────────────────── */
function PostShiftModal({ mode, myShifts, employees, onClose, onSubmit, submitting }) {
  const [selectedShift, setSelectedShift] = useState(null);
  const [targetEmployee, setTargetEmployee] = useState("");
  const [reason, setReason] = useState("");
  const empNames = employees.map(e => e.display_name || `${e.first_name} ${e.last_name}`);

  const isGiveAway = mode === "give_away";
  const isSwap = mode === "swap";
  const isRequest = mode === "request";

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full md:max-w-lg rounded-t-3xl md:rounded-2xl overflow-hidden flex flex-col max-h-[90vh]"
        style={{ background: "#070F24", border: "1px solid rgba(0,229,255,0.2)" }}>

        <div className="flex items-center justify-between px-5 py-4 shrink-0"
          style={{ borderBottom: "1px solid rgba(0,229,255,0.1)" }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: isGiveAway ? "rgba(251,146,60,0.15)" : isSwap ? "rgba(56,189,248,0.15)" : "rgba(74,222,128,0.15)" }}>
              {isGiveAway ? <Gift style={{ width: 16, height: 16, color: "#FB923C" }} />
               : isSwap ? <ArrowLeftRight style={{ width: 16, height: 16, color: "#38BDF8" }} />
               : <Plus style={{ width: 16, height: 16, color: "#4ADE80" }} />}
            </div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>
                {isGiveAway ? "Give Away Shift" : isSwap ? "Swap Shift" : "Request Additional Shift"}
              </p>
              <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>
                {isGiveAway ? "Post your shift for someone to cover" : isSwap ? "Swap your shift with a colleague" : "Request an extra shift"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)" }}>
            <X style={{ width: 14, height: 14 }} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {/* Select shift */}
          {!isRequest && (
            <div>
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>
                {isSwap ? "Your Shift to Swap" : "Shift to Give Away"}
              </label>
              {myShifts.length === 0 ? (
                <p style={{ fontSize: 12, color: "rgba(148,185,230,0.3)", marginTop: 8, ...F }}>No upcoming shifts found.</p>
              ) : (
                <div className="mt-2 space-y-2">
                  {myShifts.map(s => (
                    <button key={s.id} onClick={() => setSelectedShift(s)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all"
                      style={{
                        background: selectedShift?.id === s.id ? "rgba(0,229,255,0.1)" : "rgba(255,255,255,0.03)",
                        border: `1px solid ${selectedShift?.id === s.id ? "rgba(0,229,255,0.4)" : "rgba(255,255,255,0.06)"}`,
                      }}>
                      <div className="flex-1">
                        <p style={{ fontSize: 12, fontWeight: 600, color: "#E2F0FF", ...F }}>{fmtDate(s.date)}</p>
                        <p style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>{fmtT(s.start_time)}–{fmtT(s.end_time)} · {s.role || "Team Member"}</p>
                      </div>
                      {selectedShift?.id === s.id && <Check style={{ width: 14, height: 14, color: "#00E5FF" }} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Target employee (for swaps) */}
          {isSwap && (
            <div>
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Swap With (optional)</label>
              <input list="emp-swap-list" value={targetEmployee} onChange={e => setTargetEmployee(e.target.value)}
                placeholder="Leave blank to post as open swap…"
                className="mt-2 w-full px-3 py-2.5 rounded-xl outline-none text-sm"
                style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }} />
              <datalist id="emp-swap-list">{empNames.map(n => <option key={n} value={n} />)}</datalist>
            </div>
          )}

          {/* Reason */}
          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Reason / Notes</label>
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3}
              placeholder={isRequest ? "What shift are you looking for and why?" : "Why are you giving away this shift?"}
              className="mt-2 w-full px-3 py-2.5 rounded-xl outline-none text-sm resize-none"
              style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }} />
          </div>
        </div>

        <div className="px-5 py-4 flex gap-3 shrink-0" style={{ borderTop: "1px solid rgba(0,229,255,0.1)" }}>
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-medium"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.6)", ...F }}>
            Cancel
          </button>
          <button
            onClick={() => onSubmit({ mode, shift: selectedShift, targetEmployee, reason })}
            disabled={submitting || (!isRequest && !selectedShift)}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40"
            style={{ background: "#00E5FF", color: "#050B1E", ...F }}>
            {submitting ? <Loader2 style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 14, height: 14 }} />}
            Submit
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Swap Card ─────────────────────────────────────────────────── */
function SwapCard({ swap, isManager, userName, employees, allShifts, onApprove, onDeny, onClaim, onCancel, approving }) {
  const [expanded, setExpanded] = useState(false);
  const sc = STATUS_COLORS[swap.status] || STATUS_COLORS.pending_cover;

  return (
    <div className="rounded-2xl overflow-hidden transition-all"
      style={{ background: "rgba(8,18,42,0.75)", border: `1px solid ${sc.border}22` }}>
      <div className="flex items-center gap-3 px-4 py-3 cursor-pointer" onClick={() => setExpanded(e => !e)}>
        {/* Type icon */}
        <div className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center"
          style={{ background: sc.bg, border: `1px solid ${sc.border}` }}>
          {swap.swap_type === "swap" ? <ArrowLeftRight style={{ width: 15, height: 15, color: sc.text }} />
           : swap.swap_type === "claim" ? <Search style={{ width: 15, height: 15, color: sc.text }} />
           : <Gift style={{ width: 15, height: 15, color: sc.text }} />}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", ...F }}>{swap.requesting_employee_name}</p>
            <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase",
              background: sc.bg, border: `1px solid ${sc.border}`, color: sc.text, letterSpacing: "0.08em", ...F }}>
              {sc.label}
            </span>
          </div>
          <p style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>
            {swap.swap_type === "request" ? "Requesting additional shift" : swap.swap_type === "claim" ? "Claiming open shift" : `${swap.swap_type === "swap" ? "Swapping" : "Giving away"} shift`}
            {" · "}{fmtDate(swap.shift_date)} {fmtT(swap.shift_start)}–{fmtT(swap.shift_end)}
          </p>
        </div>

        <ChevronRight style={{ width: 15, height: 15, color: "rgba(148,185,230,0.3)", transform: expanded ? "rotate(90deg)" : "none", transition: "transform 0.2s", flexShrink: 0 }} />
      </div>

      {expanded && (
        <div className="px-4 pb-4 space-y-3" style={{ borderTop: "1px solid rgba(0,229,255,0.06)" }}>
          <div className="pt-3 grid grid-cols-2 gap-2">
            {[
              { label: "Date", value: fmtDate(swap.shift_date) },
              { label: "Time", value: `${fmtT(swap.shift_start)}–${fmtT(swap.shift_end)}` },
              { label: "Cover", value: swap.covering_employee_name || "Open" },
              { label: "Created", value: swap.created_date ? format(new Date(swap.created_date), "MMM d") : "—" },
            ].map(f => (
              <div key={f.label}>
                <p style={{ fontSize: 9, color: "rgba(148,185,230,0.35)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>{f.label}</p>
                <p style={{ fontSize: 12, color: "#E2F0FF", fontWeight: 600, ...F }}>{f.value}</p>
              </div>
            ))}
          </div>

          {swap.reason && (
            <div className="px-3 py-2 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
              <p style={{ fontSize: 11, color: "rgba(148,185,230,0.6)", ...F }}>"{swap.reason}"</p>
            </div>
          )}

          {/* Max recs for managers */}
          {isManager && swap.status === "pending_cover" && (
            <MaxRecommendations
              swap={swap}
              employees={employees}
              shifts={allShifts}
              onSuggest={(name) => onApprove?.(swap, name)}
            />
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-2 pt-1">
            {/* Employee claim open shifts */}
            {!isManager && swap.status === "pending_cover" && swap.covering_employee_name !== userName && swap.requesting_employee_name !== userName && (
              <button onClick={() => onClaim(swap)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                style={{ background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ADE80", ...F }}>
                <Check style={{ width: 11, height: 11 }} /> Claim This Shift
              </button>
            )}
            {/* Manager approve */}
            {isManager && (swap.status === "pending_cover" || swap.status === "pending_approval") && (
              <>
                <button onClick={() => onApprove(swap)} disabled={approving === swap.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold disabled:opacity-40"
                  style={{ background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ADE80", ...F }}>
                  {approving === swap.id ? <Loader2 style={{ width: 11, height: 11, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 11, height: 11 }} />}
                  Approve
                </button>
                <button onClick={() => onDeny(swap)} disabled={approving === swap.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                  style={{ background: "rgba(255,77,122,0.1)", border: "1px solid rgba(255,77,122,0.3)", color: "#FF4D7A", ...F }}>
                  <X style={{ width: 11, height: 11 }} /> Deny
                </button>
              </>
            )}
            {/* Cancel own request */}
            {!isManager && (swap.status === "pending_cover" || swap.status === "pending_approval") && (
              <button onClick={() => onCancel(swap)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                style={{ background: "rgba(100,116,139,0.1)", border: "1px solid rgba(100,116,139,0.2)", color: "#94A3B8", ...F }}>
                <X style={{ width: 11, height: 11 }} /> Cancel
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Open Shifts (published with no employee) ──────────────────── */
function OpenShiftCard({ shift, onClaim, claiming }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-2xl"
      style={{ background: "rgba(8,18,42,0.75)", border: "1px solid rgba(74,222,128,0.2)" }}>
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.25)" }}>
        <Store style={{ width: 15, height: 15, color: "#4ADE80" }} />
      </div>
      <div className="flex-1 min-w-0">
        <p style={{ fontSize: 12, fontWeight: 700, color: "#4ADE80", ...F }}>Open Shift</p>
        <p style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>{fmtDate(shift.date)} · {fmtT(shift.start_time)}–{fmtT(shift.end_time)} · {shift.position_name || shift.role || "Any"}</p>
        <p style={{ fontSize: 10, color: "rgba(148,185,230,0.35)", ...F }}>{hrs(shift.start_time, shift.end_time).toFixed(1)}h</p>
      </div>
      <button onClick={() => onClaim(shift)} disabled={claiming === shift.id}
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shrink-0 transition-opacity hover:opacity-80 disabled:opacity-40"
        style={{ background: "#4ADE80", color: "#050B1E", ...F }}>
        {claiming === shift.id ? <Loader2 style={{ width: 12, height: 12, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 12, height: 12 }} />}
        Claim
      </button>
    </div>
  );
}

/* ─── Main ─────────────────────────────────────────────────────── */
export default function ShiftMarketplace() {
  const qc = useQueryClient();
  const { isManager, userName } = useRole();
  const [activeTab, setActiveTab] = useState(() =>
    // Managers land on Approvals if there are pending items; employees see Available
    typeof window !== "undefined" ? "available" : "available"
  );
  const [postMode, setPostMode] = useState(null); // "give_away"|"swap"|"request"
  const [approving, setApproving] = useState(null);
  const [claiming, setClaiming] = useState(null);
  const [filter, setFilter] = useState("all");

  // Fetch data
  const { data: swapRequests = [] } = useQuery({
    queryKey: ["swap-requests"],
    queryFn: () => base44.entities.ShiftSwapRequest.list("-created_date"),
    staleTime: 1000 * 60 * 2,
  });
  const { data: allShifts = [] } = useQuery({
    queryKey: ["shifts-marketplace"],
    queryFn: () => base44.entities.ScheduleShift.filter({ status: "published" }),
    staleTime: 1000 * 60 * 5,
  });
  const { data: employees = [] } = useQuery({
    queryKey: ["employees-active"],
    queryFn: () => base44.entities.Employee.filter({ status: "active" }),
    staleTime: 1000 * 60 * 5,
  });

  const createSwap = useMutation({
    mutationFn: (d) => base44.entities.ShiftSwapRequest.create(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["swap-requests"] });
      setPostMode(null);
      toast.success("Request submitted — manager will review shortly.");
    },
  });
  const updateSwap = useMutation({
    mutationFn: ({ id, data }) => base44.entities.ShiftSwapRequest.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["swap-requests"] }),
  });

  // Data slices
  const myShifts = useMemo(() =>
    allShifts.filter(s => s.employee_name === userName && s.status !== "cancelled" && s.date >= format(new Date(), "yyyy-MM-dd")),
    [allShifts, userName]
  );
  const openShifts = useMemo(() =>
    allShifts.filter(s => (s.is_open_shift || !s.employee_name) && s.status === "published" && s.date >= format(new Date(), "yyyy-MM-dd")),
    [allShifts]
  );
  const pendingApprovals = useMemo(() =>
    swapRequests.filter(s => s.status === "pending_approval" || s.status === "pending_cover"),
    [swapRequests]
  );
  const myRequests = useMemo(() =>
    isManager ? swapRequests : swapRequests.filter(s => s.requesting_employee_name === userName || s.covering_employee_name === userName),
    [swapRequests, isManager, userName]
  );
  const filteredRequests = useMemo(() => {
    if (filter === "all") return myRequests;
    return myRequests.filter(s => s.swap_type === filter || s.status === filter);
  }, [myRequests, filter]);

  // Stats
  const stats = [
    { label: "Open Shifts",    value: openShifts.length,         color: "#4ADE80" },
    { label: "Pending Review", value: pendingApprovals.length,   color: "#FACC15" },
    { label: "My Requests",    value: myRequests.filter(s => s.requesting_employee_name === userName).length, color: "#38BDF8" },
    { label: "Approved",       value: swapRequests.filter(s => s.status === "approved").length, color: "#A78BFA" },
  ];

  // Actions
  async function handleSubmit({ mode, shift, targetEmployee, reason }) {
    if (mode === "request") {
      await createSwap.mutateAsync({
        requesting_employee_name: userName,
        requesting_employee_id: userName,
        shift_id: "request",
        shift_date: format(new Date(), "yyyy-MM-dd"),
        shift_start: "09:00",
        shift_end: "17:00",
        swap_type: "request",
        reason,
        status: "pending_approval",
      });
      return;
    }
    if (!shift) return;
    await createSwap.mutateAsync({
      requesting_employee_name: userName,
      requesting_employee_id: userName,
      shift_id: shift.id,
      shift_date: shift.date,
      shift_start: shift.start_time,
      shift_end: shift.end_time,
      role: shift.role,
      covering_employee_name: targetEmployee || null,
      swap_type: mode,
      reason,
      status: targetEmployee ? "pending_approval" : "pending_cover",
    });
  }

  async function handleApprove(swap, suggestedCover) {
    setApproving(swap.id);
    await updateSwap.mutateAsync({ id: swap.id, data: {
      ...swap,
      status: "approved",
      reviewed_by_name: userName,
      reviewed_at: new Date().toISOString(),
      covering_employee_name: suggestedCover || swap.covering_employee_name,
    }});
    toast.success("Swap approved");
    setApproving(null);
  }
  async function handleDeny(swap) {
    setApproving(swap.id);
    await updateSwap.mutateAsync({ id: swap.id, data: { ...swap, status: "denied", reviewed_by_name: userName, reviewed_at: new Date().toISOString() }});
    toast.success("Request denied");
    setApproving(null);
  }
  async function handleCancel(swap) {
    await updateSwap.mutateAsync({ id: swap.id, data: { ...swap, status: "cancelled" }});
    toast.success("Request cancelled");
  }
  async function handleClaim(shift) {
    setClaiming(shift.id);
    await createSwap.mutateAsync({
      requesting_employee_name: userName,
      requesting_employee_id: userName,
      shift_id: shift.id,
      shift_date: shift.date,
      shift_start: shift.start_time,
      shift_end: shift.end_time,
      role: shift.role,
      swap_type: "claim",
      reason: "Claiming open shift",
      status: "pending_approval",
    });
    setClaiming(null);
    toast.success("Claim submitted for manager approval");
  }

  return (
    <div className="space-y-4" style={{ ...F }}>
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "#E2F0FF", ...F }}>Shift Board</h2>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", ...F, marginTop: 2 }}>
            {openShifts.length > 0
              ? <span style={{ color: "#4ADE80", fontWeight: 600 }}>{openShifts.length} open</span>
              : "No open shifts"}
            {pendingApprovals.length > 0 && <> · <span style={{ color: "#FACC15", fontWeight: 600 }}>{pendingApprovals.length} need review</span></>}
          </p>
        </div>
        {!isManager && (
          <div className="flex flex-wrap gap-2 ml-auto">
            {[
              { mode: "give_away", label: "Give Away", icon: Gift,          color: "#FB923C" },
              { mode: "swap",      label: "Swap",       icon: ArrowLeftRight, color: "#38BDF8" },
              { mode: "request",   label: "Request",    icon: Plus,           color: "#4ADE80" },
            ].map(b => (
              <button key={b.mode} onClick={() => setPostMode(b.mode)}
                className="flex items-center gap-2 px-3 rounded-xl text-xs font-semibold transition-all hover:opacity-90"
                style={{ height: 36, background: `${b.color}12`, border: `1px solid ${b.color}30`, color: b.color, ...F }}>
                <b.icon style={{ width: 12, height: 12 }} /> {b.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Manager: pending approvals banner (clickable to route to tab) */}
      {isManager && pendingApprovals.length > 0 && activeTab !== "approvals" && (
        <button onClick={() => setActiveTab("approvals")}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all hover:opacity-90"
          style={{ background: "rgba(250,204,21,0.07)", border: "1px solid rgba(250,204,21,0.25)" }}>
          <Bell style={{ width: 15, height: 15, color: "#FACC15", flexShrink: 0 }} />
          <p style={{ fontSize: 13, fontWeight: 600, color: "#FACC15", ...F, flex: 1, textAlign: "left" }}>
            {pendingApprovals.length} request{pendingApprovals.length > 1 ? "s" : ""} need your approval
          </p>
          <ChevronRight style={{ width: 14, height: 14, color: "rgba(250,204,21,0.5)" }} />
        </button>
      )}

      {/* Tab bar */}
      <div className="flex items-center gap-1 p-1 rounded-2xl" style={{ background: "rgba(8,18,42,0.8)", border: "1px solid rgba(0,229,255,0.1)" }}>
        {TABS.map(t => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          const badge = t.id === "approvals" ? pendingApprovals.length : t.id === "available" ? openShifts.length : 0;
          return (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all relative"
              style={{
                background: isActive ? "rgba(0,229,255,0.12)" : "transparent",
                color: isActive ? "#00E5FF" : "rgba(148,185,230,0.45)",
                border: isActive ? "1px solid rgba(0,229,255,0.2)" : "1px solid transparent",
              }}>
              <Icon style={{ width: 12, height: 12 }} />
              <span className="hidden sm:inline">{t.label}</span>
              {badge > 0 && (
                <span className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold"
                  style={{ background: "#FF4D7A", color: "#fff" }}>{badge}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      {/* ── Available Shifts ── */}
      {activeTab === "available" && (
        <div className="space-y-2">
          {openShifts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 rounded-3xl"
              style={{ background: "rgba(14,23,45,0.4)", border: "1px solid rgba(74,222,128,0.08)" }}>
              <Store style={{ width: 32, height: 32, color: "rgba(74,222,128,0.2)", marginBottom: 10 }} />
              <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>No open shifts right now</p>
              <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", ...F, marginTop: 4 }}>Check back later or post a request above.</p>
            </div>
          ) : openShifts.map(s => (
            <OpenShiftCard key={s.id} shift={s} onClaim={handleClaim} claiming={claiming} />
          ))}
        </div>
      )}

      {/* ── Requests ── */}
      {activeTab === "requested" && (
        <div className="space-y-3">
          {/* Compact filter */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {["all","give_away","swap","approved","denied"].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className="px-2.5 rounded-lg text-xs font-medium transition-all"
                style={{
                  height: 30,
                  background: filter === f ? "rgba(0,229,255,0.12)" : "rgba(255,255,255,0.03)",
                  border: `1px solid ${filter === f ? "rgba(0,229,255,0.3)" : "rgba(255,255,255,0.06)"}`,
                  color: filter === f ? "#00E5FF" : "rgba(148,185,230,0.45)",
                  ...F
                }}>
                {f === "all" ? "All" : f === "give_away" ? "Give Away" : f === "swap" ? "Swap" : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          {filteredRequests.length === 0
            ? <p style={{ fontSize: 13, color: "rgba(148,185,230,0.3)", textAlign: "center", padding: "40px 0", ...F }}>No requests found.</p>
            : filteredRequests.map(s => (
              <SwapCard key={s.id} swap={s} isManager={isManager} userName={userName} employees={employees} allShifts={allShifts}
                onApprove={handleApprove} onDeny={handleDeny} onClaim={handleClaim} onCancel={handleCancel}
                approving={approving} />
            ))
          }
        </div>
      )}

      {/* ── Pending Approvals (manager) ── */}
      {activeTab === "approvals" && (
        <div className="space-y-3">
          {!isManager && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl"
              style={{ background: "rgba(255,184,0,0.06)", border: "1px solid rgba(255,184,0,0.2)" }}>
              <AlertTriangle style={{ width: 14, height: 14, color: "#FFB800" }} />
              <p style={{ fontSize: 12, color: "#FFB800", ...F }}>Only managers can approve requests.</p>
            </div>
          )}
          {pendingApprovals.length === 0
            ? <p style={{ fontSize: 13, color: "rgba(148,185,230,0.3)", textAlign: "center", padding: "40px 0", ...F }}>No pending approvals.</p>
            : pendingApprovals.map(s => (
              <SwapCard key={s.id} swap={s} isManager={isManager} userName={userName} employees={employees} allShifts={allShifts}
                onApprove={handleApprove} onDeny={handleDeny} onClaim={handleClaim} onCancel={handleCancel}
                approving={approving} />
            ))
          }
        </div>
      )}

      {/* ── Activity Feed ── */}
      {activeTab === "activity" && (
        <div className="space-y-2">
          {swapRequests.length === 0
            ? <p style={{ fontSize: 13, color: "rgba(148,185,230,0.3)", textAlign: "center", padding: "40px 0", ...F }}>No activity yet.</p>
            : swapRequests.slice(0, 50).map(s => {
              const sc = STATUS_COLORS[s.status] || STATUS_COLORS.pending_cover;
              return (
                <div key={s.id} className="flex items-center gap-3 px-4 py-3 rounded-xl"
                  style={{ background: "rgba(8,18,42,0.6)", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ background: sc.text }} />
                  <div className="flex-1 min-w-0">
                    <p style={{ fontSize: 12, color: "#E2F0FF", ...F }}>
                      <span style={{ fontWeight: 700 }}>{s.requesting_employee_name}</span>
                      {" "}{s.swap_type === "give_away" ? "posted a give-away" : s.swap_type === "swap" ? "requested a swap" : s.swap_type === "claim" ? "claimed a shift" : "requested a shift"}
                      {" · "}{fmtDate(s.shift_date)}
                    </p>
                    <p style={{ fontSize: 10, color: "rgba(148,185,230,0.35)", ...F }}>
                      {s.created_date ? format(new Date(s.created_date), "MMM d · h:mm a") : "—"}
                    </p>
                  </div>
                  <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase",
                    background: sc.bg, border: `1px solid ${sc.border}`, color: sc.text, letterSpacing: "0.08em", ...F }}>
                    {sc.label}
                  </span>
                </div>
              );
            })
          }
        </div>
      )}

      {/* Post modal */}
      {postMode && (
        <PostShiftModal
          mode={postMode}
          myShifts={myShifts}
          employees={employees}
          onClose={() => setPostMode(null)}
          onSubmit={handleSubmit}
          submitting={createSwap.isPending}
        />
      )}
    </div>
  );
}