import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, differenceInCalendarDays, parseISO } from "date-fns";
import {
  CalendarOff, Plus, CheckCircle2, XCircle, Clock, X,
  ChevronDown, Check, Loader2, AlertCircle, ChevronRight
} from "lucide-react";
import { toast } from "sonner";

const F = { fontFamily: "Inter, sans-serif" };

const STATUS_CONFIG = {
  Pending:   { color: "#FACC15", bg: "rgba(250,204,21,0.1)",  border: "rgba(250,204,21,0.25)",  label: "Pending Review", next: "Awaiting manager decision" },
  Approved:  { color: "#4ADE80", bg: "rgba(74,222,128,0.1)",  border: "rgba(74,222,128,0.25)",  label: "Approved ✓",     next: "Your time off is confirmed" },
  Denied:    { color: "#FF4D7A", bg: "rgba(255,77,122,0.1)",  border: "rgba(255,77,122,0.25)",  label: "Denied",         next: "Contact your manager for details" },
  Cancelled: { color: "#94A3B8", bg: "rgba(100,116,139,0.1)", border: "rgba(100,116,139,0.2)",  label: "Cancelled",      next: "" },
  // lowercase variants from TimeOffManagement
  pending:   { color: "#FACC15", bg: "rgba(250,204,21,0.1)",  border: "rgba(250,204,21,0.25)",  label: "Pending Review", next: "Awaiting manager decision" },
  approved:  { color: "#4ADE80", bg: "rgba(74,222,128,0.1)",  border: "rgba(74,222,128,0.25)",  label: "Approved ✓",     next: "Your time off is confirmed" },
  denied:    { color: "#FF4D7A", bg: "rgba(255,77,122,0.1)",  border: "rgba(255,77,122,0.25)",  label: "Denied",         next: "Contact your manager for details" },
};

const TYPES = ["Vacation","Sick","Personal","Bereavement","Jury Duty","Unpaid","Other"];
const TYPE_ICONS = { Vacation: "🏖️", Sick: "🤒", Personal: "🙋", Bereavement: "🌹", "Jury Duty": "⚖️", Unpaid: "📋", Other: "📌" };

function StatusBadge({ status }) {
  const s = STATUS_CONFIG[status] || STATUS_CONFIG.Pending;
  return (
    <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", padding: "3px 9px",
      borderRadius: 99, background: s.bg, color: s.color, border: `1px solid ${s.border}`, ...F }}>
      {s.label.toUpperCase()}
    </span>
  );
}

// ── Progress steps for pending requests
function ApprovalProgress({ status }) {
  const steps = [
    { label: "Submitted",       done: true },
    { label: "Manager Review",  done: status === "Approved" || status === "approved" || status === "Denied" || status === "denied" },
    { label: "Decision",        done: status === "Approved" || status === "approved" || status === "Denied" || status === "denied" },
  ];
  const approved = status === "Approved" || status === "approved";
  const denied = status === "Denied" || status === "denied";

  return (
    <div className="flex items-center gap-1 mt-2">
      {steps.map((step, i) => {
        const isActive = i === steps.filter(s => s.done).length && !denied;
        return (
          <div key={i} className="flex items-center gap-1">
            <div className="flex flex-col items-center gap-1">
              <div className="w-5 h-5 rounded-full flex items-center justify-center"
                style={{
                  background: step.done ? (denied && i === 2 ? "rgba(255,77,122,0.15)" : "rgba(74,222,128,0.15)") : isActive ? "rgba(250,204,21,0.15)" : "rgba(255,255,255,0.05)",
                  border: `1px solid ${step.done ? (denied && i === 2 ? "rgba(255,77,122,0.4)" : "rgba(74,222,128,0.4)") : isActive ? "rgba(250,204,21,0.4)" : "rgba(255,255,255,0.1)"}`,
                }}>
                {step.done
                  ? denied && i === 2
                    ? <X style={{ width: 10, height: 10, color: "#FF4D7A" }} />
                    : <Check style={{ width: 10, height: 10, color: "#4ADE80" }} />
                  : isActive
                    ? <div className="w-1.5 h-1.5 rounded-full" style={{ background: "#FACC15" }} />
                    : <div className="w-1.5 h-1.5 rounded-full" style={{ background: "rgba(148,185,230,0.2)" }} />
                }
              </div>
              <span style={{ fontSize: 8, color: step.done ? "rgba(148,185,230,0.6)" : "rgba(148,185,230,0.25)", textAlign: "center", ...F }}>
                {step.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className="mb-4 flex-1 h-px" style={{ width: 24, background: step.done ? "rgba(74,222,128,0.3)" : "rgba(255,255,255,0.07)" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── New Request Bottom Sheet
function NewRequestSheet({ onClose, onSuccess, currentUser }) {
  const today = format(new Date(), "yyyy-MM-dd");
  const [form, setForm] = useState({
    employee_name: currentUser?.full_name || "",
    type: "Vacation",
    start_date: today,
    end_date: today,
    reason: "",
  });
  const [step, setStep] = useState(1); // 1=type, 2=dates, 3=confirm
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const days = form.start_date && form.end_date
    ? differenceInCalendarDays(parseISO(form.end_date), parseISO(form.start_date)) + 1
    : 0;
  const isValid = form.employee_name && form.start_date && form.end_date && days > 0;

  async function handleSubmit() {
    setSaving(true);
    await base44.entities.TimeOffRequest.create({
      ...form,
      days_requested: days,
      status: "Pending",
      submitted_at: new Date().toISOString(),
    });
    setSaving(false);
    setDone(true);
    setTimeout(() => { onSuccess(); onClose(); }, 1800);
  }

  const inputStyle = {
    background: "rgba(167,139,250,0.05)",
    border: "1px solid rgba(167,139,250,0.2)",
    color: "#E2F0FF",
    borderRadius: 12,
    padding: "0 14px",
    height: 48,
    width: "100%",
    fontSize: 14,
    outline: "none",
    colorScheme: "dark",
    ...F,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-t-3xl overflow-hidden flex flex-col"
        style={{ background: "#070F24", border: "1px solid rgba(167,139,250,0.25)", maxHeight: "90vh" }}>
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: "rgba(148,185,230,0.3)" }} />
        </div>

        <div className="px-5 pb-6 flex-1 overflow-y-auto space-y-4 pt-2">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <p style={{ fontSize: 17, fontWeight: 700, color: "#E2F0FF", ...F }}>Request Time Off</p>
              <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>
                {step === 1 ? "Choose the type of time off" : step === 2 ? "Select your dates" : "Review & submit"}
              </p>
            </div>
            <button onClick={onClose} className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <X style={{ width: 14, height: 14, color: "rgba(148,185,230,0.4)" }} />
            </button>
          </div>

          {/* Step indicators */}
          <div className="flex items-center gap-2">
            {[1,2,3].map(s => (
              <div key={s} className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{
                    background: step >= s ? "rgba(167,139,250,0.2)" : "rgba(255,255,255,0.04)",
                    border: `1px solid ${step >= s ? "rgba(167,139,250,0.5)" : "rgba(255,255,255,0.08)"}`,
                    color: step >= s ? "#A78BFA" : "rgba(148,185,230,0.3)",
                  }}>{s}</div>
                {s < 3 && <div className="h-px flex-1" style={{ width: 32, background: step > s ? "rgba(167,139,250,0.3)" : "rgba(255,255,255,0.06)" }} />}
              </div>
            ))}
            <span style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", marginLeft: 4, ...F }}>
              {step === 1 ? "Type" : step === 2 ? "Dates" : "Confirm"}
            </span>
          </div>

          {/* STEP 1: Type */}
          {step === 1 && (
            <div className="grid grid-cols-2 gap-2">
              {TYPES.map(t => (
                <button key={t} onClick={() => { set("type", t); setStep(2); }}
                  className="flex items-center gap-3 px-4 rounded-xl text-left transition-all active:scale-95"
                  style={{
                    background: form.type === t ? "rgba(167,139,250,0.12)" : "rgba(255,255,255,0.04)",
                    border: `1px solid ${form.type === t ? "rgba(167,139,250,0.4)" : "rgba(255,255,255,0.08)"}`,
                    height: 52,
                  }}>
                  <span style={{ fontSize: 20 }}>{TYPE_ICONS[t]}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: form.type === t ? "#A78BFA" : "#E2F0FF", ...F }}>{t}</span>
                  {form.type === t && <Check style={{ width: 14, height: 14, color: "#A78BFA", marginLeft: "auto" }} />}
                </button>
              ))}
            </div>
          )}

          {/* STEP 2: Dates */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F, display: "block", marginBottom: 6 }}>
                    Start Date
                  </label>
                  <input type="date" value={form.start_date}
                    onChange={e => set("start_date", e.target.value)}
                    style={inputStyle} />
                </div>
                <div>
                  <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F, display: "block", marginBottom: 6 }}>
                    End Date
                  </label>
                  <input type="date" value={form.end_date}
                    onChange={e => set("end_date", e.target.value)}
                    style={inputStyle} />
                </div>
              </div>

              {days > 0 && (
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl"
                  style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.15)" }}>
                  <Check style={{ width: 14, height: 14, color: "#4ADE80" }} />
                  <p style={{ fontSize: 13, color: "#4ADE80", fontWeight: 600, ...F }}>
                    {days} day{days !== 1 ? "s" : ""} selected
                    {form.type && <span style={{ color: "rgba(74,222,128,0.7)", fontWeight: 400 }}> · {form.type}</span>}
                  </p>
                </div>
              )}

              <div>
                <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F, display: "block", marginBottom: 6 }}>
                  Reason (optional)
                </label>
                <textarea value={form.reason} onChange={e => set("reason", e.target.value)}
                  rows={2} placeholder="Brief reason…"
                  className="w-full outline-none resize-none rounded-xl px-4 py-3 text-sm"
                  style={{ background: "rgba(167,139,250,0.05)", border: "1px solid rgba(167,139,250,0.15)", color: "#E2F0FF", ...F }} />
              </div>

              <div className="flex gap-3">
                <button onClick={() => setStep(1)}
                  className="flex-1 flex items-center justify-center rounded-xl text-sm font-medium"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)", height: 48, ...F }}>
                  Back
                </button>
                <button onClick={() => setStep(3)} disabled={days <= 0}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl font-bold disabled:opacity-40"
                  style={{ background: days > 0 ? "#A78BFA" : "rgba(167,139,250,0.2)", color: "#fff", height: 48, fontSize: 14, ...F }}>
                  Review <ChevronRight style={{ width: 16, height: 16 }} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Confirm */}
          {step === 3 && (
            <div className="space-y-4">
              {/* Summary card */}
              <div className="rounded-2xl p-4 space-y-3"
                style={{ background: "rgba(167,139,250,0.06)", border: "1px solid rgba(167,139,250,0.2)" }}>
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: 28 }}>{TYPE_ICONS[form.type]}</span>
                  <div>
                    <p style={{ fontSize: 16, fontWeight: 700, color: "#E2F0FF", ...F }}>{form.type}</p>
                    <p style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", ...F }}>
                      {form.start_date && format(parseISO(form.start_date), "MMM d")}
                      {form.end_date && form.end_date !== form.start_date
                        ? ` – ${format(parseISO(form.end_date), "MMM d, yyyy")}`
                        : form.start_date ? `, ${format(parseISO(form.start_date), "yyyy")}` : ""}
                    </p>
                  </div>
                  <span className="ml-auto" style={{ fontSize: 20, fontWeight: 800, color: "#A78BFA", ...F }}>
                    {days}d
                  </span>
                </div>
                {form.reason && <p style={{ fontSize: 12, color: "rgba(148,185,230,0.6)", ...F }}>"{form.reason}"</p>}
              </div>

              {/* What happens next */}
              <div className="rounded-2xl p-3 space-y-2"
                style={{ background: "rgba(0,229,255,0.03)", border: "1px solid rgba(0,229,255,0.08)" }}>
                <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: "#00E5FF", textTransform: "uppercase", ...F }}>After you submit</p>
                {["Your manager will be notified", "You'll see Pending status here", "You get notified on approval/denial"].map((s, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span style={{ fontSize: 10, color: "rgba(0,229,255,0.4)", minWidth: 14, fontWeight: 700, ...F }}>{i+1}.</span>
                    <p style={{ fontSize: 12, color: "rgba(148,185,230,0.6)", ...F }}>{s}</p>
                  </div>
                ))}
              </div>

              {done ? (
                <div className="flex items-center justify-center gap-3 py-4 rounded-2xl"
                  style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.25)" }}>
                  <Check style={{ width: 20, height: 20, color: "#4ADE80" }} />
                  <p style={{ fontSize: 14, fontWeight: 700, color: "#4ADE80", ...F }}>Submitted! Manager will review soon.</p>
                </div>
              ) : (
                <div className="flex gap-3">
                  <button onClick={() => setStep(2)}
                    className="flex-1 flex items-center justify-center rounded-xl text-sm font-medium"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)", height: 52, ...F }}>
                    Edit
                  </button>
                  <button onClick={handleSubmit} disabled={saving || !isValid}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl font-bold disabled:opacity-40 transition-all active:scale-95"
                    style={{ background: "#A78BFA", color: "#fff", height: 52, fontSize: 15, ...F }}>
                    {saving ? <Loader2 style={{ width: 18, height: 18, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 18, height: 18 }} />}
                    {saving ? "Submitting…" : "Submit Request"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Request card (employee view)
function RequestCard({ req, onApprove, onDeny, isManager }) {
  const [expanded, setExpanded] = useState(false);
  const [note, setNote] = useState("");
  const sc = STATUS_CONFIG[req.status] || STATUS_CONFIG.Pending;
  const days = req.days_requested || 1;

  return (
    <div className="rounded-2xl overflow-hidden"
      style={{ background: "rgba(8,18,42,0.7)", border: `1px solid ${sc.border}22` }}>
      <button className="w-full text-left px-4 py-4 flex items-center gap-3"
        style={{ minHeight: 64 }}
        onClick={() => setExpanded(e => !e)}>
        <span style={{ fontSize: 24, flexShrink: 0 }}>{TYPE_ICONS[req.type] || "📋"}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>{req.type}</p>
            <StatusBadge status={req.status} />
          </div>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", marginTop: 2, ...F }}>
            {req.start_date && format(parseISO(req.start_date), "MMM d")}
            {req.end_date && req.end_date !== req.start_date ? ` – ${format(parseISO(req.end_date), "MMM d")}` : ""}
            {" · "}{days} day{days !== 1 ? "s" : ""}
            {req.employee_name && isManager ? ` · ${req.employee_name}` : ""}
          </p>
        </div>
        <ChevronDown style={{ width: 15, height: 15, color: "rgba(148,185,230,0.3)", transform: expanded ? "rotate(180deg)" : "none", transition: "transform 0.2s", flexShrink: 0 }} />
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          {/* Progress tracker */}
          <div className="pt-2">
            <ApprovalProgress status={req.status} />
          </div>

          {/* Next step hint */}
          {sc.next && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl"
              style={{ background: `${sc.bg}`, border: `1px solid ${sc.border}` }}>
              <AlertCircle style={{ width: 13, height: 13, color: sc.color, flexShrink: 0 }} />
              <p style={{ fontSize: 12, color: sc.color, fontWeight: 600, ...F }}>{sc.next}</p>
            </div>
          )}

          {req.reason && (
            <p style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", ...F }}>Reason: "{req.reason}"</p>
          )}
          {req.review_notes && (
            <div className="px-3 py-2 rounded-xl"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3, ...F }}>Manager note</p>
              <p style={{ fontSize: 12, color: "rgba(148,185,230,0.7)", ...F }}>{req.review_notes || req.manager_notes}</p>
            </div>
          )}
          {req.manager_notes && !req.review_notes && (
            <div className="px-3 py-2 rounded-xl"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3, ...F }}>Manager note</p>
              <p style={{ fontSize: 12, color: "rgba(148,185,230,0.7)", ...F }}>{req.manager_notes}</p>
            </div>
          )}

          {/* Manager quick actions */}
          {isManager && (req.status === "Pending" || req.status === "pending") && (
            <div className="space-y-2 pt-1">
              <input value={note} onChange={e => setNote(e.target.value)}
                placeholder="Optional manager note…"
                className="w-full outline-none rounded-xl px-3"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#E2F0FF", height: 44, fontSize: 13, ...F }} />
              <div className="flex gap-2">
                <button onClick={() => onApprove(req, note)}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl font-bold"
                  style={{ background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ADE80", height: 48, fontSize: 13, ...F }}>
                  <CheckCircle2 style={{ width: 15, height: 15 }} /> Approve
                </button>
                <button onClick={() => onDeny(req, note)}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl font-bold"
                  style={{ background: "rgba(255,77,122,0.1)", border: "1px solid rgba(255,77,122,0.25)", color: "#FF4D7A", height: 48, fontSize: 13, ...F }}>
                  <XCircle style={{ width: 15, height: 15 }} /> Deny
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TimeOff() {
  const qc = useQueryClient();
  const [currentUser, setCurrentUser] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [filter, setFilter] = useState("All");

  useEffect(() => { base44.auth.me().then(setCurrentUser).catch(() => {}); }, []);
  const isManager = currentUser?.role === "admin" || currentUser?.role === "manager" || currentUser?.role === "general_manager";

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["time-off-requests"],
    queryFn: () => base44.entities.TimeOffRequest.list("-created_date"),
    staleTime: 2 * 60 * 1000,
  });

  const update = useMutation({
    mutationFn: ({ id, status, note }) =>
      base44.entities.TimeOffRequest.update(id, {
        status, review_notes: note, manager_notes: note,
        reviewed_at: new Date().toISOString(),
        reviewed_by_name: currentUser?.full_name || "",
      }),
    onSuccess: (_, { status }) => {
      qc.invalidateQueries({ queryKey: ["time-off-requests"] });
      toast.success(status === "Approved" ? "✓ Request approved — employee will be notified" : "Request denied");
    },
    onError: () => toast.error("Failed to update — try again"),
  });

  const FILTERS = ["All","Pending","Approved","Denied","Cancelled"];
  const filtered = filter === "All" ? requests : requests.filter(r =>
    r.status === filter || r.status === filter.toLowerCase()
  );
  const pending = requests.filter(r => r.status === "Pending" || r.status === "pending").length;

  return (
    <div className="min-h-screen pb-24 max-w-lg mx-auto px-4 py-5 space-y-4" style={{ ...F }}>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: "#E2F0FF", ...F }}>Time Off</h1>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", ...F, marginTop: 2 }}>
            {pending > 0
              ? <span style={{ color: "#FACC15", fontWeight: 600 }}>{pending} awaiting review</span>
              : "All requests up to date"}
          </p>
        </div>
        <button onClick={() => setShowNew(true)}
          className="flex items-center gap-2 px-4 rounded-xl font-bold transition-all active:scale-95"
          style={{ background: "#A78BFA", color: "#fff", height: 44, fontSize: 13, ...F }}>
          <Plus style={{ width: 16, height: 16 }} /> Request
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 p-1 rounded-2xl" style={{ background: "rgba(8,18,42,0.8)", border: "1px solid rgba(167,139,250,0.1)" }}>
        {FILTERS.map(f => {
          const isActive = filter === f;
          const count = f === "All" ? requests.length : requests.filter(r => r.status === f || r.status === f.toLowerCase()).length;
          return (
            <button key={f} onClick={() => setFilter(f)}
              className="flex-1 py-2 rounded-xl text-xs font-medium transition-all"
              style={{
                background: isActive ? "rgba(167,139,250,0.12)" : "transparent",
                border: `1px solid ${isActive ? "rgba(167,139,250,0.3)" : "transparent"}`,
                color: isActive ? "#A78BFA" : "rgba(148,185,230,0.4)",
              }}>
              {f}{count > 0 && f !== "All" && <span style={{ marginLeft: 3, opacity: 0.7 }}>({count})</span>}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 style={{ width: 28, height: 28, color: "#A78BFA", animation: "spin 1s linear infinite" }} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-14 text-center rounded-3xl space-y-3"
          style={{ background: "rgba(255,255,255,0.02)", border: "1px dashed rgba(167,139,250,0.1)" }}>
          <CalendarOff style={{ width: 36, height: 36, color: "rgba(167,139,250,0.2)", margin: "0 auto" }} />
          <p style={{ fontSize: 15, fontWeight: 700, color: "rgba(148,185,230,0.5)", ...F }}>No {filter !== "All" ? filter.toLowerCase() : ""} requests</p>
          {filter === "All" && (
            <button onClick={() => setShowNew(true)}
              className="px-5 rounded-xl text-sm font-semibold"
              style={{ background: "rgba(167,139,250,0.1)", color: "#A78BFA", border: "1px solid rgba(167,139,250,0.2)", height: 40 }}>
              + Request Time Off
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(req => (
            <RequestCard key={req.id} req={req} isManager={isManager}
              onApprove={(r, note) => update.mutate({ id: r.id, status: "Approved", note })}
              onDeny={(r, note) => update.mutate({ id: r.id, status: "Denied", note })} />
          ))}
        </div>
      )}

      {showNew && (
        <NewRequestSheet
          currentUser={currentUser}
          onClose={() => setShowNew(false)}
          onSuccess={() => qc.invalidateQueries({ queryKey: ["time-off-requests"] })} />
      )}
    </div>
  );
}