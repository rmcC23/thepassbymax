import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, parseISO } from "date-fns";
import {
  ArrowLeftRight, CheckCircle2, XCircle, Clock, Plus, X,
  Check, Loader2, Gift, Search, AlertCircle, ChevronDown,
  ChevronRight, Send, Store
} from "lucide-react";
import { toast } from "sonner";

const F = { fontFamily: "Inter, sans-serif" };

const STATUS_CONFIG = {
  Pending:          { color: "#FACC15", bg: "rgba(250,204,21,0.1)",  border: "rgba(250,204,21,0.25)",  label: "Pending Review", next: "Awaiting manager decision" },
  pending:          { color: "#FACC15", bg: "rgba(250,204,21,0.1)",  border: "rgba(250,204,21,0.25)",  label: "Pending Review", next: "Awaiting manager decision" },
  pending_cover:    { color: "#FB923C", bg: "rgba(251,146,60,0.1)",  border: "rgba(251,146,60,0.25)",  label: "Open — Seeking Cover", next: "Waiting for a teammate to claim" },
  pending_approval: { color: "#FACC15", bg: "rgba(250,204,21,0.1)",  border: "rgba(250,204,21,0.25)",  label: "Pending Approval", next: "Manager is reviewing" },
  Approved:         { color: "#4ADE80", bg: "rgba(74,222,128,0.1)",  border: "rgba(74,222,128,0.25)",  label: "Approved ✓",       next: "Your swap is confirmed" },
  approved:         { color: "#4ADE80", bg: "rgba(74,222,128,0.1)",  border: "rgba(74,222,128,0.25)",  label: "Approved ✓",       next: "Your swap is confirmed" },
  Denied:           { color: "#FF4D7A", bg: "rgba(255,77,122,0.1)",  border: "rgba(255,77,122,0.25)",  label: "Denied",           next: "Contact your manager for alternatives" },
  denied:           { color: "#FF4D7A", bg: "rgba(255,77,122,0.1)",  border: "rgba(255,77,122,0.25)",  label: "Denied",           next: "Contact your manager for alternatives" },
  cancelled:        { color: "#94A3B8", bg: "rgba(100,116,139,0.1)", border: "rgba(100,116,139,0.2)",  label: "Cancelled",        next: "" },
  open:             { color: "#4ADE80", bg: "rgba(74,222,128,0.1)",  border: "rgba(74,222,128,0.25)",  label: "Open — Claim It!", next: "Claim this shift to add it to your schedule" },
};

function StatusBadge({ status }) {
  const s = STATUS_CONFIG[status] || STATUS_CONFIG.Pending;
  return (
    <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", padding: "3px 8px",
      borderRadius: 99, background: s.bg, color: s.color, border: `1px solid ${s.border}`, ...F }}>
      {s.label.toUpperCase()}
    </span>
  );
}

// ── Approval progress stepper
function ApprovalStepper({ status }) {
  const steps = [
    { label: "Submitted" },
    { label: "Cover Found" },
    { label: "Approved" },
  ];
  const step = ["pending_cover", "Pending", "pending"].includes(status) ? 0
    : ["pending_approval"].includes(status) ? 1
    : ["Approved", "approved"].includes(status) ? 2
    : ["Denied", "denied"].includes(status) ? -1 : 0;
  const denied = status === "Denied" || status === "denied";

  return (
    <div className="flex items-start gap-0 mt-2">
      {steps.map((st, i) => {
        const done = i <= step && !denied;
        const isCurrent = i === step + 1 && !denied;
        const isDenied = denied && i === 2;
        return (
          <div key={i} className="flex items-center">
            <div className="flex flex-col items-center" style={{ minWidth: 48 }}>
              <div className="w-6 h-6 rounded-full flex items-center justify-center"
                style={{
                  background: isDenied ? "rgba(255,77,122,0.15)" : done ? "rgba(74,222,128,0.15)" : isCurrent ? "rgba(250,204,21,0.12)" : "rgba(255,255,255,0.04)",
                  border: `1px solid ${isDenied ? "rgba(255,77,122,0.4)" : done ? "rgba(74,222,128,0.4)" : isCurrent ? "rgba(250,204,21,0.3)" : "rgba(255,255,255,0.08)"}`,
                }}>
                {isDenied ? <X style={{ width: 10, height: 10, color: "#FF4D7A" }} />
                  : done ? <Check style={{ width: 10, height: 10, color: "#4ADE80" }} />
                  : isCurrent ? <div className="w-1.5 h-1.5 rounded-full" style={{ background: "#FACC15" }} />
                  : <div className="w-1.5 h-1.5 rounded-full" style={{ background: "rgba(148,185,230,0.15)" }} />}
              </div>
              <span style={{ fontSize: 8, color: done ? "rgba(148,185,230,0.55)" : "rgba(148,185,230,0.25)", textAlign: "center", marginTop: 3, ...F }}>
                {st.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className="mb-4 h-px" style={{ width: 28, background: i < step ? "rgba(74,222,128,0.3)" : "rgba(255,255,255,0.06)" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Request Card
function SwapCard({ req, currentUser, isManager, onApprove, onDeny, onClaim }) {
  const [expanded, setExpanded] = useState(false);
  const [note, setNote] = useState("");
  const sc = STATUS_CONFIG[req.status] || STATUS_CONFIG.Pending;
  const isMyRequest = req.requesting_employee_name === currentUser?.full_name || req.requester_name === currentUser?.full_name;
  const canClaim = !isMyRequest && (req.status === "pending_cover" || req.status === "open");
  const isPending = req.status === "Pending" || req.status === "pending" || req.status === "pending_approval" || req.status === "pending_cover";

  const shiftDate = req.shift_date || req.requester_shift_date;
  const shiftStart = req.shift_start || req.requester_shift_time?.split("–")[0];
  const shiftEnd = req.shift_end || req.requester_shift_time?.split("–")[1];
  const whoPosted = req.requesting_employee_name || req.requester_name;

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(8,18,42,0.7)", border: `1px solid ${sc.border}22` }}>
      <button className="w-full text-left px-4 py-4 flex items-center gap-3"
        style={{ minHeight: 64 }}
        onClick={() => setExpanded(e => !e)}>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: sc.bg, border: `1px solid ${sc.border}` }}>
          {req.swap_type === "give_away" || req.status === "pending_cover" || req.status === "open"
            ? <Gift style={{ width: 16, height: 16, color: sc.color }} />
            : <ArrowLeftRight style={{ width: 16, height: 16, color: sc.color }} />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", ...F }}>
              {isMyRequest ? "My request" : `${whoPosted}'s shift`}
            </p>
            <StatusBadge status={req.status} />
          </div>
          <p style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", marginTop: 2, ...F }}>
            {shiftDate && format(parseISO(shiftDate), "EEE, MMM d")}
            {shiftStart && ` · ${shiftStart}`}
            {shiftEnd && `–${shiftEnd}`}
          </p>
        </div>
        {canClaim && (
          <span style={{ fontSize: 10, fontWeight: 700, padding: "4px 10px", borderRadius: 99,
            background: "#4ADE80", color: "#050B1E", ...F, flexShrink: 0 }}>
            CLAIM
          </span>
        )}
        <ChevronDown style={{ width: 14, height: 14, color: "rgba(148,185,230,0.3)", transform: expanded ? "rotate(180deg)" : "none", transition: "transform 0.2s", flexShrink: 0 }} />
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          <div className="pt-2">
            <ApprovalStepper status={req.status} />
          </div>

          {sc.next && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl"
              style={{ background: sc.bg, border: `1px solid ${sc.border}` }}>
              <AlertCircle style={{ width: 13, height: 13, color: sc.color, flexShrink: 0 }} />
              <p style={{ fontSize: 12, color: sc.color, fontWeight: 600, ...F }}>{sc.next}</p>
            </div>
          )}

          {req.reason && (
            <p style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", ...F }}>"{req.reason}"</p>
          )}
          {(req.manager_notes || req.review_notes) && (
            <div className="px-3 py-2 rounded-xl"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3, ...F }}>Manager note</p>
              <p style={{ fontSize: 12, color: "rgba(148,185,230,0.7)", ...F }}>{req.review_notes || req.manager_notes}</p>
            </div>
          )}

          {/* Claim button */}
          {canClaim && (
            <button onClick={() => onClaim(req)}
              className="w-full flex items-center justify-center gap-2 rounded-xl font-bold transition-all active:scale-95"
              style={{ background: "#4ADE80", color: "#050B1E", height: 48, fontSize: 14, ...F }}>
              <Check style={{ width: 16, height: 16 }} /> Claim This Shift
            </button>
          )}

          {/* Manager actions */}
          {isManager && isPending && (
            <div className="space-y-2 pt-1">
              <input value={note} onChange={e => setNote(e.target.value)}
                placeholder="Optional note for employee…"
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

// ── New Swap Request Sheet
function NewSwapSheet({ currentUser, myShifts, onClose, onSuccess }) {
  const [selectedShift, setSelectedShift] = useState(null);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit() {
    if (!selectedShift) return;
    setSaving(true);
    await base44.entities.ShiftSwapRequest.create({
      requesting_employee_name: currentUser?.full_name || "",
      requesting_employee_id: currentUser?.id || "",
      shift_id: selectedShift.id,
      shift_date: selectedShift.date,
      shift_start: selectedShift.start_time,
      shift_end: selectedShift.end_time,
      role: selectedShift.position_name || "",
      reason,
      swap_type: "give_away",
      status: "pending_cover",
    });
    setSaving(false);
    setDone(true);
    setTimeout(() => { onSuccess(); onClose(); }, 1600);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-t-3xl overflow-hidden flex flex-col"
        style={{ background: "#070F24", border: "1px solid rgba(56,189,248,0.25)", maxHeight: "88vh" }}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: "rgba(148,185,230,0.3)" }} />
        </div>

        <div className="px-5 pb-6 flex-1 overflow-y-auto space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <p style={{ fontSize: 17, fontWeight: 700, color: "#E2F0FF", ...F }}>Give Away a Shift</p>
              <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>Post it and teammates can claim it</p>
            </div>
            <button onClick={onClose} className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <X style={{ width: 14, height: 14, color: "rgba(148,185,230,0.4)" }} />
            </button>
          </div>

          {/* Select shift */}
          <div>
            <p style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8, ...F }}>
              Select a shift to give away
            </p>
            {myShifts.length === 0 ? (
              <p style={{ fontSize: 13, color: "rgba(148,185,230,0.35)", ...F }}>No upcoming shifts found.</p>
            ) : (
              <div className="space-y-2">
                {myShifts.map(s => (
                  <button key={s.id} onClick={() => setSelectedShift(s)}
                    className="w-full flex items-center gap-3 px-4 rounded-2xl text-left transition-all active:scale-[0.98]"
                    style={{
                      background: selectedShift?.id === s.id ? "rgba(56,189,248,0.1)" : "rgba(255,255,255,0.04)",
                      border: `1px solid ${selectedShift?.id === s.id ? "rgba(56,189,248,0.4)" : "rgba(255,255,255,0.08)"}`,
                      height: 56,
                    }}>
                    <div className="w-9 h-9 rounded-xl flex flex-col items-center justify-center shrink-0"
                      style={{ background: "rgba(56,189,248,0.08)" }}>
                      <span style={{ fontSize: 9, fontWeight: 700, color: "#38BDF8", textTransform: "uppercase", ...F }}>
                        {format(parseISO(s.date), "EEE")}
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 800, color: "#E2F0FF", lineHeight: 1, ...F }}>
                        {format(parseISO(s.date), "d")}
                      </span>
                    </div>
                    <div className="flex-1">
                      <p style={{ fontSize: 13, fontWeight: 600, color: "#E2F0FF", ...F }}>
                        {s.start_time} – {s.end_time}
                      </p>
                      {s.position_name && <p style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>{s.position_name}</p>}
                    </div>
                    {selectedShift?.id === s.id && <Check style={{ width: 16, height: 16, color: "#38BDF8", flexShrink: 0 }} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Reason */}
          <div>
            <p style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8, ...F }}>
              Reason (optional)
            </p>
            <textarea value={reason} onChange={e => setReason(e.target.value)}
              rows={2} placeholder="e.g. Doctor appointment, family event…"
              className="w-full outline-none resize-none rounded-xl px-4 py-3"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.12)", color: "#E2F0FF", fontSize: 13, ...F }} />
          </div>

          {done ? (
            <div className="flex items-center justify-center gap-3 py-4 rounded-2xl"
              style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.25)" }}>
              <Check style={{ width: 20, height: 20, color: "#4ADE80" }} />
              <p style={{ fontSize: 14, fontWeight: 700, color: "#4ADE80", ...F }}>Posted! Your manager will review claims.</p>
            </div>
          ) : (
            <div className="flex gap-3">
              <button onClick={onClose}
                className="flex-1 flex items-center justify-center rounded-xl text-sm font-medium"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)", height: 52, ...F }}>
                Cancel
              </button>
              <button onClick={handleSubmit} disabled={saving || !selectedShift}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl font-bold disabled:opacity-40 transition-all active:scale-95"
                style={{ background: selectedShift ? "#38BDF8" : "rgba(56,189,248,0.2)", color: "#050B1E", height: 52, fontSize: 14, ...F }}>
                {saving ? <Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} /> : <Send style={{ width: 16, height: 16 }} />}
                {saving ? "Posting…" : "Post Shift"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ShiftSwaps() {
  const qc = useQueryClient();
  const [currentUser, setCurrentUser] = useState(null);
  const [filter, setFilter] = useState("all");
  const [showNew, setShowNew] = useState(false);

  useEffect(() => { base44.auth.me().then(setCurrentUser).catch(() => {}); }, []);
  const isManager = currentUser?.role === "admin" || currentUser?.role === "manager" || currentUser?.role === "general_manager";

  const { data: swapRequests = [], isLoading } = useQuery({
    queryKey: ["swap-requests"],
    queryFn: () => base44.entities.ShiftSwapRequest.list("-created_date", 50),
    staleTime: 2 * 60 * 1000,
  });

  const { data: myUpcomingShifts = [] } = useQuery({
    queryKey: ["my-upcoming-shifts", currentUser?.id],
    queryFn: async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const shifts = await base44.entities.ScheduleShift.filter({ employee_id: currentUser.id });
      return shifts.filter(s => s.date >= today && s.status === "published");
    },
    enabled: !!currentUser?.id,
    staleTime: 5 * 60 * 1000,
  });

  const update = useMutation({
    mutationFn: ({ id, data }) => base44.entities.ShiftSwapRequest.update(id, data),
    onSuccess: (_, { action }) => {
      qc.invalidateQueries({ queryKey: ["swap-requests"] });
      toast.success(action === "approve" ? "✓ Swap approved!" : action === "deny" ? "Request denied" : "✓ Shift claimed — pending manager approval");
    },
    onError: () => toast.error("Something went wrong — please try again"),
  });

  function handleApprove(req, note) {
    update.mutate({ id: req.id, action: "approve", data: {
      status: "approved", review_notes: note, manager_notes: note,
      reviewed_at: new Date().toISOString(), reviewed_by_name: currentUser?.full_name || "",
    }});
  }
  function handleDeny(req, note) {
    update.mutate({ id: req.id, action: "deny", data: {
      status: "denied", review_notes: note, manager_notes: note,
      reviewed_at: new Date().toISOString(), reviewed_by_name: currentUser?.full_name || "",
    }});
  }
  function handleClaim(req) {
    update.mutate({ id: req.id, action: "claim", data: {
      covering_employee_name: currentUser?.full_name || "",
      covering_employee_id: currentUser?.id || "",
      status: "pending_approval",
    }});
  }

  // Filter tabs
  const TABS = [
    { id: "all",     label: "All",     badge: swapRequests.length },
    { id: "open",    label: "Open",    badge: swapRequests.filter(r => r.status === "pending_cover" || r.status === "open").length },
    { id: "mine",    label: "Mine",    badge: swapRequests.filter(r => r.requesting_employee_name === currentUser?.full_name || r.requester_name === currentUser?.full_name).length },
    { id: "pending", label: "Pending", badge: swapRequests.filter(r => r.status === "Pending" || r.status === "pending" || r.status === "pending_approval").length },
  ];

  const filtered = swapRequests.filter(req => {
    if (filter === "all") return true;
    if (filter === "open") return req.status === "pending_cover" || req.status === "open";
    if (filter === "mine") return req.requesting_employee_name === currentUser?.full_name || req.requester_name === currentUser?.full_name;
    if (filter === "pending") return req.status === "Pending" || req.status === "pending" || req.status === "pending_approval";
    return true;
  });

  const openCount = swapRequests.filter(r => r.status === "pending_cover" || r.status === "open").length;

  return (
    <div className="min-h-screen pb-24 max-w-lg mx-auto px-4 py-5 space-y-4" style={{ ...F }}>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: "#E2F0FF", ...F }}>Shift Board</h1>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", ...F, marginTop: 2 }}>
            {openCount > 0
              ? <span style={{ color: "#4ADE80", fontWeight: 600 }}>{openCount} open shift{openCount > 1 ? "s" : ""} to claim</span>
              : "Swaps, gives & open shifts"}
          </p>
        </div>
        <button onClick={() => setShowNew(true)}
          className="flex items-center gap-2 px-4 rounded-xl font-bold transition-all active:scale-95"
          style={{ background: "#38BDF8", color: "#050B1E", height: 44, fontSize: 13, ...F }}>
          <Gift style={{ width: 16, height: 16 }} /> Give Away
        </button>
      </div>

      {/* Banner: open shifts available */}
      {openCount > 0 && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-2xl"
          style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.25)" }}>
          <Store style={{ width: 16, height: 16, color: "#4ADE80", flexShrink: 0 }} />
          <div>
            <p style={{ fontSize: 13, fontWeight: 700, color: "#4ADE80", ...F }}>
              {openCount} shift{openCount > 1 ? "s are" : " is"} up for grabs!
            </p>
            <p style={{ fontSize: 11, color: "rgba(74,222,128,0.6)", ...F }}>Tap a card below to claim it</p>
          </div>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-1 p-1 rounded-2xl" style={{ background: "rgba(8,18,42,0.8)", border: "1px solid rgba(56,189,248,0.1)" }}>
        {TABS.map(t => {
          const isActive = filter === t.id;
          return (
            <button key={t.id} onClick={() => setFilter(t.id)}
              className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-medium transition-all"
              style={{
                background: isActive ? "rgba(56,189,248,0.12)" : "transparent",
                border: `1px solid ${isActive ? "rgba(56,189,248,0.3)" : "transparent"}`,
                color: isActive ? "#38BDF8" : "rgba(148,185,230,0.4)",
              }}>
              {t.label}
              {t.badge > 0 && (
                <span style={{ fontSize: 9, fontWeight: 700, padding: "1px 5px", borderRadius: 99,
                  background: isActive ? "rgba(56,189,248,0.2)" : "rgba(255,255,255,0.06)",
                  color: isActive ? "#38BDF8" : "rgba(148,185,230,0.4)", ...F }}>
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 style={{ width: 28, height: 28, color: "#38BDF8", animation: "spin 1s linear infinite" }} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-14 text-center rounded-3xl space-y-3"
          style={{ background: "rgba(255,255,255,0.02)", border: "1px dashed rgba(56,189,248,0.1)" }}>
          <ArrowLeftRight style={{ width: 36, height: 36, color: "rgba(56,189,248,0.2)", margin: "0 auto" }} />
          <p style={{ fontSize: 15, fontWeight: 700, color: "rgba(148,185,230,0.5)", ...F }}>
            {filter === "open" ? "No open shifts right now" : "Nothing here yet"}
          </p>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.3)", ...F }}>
            {filter === "mine" ? "Give away a shift to get started" : "Check back later"}
          </p>
          {filter === "mine" && (
            <button onClick={() => setShowNew(true)}
              className="px-5 rounded-xl text-sm font-semibold"
              style={{ background: "rgba(56,189,248,0.1)", color: "#38BDF8", border: "1px solid rgba(56,189,248,0.2)", height: 40 }}>
              Give Away a Shift
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(req => (
            <SwapCard key={req.id} req={req} currentUser={currentUser} isManager={isManager}
              onApprove={handleApprove} onDeny={handleDeny} onClaim={handleClaim} />
          ))}
        </div>
      )}

      {showNew && (
        <NewSwapSheet
          currentUser={currentUser}
          myShifts={myUpcomingShifts}
          onClose={() => setShowNew(false)}
          onSuccess={() => qc.invalidateQueries({ queryKey: ["swap-requests"] })} />
      )}
    </div>
  );
}