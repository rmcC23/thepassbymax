/**
 * ExceptionDetailPanel
 * Side panel showing full exception detail + review mode editing + approval workflow.
 * NEVER touches migrated production records.
 * ONLY updates MigrationExceptionRegister after explicit user confirmation.
 */
import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import {
  X, AlertTriangle, CheckCircle2, Clock, Edit3, ShieldCheck,
  ChevronRight, Loader2, Check, History, XCircle
} from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

const SEVERITY_COLORS = {
  critical: { color: "#EF4444", bg: "rgba(239,68,68,0.1)", border: "rgba(239,68,68,0.3)" },
  high:     { color: "#F97316", bg: "rgba(249,115,22,0.1)", border: "rgba(249,115,22,0.3)" },
  medium:   { color: "#F59E0B", bg: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.3)" },
  low:      { color: "#22C55E", bg: "rgba(34,197,94,0.1)",  border: "rgba(34,197,94,0.3)" },
};

const STATUS_COLORS = {
  open:      { color: "#F59E0B", label: "Open" },
  in_review: { color: "#38BDF8", label: "In Review" },
  resolved:  { color: "#22C55E", label: "Resolved" },
  wont_fix:  { color: "#64748B", label: "Won't Fix" },
};

const EXCEPTION_LABELS = {
  missing_position:       "Missing Position",
  invalid_position_value: "Invalid Position Value",
  missing_department:     "Missing Department",
  employee_collision:     "Employee Collision",
  employee_no_match:      "Employee No Match",
  missing_hourly_rate:    "Missing Hourly Rate",
  ambiguous_department_name: "Ambiguous Department",
  other:                  "Other",
};

// Fields allowed to be edited per exception type — never expose unrelated fields
const EDITABLE_FIELDS = {
  missing_position:       ["corrected_value"],
  invalid_position_value: ["corrected_value"],
  missing_department:     ["corrected_value"],
  employee_collision:     ["corrected_value", "resolution_notes"],
  employee_no_match:      ["corrected_value", "resolution_notes"],
  missing_hourly_rate:    ["corrected_value"],
  ambiguous_department_name: ["corrected_value", "resolution_notes"],
  other:                  ["corrected_value", "resolution_notes"],
};

const FIELD_LABELS = {
  corrected_value: "Corrected Value",
  resolution_notes: "Resolution Notes",
};

const FIELD_HINTS = {
  missing_position:       "Enter the correct position name (e.g. Line Cook, Server)",
  invalid_position_value: "Enter a valid position name from your approved position list",
  missing_department:     "Enter the correct department name (e.g. Kitchen, Service, Bar)",
  employee_collision:     "Enter the exact Employee ID or full name to disambiguate",
  employee_no_match:      "Enter the matching Employee ID or leave blank to skip",
  missing_hourly_rate:    "Enter the hourly rate as a number (e.g. 18.50)",
  ambiguous_department_name: "Enter the canonical department name",
  other:                  "Enter the corrected value",
};

function Field({ label, value, mono }) {
  return (
    <div className="flex flex-col gap-1">
      <p style={{ fontSize: 10, fontWeight: 600, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>{label}</p>
      <p style={{ fontSize: 13, color: value ? "#E2F0FF" : "rgba(148,185,230,0.3)", fontFamily: mono ? "JetBrains Mono, monospace" : "Inter, sans-serif", wordBreak: "break-all" }}>
        {value || "—"}
      </p>
    </div>
  );
}

function AuditEntry({ entry, index }) {
  return (
    <div className="flex flex-col gap-1 px-3 py-2.5 rounded-xl"
      style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <div className="flex items-center justify-between">
        <span style={{ fontSize: 11, fontWeight: 700, color: "#E2F0FF", ...F }}>{entry.action || "Update"}</span>
        <span style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", fontFamily: "JetBrains Mono, monospace" }}>
          {entry.timestamp ? new Date(entry.timestamp).toLocaleString() : "—"}
        </span>
      </div>
      {entry.approved_by && (
        <p style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>By: {entry.approved_by}</p>
      )}
      {entry.previous_value && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span style={{ fontSize: 10, color: "rgba(148,185,230,0.35)", ...F }}>Before:</span>
          <code style={{ fontSize: 10, color: "#F97316", background: "rgba(249,115,22,0.08)", borderRadius: 4, padding: "0 4px" }}>{entry.previous_value}</code>
          <span style={{ fontSize: 10, color: "rgba(148,185,230,0.35)" }}>→</span>
          <code style={{ fontSize: 10, color: "#22C55E", background: "rgba(34,197,94,0.08)", borderRadius: 4, padding: "0 4px" }}>{entry.new_value}</code>
        </div>
      )}
      {entry.reason && <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>{entry.reason}</p>}
      {entry.validation_result && (
        <span style={{ fontSize: 9, fontWeight: 700, color: entry.validation_result === "passed" ? "#22C55E" : "#EF4444",
          background: entry.validation_result === "passed" ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
          borderRadius: 4, padding: "1px 5px", display: "inline-block", width: "fit-content", ...F }}>
          Validation: {entry.validation_result}
        </span>
      )}
    </div>
  );
}

async function runValidation(exception, correctedValue) {
  const errors = [];
  const type = exception.exception_type;

  if (!correctedValue || correctedValue.trim() === "") {
    errors.push("Corrected value cannot be empty.");
    return errors;
  }

  if (type === "missing_hourly_rate" || type === "invalid_position_value" && correctedValue.match(/^\d/)) {
    // For hourly rate — check it's a valid number
    const num = parseFloat(correctedValue);
    if (isNaN(num) || num <= 0 || num > 200) {
      errors.push(`Hourly rate must be a valid number between 0 and 200. Got: "${correctedValue}"`);
    }
  }

  if (type === "employee_collision") {
    if (correctedValue.trim().length < 3) {
      errors.push("Employee identifier must be at least 3 characters.");
    }
  }

  // Position / dept — check against DB
  if (type === "missing_position" || type === "invalid_position_value") {
    try {
      const positions = await base44.entities.Position.filter({});
      const names = positions.map(p => (p.name || "").toLowerCase());
      if (!names.includes(correctedValue.trim().toLowerCase())) {
        // Soft warning, not block — position might be new
        errors.push(`Warning: "${correctedValue}" not found in Positions list. Verify this is a valid position.`);
      }
    } catch (_) { /* non-blocking */ }
  }

  if (type === "missing_department" || type === "ambiguous_department_name") {
    try {
      const depts = await base44.entities.Department.filter({});
      const names = depts.map(d => (d.name || "").toLowerCase());
      if (!names.includes(correctedValue.trim().toLowerCase())) {
        errors.push(`Warning: "${correctedValue}" not found in Departments list. Verify this is a valid department.`);
      }
    } catch (_) { /* non-blocking */ }
  }

  return errors;
}

export default function ExceptionDetailPanel({ exception, onClose, onResolved, currentUser }) {
  const [reviewMode, setReviewMode] = useState(false);
  const [editValues, setEditValues] = useState({});
  const [resolutionMethod, setResolutionMethod] = useState("manual_correction");
  const [step, setStep] = useState("view"); // view | edit | approve | confirm | validating | done
  const [validationErrors, setValidationErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [showAudit, setShowAudit] = useState(false);

  useEffect(() => {
    setReviewMode(false);
    setStep("view");
    setEditValues({});
    setValidationErrors([]);
    setShowAudit(false);
  }, [exception?.id]);

  if (!exception) return null;

  const sev = SEVERITY_COLORS[exception.severity] || SEVERITY_COLORS.medium;
  const sta = STATUS_COLORS[exception.resolution_status] || STATUS_COLORS.open;
  const editableFields = EDITABLE_FIELDS[exception.exception_type] || ["corrected_value", "resolution_notes"];
  const auditTrail = exception.audit_trail || [];
  const isResolved = exception.resolution_status === "resolved" || exception.resolution_status === "wont_fix";

  function enterReviewMode() {
    setEditValues({
      corrected_value: exception.corrected_value || "",
      resolution_notes: exception.resolution_notes || "",
    });
    setReviewMode(true);
    setStep("edit");
    setValidationErrors([]);
  }

  async function handleApprove() {
    setStep("validating");
    setValidationErrors([]);
    const errors = await runValidation(exception, editValues.corrected_value);
    if (errors.some(e => !e.startsWith("Warning:"))) {
      setValidationErrors(errors);
      setStep("edit");
      return;
    }
    setValidationErrors(errors); // keep warnings visible
    setStep("confirm");
  }

  async function handleConfirm() {
    setSaving(true);
    const now = new Date().toISOString();
    const approver = currentUser?.full_name || currentUser?.email || "System";

    const newAuditEntry = {
      action: "Resolution Approved",
      previous_value: exception.corrected_value || exception.original_value || "—",
      new_value: editValues.corrected_value || "—",
      approved_by: approver,
      timestamp: now,
      reason: editValues.resolution_notes || "Manual correction",
      validation_result: validationErrors.some(e => !e.startsWith("Warning:")) ? "failed" : "passed",
    };

    const updatedAudit = [...auditTrail, newAuditEntry];

    await base44.entities.MigrationExceptionRegister.update(exception.id, {
      resolution_status: "resolved",
      resolution_method: resolutionMethod,
      corrected_value: editValues.corrected_value || "",
      resolution_notes: editValues.resolution_notes || "",
      approved_by: approver,
      approved_timestamp: now,
      date_resolved: now,
      validation_result: newAuditEntry.validation_result,
      validation_errors: validationErrors.length ? JSON.stringify(validationErrors) : "",
      audit_trail: updatedAudit,
    });

    setSaving(false);
    setStep("done");
    onResolved && onResolved(exception.id);
  }

  async function handleWontFix() {
    setSaving(true);
    const now = new Date().toISOString();
    const approver = currentUser?.full_name || currentUser?.email || "System";
    const newAuditEntry = {
      action: "Marked Won't Fix",
      previous_value: exception.resolution_status,
      new_value: "wont_fix",
      approved_by: approver,
      timestamp: now,
      reason: editValues.resolution_notes || "Intentionally skipped",
      validation_result: "passed",
    };
    await base44.entities.MigrationExceptionRegister.update(exception.id, {
      resolution_status: "wont_fix",
      resolution_method: "wont_fix",
      approved_by: approver,
      approved_timestamp: now,
      date_resolved: now,
      resolution_notes: editValues.resolution_notes || "Intentionally skipped",
      audit_trail: [...auditTrail, newAuditEntry],
    });
    setSaving(false);
    setStep("done");
    onResolved && onResolved(exception.id);
  }

  return (
    <div className="flex flex-col h-full" style={{ fontFamily: "Inter, sans-serif", background: "rgba(4,8,22,0.99)", borderLeft: "1px solid rgba(0,229,255,0.12)" }}>

      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 shrink-0"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex items-center gap-2.5">
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: sev.color, boxShadow: `0 0 6px ${sev.color}` }}/>
          <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F }}>{EXCEPTION_LABELS[exception.exception_type] || exception.exception_type}</p>
          <span style={{ fontSize: 10, fontWeight: 700, color: sta.color, background: `${sta.color}18`, border: `1px solid ${sta.color}40`, borderRadius: 4, padding: "1px 6px", ...F }}>
            {sta.label}
          </span>
        </div>
        <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
          <X style={{ width: 12, height: 12, color: "rgba(148,185,230,0.5)" }}/>
        </button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5" style={{ scrollbarWidth: "none" }}>

        {/* Done state */}
        {step === "done" && (
          <div className="flex flex-col items-center gap-3 py-8">
            <div className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{ background: "rgba(34,197,94,0.12)", border: "2px solid rgba(34,197,94,0.4)" }}>
              <CheckCircle2 style={{ width: 24, height: 24, color: "#22C55E" }}/>
            </div>
            <p style={{ fontSize: 15, fontWeight: 700, color: "#22C55E", ...F }}>Exception Resolved</p>
            <p style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", textAlign: "center", ...F }}>
              MigrationExceptionRegister updated with full audit trail.
            </p>
          </div>
        )}

        {step !== "done" && (
          <>
            {/* Source Record */}
            <div className="space-y-3 rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: "rgba(148,185,230,0.35)", textTransform: "uppercase", letterSpacing: "0.15em", ...F }}>Source Record</p>
              <Field label="Entity Type" value={exception.source_entity_type}/>
              <Field label="Record ID" value={exception.source_record_id} mono/>
              <Field label="Detected During" value={exception.detected_during}/>
              <Field label="Migration Batch" value={exception.migration_batch}/>
              <Field label="Detected At" value={exception.detected_at ? new Date(exception.detected_at).toLocaleString() : null}/>
            </div>

            {/* Exception Info */}
            <div className="space-y-3 rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: "rgba(148,185,230,0.35)", textTransform: "uppercase", letterSpacing: "0.15em", ...F }}>Exception Details</p>
              <div className="flex items-center gap-2">
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 10, fontWeight: 600, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 2, ...F }}>Severity</p>
                  <span style={{ fontSize: 12, fontWeight: 700, color: sev.color, background: sev.bg, border: `1px solid ${sev.border}`, borderRadius: 6, padding: "2px 8px", ...F }}>
                    {exception.severity?.toUpperCase()}
                  </span>
                </div>
              </div>
              <Field label="Original Value" value={exception.original_value || exception.resolution_notes}/>
              {exception.affected_fields?.length > 0 && (
                <div>
                  <p style={{ fontSize: 10, fontWeight: 600, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4, ...F }}>Affected Fields</p>
                  <div className="flex flex-wrap gap-1.5">
                    {exception.affected_fields.map(f => (
                      <code key={f} style={{ fontSize: 10, color: "#38BDF8", background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.2)", borderRadius: 4, padding: "1px 6px" }}>{f}</code>
                    ))}
                  </div>
                </div>
              )}
              {exception.recommended_resolution && (
                <div className="rounded-xl px-3 py-2.5"
                  style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)" }}>
                  <p style={{ fontSize: 10, fontWeight: 600, color: "#00E5FF", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 2, ...F }}>Recommended Resolution</p>
                  <p style={{ fontSize: 12, color: "rgba(226,240,255,0.8)", ...F }}>{exception.recommended_resolution}</p>
                </div>
              )}
            </div>

            {/* Current Resolution */}
            {isResolved && step !== "edit" && (
              <div className="space-y-3 rounded-2xl p-4" style={{ background: "rgba(34,197,94,0.04)", border: "1px solid rgba(34,197,94,0.2)" }}>
                <p style={{ fontSize: 10, fontWeight: 700, color: "rgba(34,197,94,0.6)", textTransform: "uppercase", letterSpacing: "0.15em", ...F }}>Resolution</p>
                <Field label="Corrected Value" value={exception.corrected_value}/>
                <Field label="Method" value={exception.resolution_method?.replace("_", " ")}/>
                <Field label="Approved By" value={exception.approved_by}/>
                <Field label="Approved At" value={exception.approved_timestamp ? new Date(exception.approved_timestamp).toLocaleString() : null}/>
                {exception.resolution_notes && <Field label="Notes" value={exception.resolution_notes}/>}
                <Field label="Validation" value={exception.validation_result?.toUpperCase()}/>
              </div>
            )}

            {/* REVIEW MODE — Edit fields */}
            {reviewMode && (step === "edit" || step === "confirm" || step === "validating") && (
              <div className="space-y-4 rounded-2xl p-4" style={{ background: "rgba(0,229,255,0.04)", border: "1px solid rgba(0,229,255,0.2)" }}>
                <p style={{ fontSize: 10, fontWeight: 700, color: "#00E5FF", textTransform: "uppercase", letterSpacing: "0.15em", ...F }}>Review Mode — Approved Correction Fields Only</p>

                {/* Resolution Method */}
                <div>
                  <label style={{ fontSize: 10, fontWeight: 600, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", display: "block", marginBottom: 5, ...F }}>Resolution Method</label>
                  <select
                    value={resolutionMethod}
                    onChange={e => setResolutionMethod(e.target.value)}
                    disabled={step === "confirm"}
                    className="w-full px-3 rounded-xl outline-none text-sm"
                    style={{ height: 40, background: "rgba(0,229,255,0.06)", border: "1px solid rgba(0,229,255,0.2)", color: "#E2F0FF", colorScheme: "dark", ...F }}>
                    <option value="manual_correction">Manual Correction</option>
                    <option value="mapping">Mapping</option>
                    <option value="skip">Skip</option>
                  </select>
                </div>

                {editableFields.map(field => (
                  <div key={field}>
                    <label style={{ fontSize: 10, fontWeight: 600, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", display: "block", marginBottom: 5, ...F }}>
                      {FIELD_LABELS[field] || field}
                    </label>
                    {field === "resolution_notes" ? (
                      <textarea
                        value={editValues[field] || ""}
                        onChange={e => setEditValues(v => ({ ...v, [field]: e.target.value }))}
                        disabled={step === "confirm"}
                        rows={3}
                        placeholder="Reason for this correction..."
                        className="w-full px-3 py-2.5 rounded-xl outline-none text-sm resize-none"
                        style={{ background: "rgba(0,229,255,0.06)", border: "1px solid rgba(0,229,255,0.2)", color: "#E2F0FF", colorScheme: "dark", ...F }}/>
                    ) : (
                      <input
                        value={editValues[field] || ""}
                        onChange={e => setEditValues(v => ({ ...v, [field]: e.target.value }))}
                        disabled={step === "confirm"}
                        placeholder={FIELD_HINTS[exception.exception_type] || "Enter corrected value"}
                        className="w-full px-3 rounded-xl outline-none text-sm"
                        style={{ height: 40, background: "rgba(0,229,255,0.06)", border: "1px solid rgba(0,229,255,0.2)", color: "#E2F0FF", colorScheme: "dark", ...F }}/>
                    )}
                  </div>
                ))}

                {/* Validation errors */}
                {validationErrors.length > 0 && (
                  <div className="space-y-1.5">
                    {validationErrors.map((e, i) => (
                      <div key={i} className="flex items-start gap-2 px-3 py-2 rounded-xl"
                        style={{ background: e.startsWith("Warning:") ? "rgba(245,158,11,0.08)" : "rgba(239,68,68,0.08)",
                          border: `1px solid ${e.startsWith("Warning:") ? "rgba(245,158,11,0.3)" : "rgba(239,68,68,0.3)"}` }}>
                        <AlertTriangle style={{ width: 12, height: 12, color: e.startsWith("Warning:") ? "#F59E0B" : "#EF4444", marginTop: 1, flexShrink: 0 }}/>
                        <span style={{ fontSize: 11, color: e.startsWith("Warning:") ? "rgba(245,158,11,0.9)" : "rgba(239,68,68,0.9)", ...F }}>{e}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Confirm summary */}
                {step === "confirm" && (
                  <div className="rounded-xl px-4 py-3 space-y-2"
                    style={{ background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.25)" }}>
                    <p style={{ fontSize: 12, fontWeight: 700, color: "#22C55E", ...F }}>Confirm Approval</p>
                    <p style={{ fontSize: 11, color: "rgba(148,185,230,0.6)", ...F }}>
                      This will update <strong style={{ color: "#E2F0FF" }}>MigrationExceptionRegister</strong> only.
                      No production records will be modified.
                    </p>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>Corrected Value:</span>
                        <code style={{ fontSize: 10, color: "#22C55E", background: "rgba(34,197,94,0.08)", borderRadius: 4, padding: "0 4px" }}>{editValues.corrected_value || "—"}</code>
                      </div>
                      <div className="flex items-center gap-2">
                        <span style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>Method:</span>
                        <span style={{ fontSize: 10, color: "#E2F0FF", ...F }}>{resolutionMethod.replace(/_/g, " ")}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Audit Trail */}
            {auditTrail.length > 0 && (
              <div>
                <button onClick={() => setShowAudit(a => !a)}
                  className="flex items-center gap-2 mb-2 active:opacity-70">
                  <History style={{ width: 13, height: 13, color: "rgba(148,185,230,0.4)" }}/>
                  <span style={{ fontSize: 11, fontWeight: 600, color: "rgba(148,185,230,0.5)", ...F }}>Audit History ({auditTrail.length})</span>
                  <ChevronRight style={{ width: 11, height: 11, color: "rgba(148,185,230,0.3)", transform: showAudit ? "rotate(90deg)" : "none", transition: "transform 0.2s" }}/>
                </button>
                {showAudit && (
                  <div className="space-y-2">
                    {[...auditTrail].reverse().map((entry, i) => (
                      <AuditEntry key={i} entry={entry} index={i}/>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Action Footer */}
      {step !== "done" && !isResolved && (
        <div className="shrink-0 px-5 py-4 space-y-2.5" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          {step === "view" && !reviewMode && (
            <div className="flex gap-2.5">
              <button onClick={enterReviewMode}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm active:scale-[0.98]"
                style={{ background: "linear-gradient(135deg,#1d4ed8,#2563eb)", color: "#fff", ...F }}>
                <Edit3 style={{ width: 14, height: 14 }}/> Enter Review Mode
              </button>
              <button onClick={() => { setReviewMode(true); handleWontFix(); }}
                disabled={saving}
                className="px-4 py-3 rounded-2xl font-semibold text-sm active:scale-95 disabled:opacity-40"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", color: "rgba(148,185,230,0.5)", ...F }}>
                Won't Fix
              </button>
            </div>
          )}
          {step === "edit" && (
            <div className="flex gap-2.5">
              <button onClick={() => { setReviewMode(false); setStep("view"); setValidationErrors([]); }}
                className="flex-1 py-3 rounded-2xl font-semibold text-sm"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", color: "rgba(148,185,230,0.5)", ...F }}>
                Cancel
              </button>
              <button onClick={handleApprove}
                disabled={!editValues.corrected_value?.trim()}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm active:scale-[0.98] disabled:opacity-35"
                style={{ background: "linear-gradient(135deg,#059669,#047857)", color: "#fff", ...F }}>
                <ShieldCheck style={{ width: 14, height: 14 }}/> Approve →
              </button>
            </div>
          )}
          {step === "validating" && (
            <div className="flex items-center justify-center gap-2 py-3">
              <Loader2 style={{ width: 14, height: 14, color: "#00E5FF", animation: "spin 1s linear infinite" }}/>
              <span style={{ fontSize: 13, color: "rgba(148,185,230,0.6)", ...F }}>Running validation…</span>
            </div>
          )}
          {step === "confirm" && (
            <div className="flex gap-2.5">
              <button onClick={() => setStep("edit")}
                className="flex-1 py-3 rounded-2xl font-semibold text-sm"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", color: "rgba(148,185,230,0.5)", ...F }}>
                Edit
              </button>
              <button onClick={handleConfirm} disabled={saving}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm active:scale-[0.98] disabled:opacity-40"
                style={{ background: "linear-gradient(135deg,#22C55E88,#16a34a)", color: "#fff", boxShadow: "0 0 20px rgba(34,197,94,0.35)", ...F }}>
                {saving ? <Loader2 style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }}/> : <Check style={{ width: 14, height: 14 }}/>}
                {saving ? "Saving…" : "Confirm & Apply"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Already resolved footer */}
      {isResolved && step !== "done" && (
        <div className="shrink-0 px-5 py-3" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="flex items-center gap-2 justify-center">
            <CheckCircle2 style={{ width: 13, height: 13, color: "#22C55E" }}/>
            <span style={{ fontSize: 12, color: "rgba(34,197,94,0.7)", ...F }}>Resolution recorded — audit trail preserved</span>
          </div>
        </div>
      )}
    </div>
  );
}