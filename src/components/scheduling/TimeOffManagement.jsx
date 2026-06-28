/**
 * TimeOffManagement — Full time-off request management.
 * Employees: submit requests. Managers: approve/deny with Max AI impact analysis.
 */
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, differenceInCalendarDays, parseISO } from "date-fns";
import { toast } from "sonner";
import {
  CalendarOff, Plus, Check, X, Clock, User, ChevronDown,
  Filter, Loader2, CalendarDays, AlertTriangle
} from "lucide-react";
import { useRole } from "@/hooks/useRole";
import TimeOffImpactPanel from "./TimeOffImpactPanel";

const F = { fontFamily: "Inter, sans-serif" };

const REQUEST_TYPES = ["vacation", "sick", "personal", "unpaid", "bereavement", "other"];
const TYPE_COLORS = {
  vacation:    { color: "#38BDF8", bg: "rgba(56,189,248,0.1)",   border: "rgba(56,189,248,0.25)"  },
  sick:        { color: "#FF4D7A", bg: "rgba(255,77,122,0.1)",   border: "rgba(255,77,122,0.25)"  },
  personal:    { color: "#A78BFA", bg: "rgba(167,139,250,0.1)",  border: "rgba(167,139,250,0.25)" },
  unpaid:      { color: "#94A3B8", bg: "rgba(100,116,139,0.1)",  border: "rgba(100,116,139,0.25)" },
  bereavement: { color: "#FACC15", bg: "rgba(250,204,21,0.1)",   border: "rgba(250,204,21,0.25)"  },
  other:       { color: "#FB923C", bg: "rgba(251,146,60,0.1)",   border: "rgba(251,146,60,0.25)"  },
};
const STATUS_COLORS = {
  pending:   { color: "#FACC15", bg: "rgba(250,204,21,0.1)",  border: "rgba(250,204,21,0.25)",  label: "Pending"  },
  approved:  { color: "#4ADE80", bg: "rgba(74,222,128,0.1)",  border: "rgba(74,222,128,0.25)",  label: "Approved" },
  denied:    { color: "#FF4D7A", bg: "rgba(255,77,122,0.1)",  border: "rgba(255,77,122,0.25)",  label: "Denied"   },
  cancelled: { color: "#94A3B8", bg: "rgba(100,116,139,0.1)", border: "rgba(100,116,139,0.2)",  label: "Cancelled"},
};

function fmtDate(d) {
  if (!d) return "—";
  try { return format(parseISO(d), "MMM d, yyyy"); } catch { return d; }
}
function dayCount(start, end) {
  if (!start || !end) return 1;
  try { return Math.max(1, differenceInCalendarDays(parseISO(end), parseISO(start)) + 1); } catch { return 1; }
}

/* ─── Submit Request Modal ─────────────────────────────────────── */
function SubmitModal({ employees, isManager, userName, onClose, onSubmit, saving }) {
  const today = format(new Date(), "yyyy-MM-dd");
  const [form, setForm] = useState({
    employee_name: isManager ? "" : userName,
    request_type: "personal",
    start_date: today,
    end_date: today,
    reason: "",
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const days = dayCount(form.start_date, form.end_date);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full md:max-w-md rounded-t-3xl md:rounded-2xl overflow-hidden flex flex-col max-h-[90vh]"
        style={{ background: "#070F24", border: "1px solid rgba(167,139,250,0.25)" }}>

        <div className="flex items-center justify-between px-5 py-4 shrink-0"
          style={{ borderBottom: "1px solid rgba(167,139,250,0.1)" }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(167,139,250,0.12)", border: "1px solid rgba(167,139,250,0.25)" }}>
              <CalendarOff style={{ width: 16, height: 16, color: "#A78BFA" }} />
            </div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>Request Time Off</p>
              <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>{days} day{days !== 1 ? "s" : ""} selected</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)" }}>
            <X style={{ width: 14, height: 14 }} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {/* Employee (manager only) */}
          {isManager && (
            <div>
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Employee</label>
              <input list="emp-tor-list" value={form.employee_name} onChange={e => set("employee_name", e.target.value)}
                placeholder="Select employee…"
                className="mt-1.5 w-full px-3 py-2.5 rounded-xl outline-none text-sm"
                style={{ background: "rgba(167,139,250,0.05)", border: "1px solid rgba(167,139,250,0.2)", color: "#E2F0FF", ...F }} />
              <datalist id="emp-tor-list">
                {employees.map(e => {
                  const n = e.display_name || `${e.first_name} ${e.last_name}`;
                  return <option key={e.id} value={n} />;
                })}
              </datalist>
            </div>
          )}

          {/* Date range */}
          <div className="grid grid-cols-2 gap-3">
            {[{ label: "Start Date", key: "start_date" }, { label: "End Date", key: "end_date" }].map(f => (
              <div key={f.key}>
                <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>{f.label}</label>
                <input type="date" value={form[f.key]} onChange={e => set(f.key, e.target.value)}
                  className="mt-1.5 w-full px-3 py-2.5 rounded-xl outline-none text-sm"
                  style={{ background: "rgba(167,139,250,0.05)", border: "1px solid rgba(167,139,250,0.2)", color: "#E2F0FF", ...F, colorScheme: "dark" }} />
              </div>
            ))}
          </div>

          {/* Type */}
          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Type</label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {REQUEST_TYPES.map(t => {
                const tc = TYPE_COLORS[t];
                return (
                  <button key={t} onClick={() => set("request_type", t)}
                    className="py-2 rounded-xl text-xs font-semibold capitalize transition-all"
                    style={{
                      background: form.request_type === t ? tc.bg : "rgba(255,255,255,0.03)",
                      border: `1px solid ${form.request_type === t ? tc.border : "rgba(255,255,255,0.06)"}`,
                      color: form.request_type === t ? tc.color : "rgba(148,185,230,0.4)",
                      ...F
                    }}>{t}</button>
                );
              })}
            </div>
          </div>

          {/* Reason */}
          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Reason (optional)</label>
            <textarea value={form.reason} onChange={e => set("reason", e.target.value)} rows={3}
              placeholder="Briefly describe your reason…"
              className="mt-1.5 w-full px-3 py-2.5 rounded-xl outline-none text-sm resize-none"
              style={{ background: "rgba(167,139,250,0.05)", border: "1px solid rgba(167,139,250,0.2)", color: "#E2F0FF", ...F }} />
          </div>
        </div>

        <div className="px-5 py-4 flex gap-3 shrink-0" style={{ borderTop: "1px solid rgba(167,139,250,0.1)" }}>
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)", ...F }}>Cancel</button>
          <button onClick={() => onSubmit({ ...form, days_count: days })}
            disabled={saving || !form.employee_name || !form.start_date || !form.end_date}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40"
            style={{ background: "#A78BFA", color: "#fff", ...F }}>
            {saving ? <Loader2 style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 14, height: 14 }} />}
            Submit Request
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Request Card ──────────────────────────────────────────────── */
function RequestCard({ req, isManager, allShifts, employees, onApprove, onDeny, approving }) {
  const [expanded, setExpanded] = useState(false);
  const [noteText, setNoteText] = useState("");
  const sc = STATUS_COLORS[req.status] || STATUS_COLORS.pending;
  const tc = TYPE_COLORS[req.request_type] || TYPE_COLORS.other;
  const days = req.days_count || dayCount(req.start_date, req.end_date);

  return (
    <div className="rounded-2xl overflow-hidden transition-all"
      style={{ background: "rgba(8,18,42,0.75)", border: `1px solid rgba(167,139,250,0.12)` }}>

      {/* Main row */}
      <div className="flex items-center gap-3 px-4 py-3 cursor-pointer" onClick={() => setExpanded(e => !e)}>
        {/* Avatar */}
        <div className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-xs font-bold"
          style={{ background: "linear-gradient(135deg,#4c1d95,#7c3aed)", color: "#fff" }}>
          {req.employee_name?.split(' ').map(n => n[0]).join('').slice(0, 2) || "?"}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", ...F }}>{req.employee_name}</p>
            <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.08em",
              background: tc.bg, border: `1px solid ${tc.border}`, color: tc.color, ...F }}>
              {req.request_type}
            </span>
            <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.08em",
              background: sc.bg, border: `1px solid ${sc.border}`, color: sc.color, ...F }}>
              {sc.label}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-0.5 flex-wrap">
            <span style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>
              <CalendarDays style={{ width: 10, height: 10, display: "inline", marginRight: 3 }} />
              {fmtDate(req.start_date)} – {fmtDate(req.end_date)}
            </span>
            <span style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>{days} day{days !== 1 ? "s" : ""}</span>
          </div>
        </div>

        {/* Quick approve/deny (manager, pending) */}
        {isManager && req.status === "pending" && (
          <div className="flex gap-1.5 shrink-0" onClick={e => e.stopPropagation()}>
            <button onClick={() => onApprove(req, "")} disabled={approving === req.id}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold disabled:opacity-40 transition-opacity hover:opacity-80"
              style={{ background: "#4ADE80", color: "#050B1E", ...F }}>
              {approving === req.id ? <Loader2 style={{ width: 11, height: 11, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 11, height: 11 }} />}
              Approve
            </button>
            <button onClick={() => onDeny(req, "")} disabled={approving === req.id}
              className="w-8 h-8 flex items-center justify-center rounded-xl transition-opacity hover:opacity-80"
              style={{ background: "rgba(255,77,122,0.1)", border: "1px solid rgba(255,77,122,0.25)", color: "#FF4D7A" }}>
              <X style={{ width: 13, height: 13 }} />
            </button>
          </div>
        )}

        <ChevronDown style={{ width: 14, height: 14, color: "rgba(148,185,230,0.3)", transform: expanded ? "rotate(180deg)" : "none", transition: "transform 0.2s", flexShrink: 0 }} />
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="px-4 pb-4 space-y-3" style={{ borderTop: "1px solid rgba(167,139,250,0.08)" }}>
          {req.reason && (
            <div className="mt-3 px-3 py-2 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3, ...F }}>Reason</p>
              <p style={{ fontSize: 12, color: "rgba(148,185,230,0.7)", ...F }}>"{req.reason}"</p>
            </div>
          )}

          {req.review_notes && (
            <div className="px-3 py-2 rounded-xl" style={{ background: req.status === "approved" ? "rgba(74,222,128,0.05)" : "rgba(255,77,122,0.05)", border: `1px solid ${req.status === "approved" ? "rgba(74,222,128,0.15)" : "rgba(255,77,122,0.15)"}` }}>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3, ...F }}>Manager Notes</p>
              <p style={{ fontSize: 12, color: "#D8EAFF", ...F }}>{req.review_notes}</p>
              {req.reviewed_by_name && <p style={{ fontSize: 10, color: "rgba(148,185,230,0.3)", marginTop: 3, ...F }}>— {req.reviewed_by_name}</p>}
            </div>
          )}

          {/* Max AI Impact (managers + pending/approved) */}
          {isManager && req.status !== "cancelled" && (
            <TimeOffImpactPanel request={req} allShifts={allShifts} employees={employees} />
          )}

          {/* Manager note + action when expanded */}
          {isManager && req.status === "pending" && (
            <div className="space-y-2 pt-1">
              <input value={noteText} onChange={e => setNoteText(e.target.value)}
                placeholder="Optional note for employee…"
                className="w-full px-3 py-2 rounded-xl outline-none text-xs"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#E2F0FF", ...F }} />
              <div className="flex gap-2">
                <button onClick={() => onApprove(req, noteText)} disabled={approving === req.id}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold disabled:opacity-40 transition-opacity hover:opacity-90"
                  style={{ background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ADE80", ...F }}>
                  {approving === req.id ? <Loader2 style={{ width: 13, height: 13, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 13, height: 13 }} />}
                  Approve
                </button>
                <button onClick={() => onDeny(req, noteText)} disabled={approving === req.id}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold disabled:opacity-40 transition-opacity hover:opacity-90"
                  style={{ background: "rgba(255,77,122,0.1)", border: "1px solid rgba(255,77,122,0.3)", color: "#FF4D7A", ...F }}>
                  <X style={{ width: 13, height: 13 }} /> Deny
                </button>
              </div>
            </div>
          )}

          {/* Submitted timestamp */}
          <p style={{ fontSize: 10, color: "rgba(148,185,230,0.25)", ...F }}>
            Submitted {req.submitted_at ? format(new Date(req.submitted_at), "MMM d · h:mm a") : req.created_date ? format(new Date(req.created_date), "MMM d · h:mm a") : "—"}
          </p>
        </div>
      )}
    </div>
  );
}

/* ─── Main ─────────────────────────────────────────────────────── */
export default function TimeOffManagement() {
  const qc = useQueryClient();
  const { isManager, userName } = useRole();
  const [activeTab, setActiveTab] = useState("pending");
  const [showCreate, setShowCreate] = useState(false);
  const [approving, setApproving] = useState(null);

  const { data: requests = [] } = useQuery({
    queryKey: ["time-off-requests"],
    queryFn: () => base44.entities.TimeOffRequest.list("-submitted_at"),
    staleTime: 1000 * 60 * 2,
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

  const createReq = useMutation({
    mutationFn: d => base44.entities.TimeOffRequest.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["time-off-requests"] }); setShowCreate(false); toast.success("Time off request submitted."); },
  });
  const updateReq = useMutation({
    mutationFn: ({ id, data }) => base44.entities.TimeOffRequest.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["time-off-requests"] }),
  });

  async function handleSubmit(form) {
    await createReq.mutateAsync({ ...form, submitted_at: new Date().toISOString(), status: "pending" });
  }
  async function handleApprove(req, note) {
    setApproving(req.id);
    await updateReq.mutateAsync({ id: req.id, data: { ...req, status: "approved", reviewed_by_name: userName, reviewed_at: new Date().toISOString(), review_notes: note || req.review_notes } });
    toast.success(`Approved ${req.employee_name}'s time off`);
    setApproving(null);
  }
  async function handleDeny(req, note) {
    setApproving(req.id);
    await updateReq.mutateAsync({ id: req.id, data: { ...req, status: "denied", reviewed_by_name: userName, reviewed_at: new Date().toISOString(), review_notes: note || req.review_notes } });
    toast.success(`Denied ${req.employee_name}'s time off`);
    setApproving(null);
  }

  const tabs = [
    { id: "pending",  label: "Pending",  color: "#FACC15" },
    { id: "approved", label: "Approved", color: "#4ADE80" },
    { id: "denied",   label: "Denied",   color: "#FF4D7A" },
    { id: "all",      label: "All",      color: "#94A3B8" },
  ];

  const filtered = useMemo(() =>
    activeTab === "all" ? requests : requests.filter(r => r.status === activeTab),
    [requests, activeTab]
  );

  const stats = [
    { label: "Pending",  value: requests.filter(r => r.status === "pending").length,  color: "#FACC15" },
    { label: "Approved", value: requests.filter(r => r.status === "approved").length, color: "#4ADE80" },
    { label: "Denied",   value: requests.filter(r => r.status === "denied").length,   color: "#FF4D7A" },
    { label: "Total",    value: requests.length,                                       color: "#94A3B8" },
  ];

  return (
    <div className="space-y-4" style={{ ...F }}>
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "#E2F0FF", ...F }}>Time Off Management</h2>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", marginTop: 2, ...F }}>Review requests and assess scheduling impact</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-opacity hover:opacity-90"
          style={{ background: "#A78BFA", color: "#fff", ...F }}>
          <Plus style={{ width: 14, height: 14 }} /> Request Time Off
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {stats.map(s => (
          <div key={s.label} className="px-4 py-3 rounded-2xl"
            style={{ background: "rgba(8,18,42,0.75)", border: `1px solid ${s.color}18` }}>
            <p style={{ fontSize: 22, fontWeight: 800, color: s.color, lineHeight: 1, ...F }}>{s.value}</p>
            <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 3, ...F }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-2xl" style={{ background: "rgba(8,18,42,0.8)", border: "1px solid rgba(167,139,250,0.1)" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-medium transition-all"
            style={{
              background: activeTab === t.id ? `${t.color}12` : "transparent",
              border: `1px solid ${activeTab === t.id ? `${t.color}30` : "transparent"}`,
              color: activeTab === t.id ? t.color : "rgba(148,185,230,0.4)",
            }}>
            {t.label}
            <span style={{
              minWidth: 18, height: 18, borderRadius: 9, display: "inline-flex", alignItems: "center", justifyContent: "center",
              fontSize: 9, fontWeight: 700,
              background: activeTab === t.id ? `${t.color}20` : "rgba(255,255,255,0.05)",
              color: activeTab === t.id ? t.color : "rgba(148,185,230,0.3)",
            }}>
              {t.id === "all" ? requests.length : requests.filter(r => r.status === t.id).length}
            </span>
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 rounded-3xl"
            style={{ background: "rgba(14,23,45,0.4)", border: "1px solid rgba(167,139,250,0.08)" }}>
            <CalendarOff style={{ width: 32, height: 32, color: "rgba(167,139,250,0.2)", marginBottom: 10 }} />
            <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>No {activeTab === "all" ? "" : activeTab} requests</p>
            <p style={{ fontSize: 12, color: "rgba(148,185,230,0.35)", marginTop: 4, ...F }}>
              {activeTab === "pending" ? "No requests awaiting review." : "Nothing here yet."}
            </p>
          </div>
        ) : filtered.map(req => (
          <RequestCard
            key={req.id}
            req={req}
            isManager={isManager}
            allShifts={allShifts}
            employees={employees}
            onApprove={handleApprove}
            onDeny={handleDeny}
            approving={approving}
          />
        ))}
      </div>

      {showCreate && (
        <SubmitModal
          employees={employees}
          isManager={isManager}
          userName={userName}
          onClose={() => setShowCreate(false)}
          onSubmit={handleSubmit}
          saving={createReq.isPending}
        />
      )}
    </div>
  );
}