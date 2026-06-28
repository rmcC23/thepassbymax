/**
 * Override Confirm Modal
 * Used for M1 (availability/PTO) and M4 (published edit) overrides.
 * Requires manager to supply a reason + confirm before proceeding.
 */
import { useState } from "react";
import { AlertTriangle, X, Check, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";

const F = { fontFamily: "Inter, sans-serif" };

export default function OverrideConfirmModal({ conflict, onConfirm, onCancel, saving }) {
  const [reason, setReason] = useState("");

  const MIN_LEN = 25;
  const charCount = reason.trim().length;
  const isValid = charCount >= MIN_LEN;

  const borderColor =
    conflict.type === "published_edit" ? "rgba(239,68,68,0.3)" :
    conflict.type === "pto" ? "rgba(239,68,68,0.3)" : "rgba(245,158,11,0.3)";

  const accentColor =
    conflict.type === "published_edit" ? "#EF4444" :
    conflict.type === "pto" ? "#EF4444" : "#F59E0B";

  return (
    <div className="fixed inset-0 z-[500] flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(14px)" }}
      onClick={e => e.target === e.currentTarget && onCancel()}>
      <div className="w-full max-w-lg rounded-t-3xl flex flex-col"
        style={{ background: "#060D22", border: `1px solid ${borderColor}`, animation: "sbv9-up 0.22s ease" }}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: "rgba(255,255,255,0.15)" }} />
        </div>

        <div className="flex items-center gap-3 px-5 py-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: `${accentColor}18`, border: `1px solid ${accentColor}50` }}>
            <AlertTriangle style={{ width: 17, height: 17, color: accentColor }} />
          </div>
          <div className="flex-1 min-w-0">
            <p style={{ fontSize: 16, fontWeight: 800, color: "#E2F0FF", ...F }}>{conflict.title}</p>
            <p style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", marginTop: 2, ...F }}>{conflict.detail}</p>
          </div>
          <button onClick={onCancel} className="w-8 h-8 flex items-center justify-center rounded-xl shrink-0"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <X style={{ width: 14, height: 14, color: "rgba(148,185,230,0.5)" }} />
          </button>
        </div>

        <div className="px-5 py-4 space-y-3">
          <p style={{ fontSize: 13, color: "rgba(148,185,230,0.7)", ...F }}>
            To override this restriction, provide a reason. This will be logged.
          </p>
          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", display: "block", marginBottom: 5, ...F }}>
              Override Reason *
            </label>
            <textarea
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. Employee requested this shift, coverage emergency..."
              rows={3}
              className="w-full px-4 py-3 rounded-xl outline-none text-sm font-medium resize-none"
              style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${isValid ? "rgba(0,229,255,0.25)" : "rgba(255,255,255,0.1)"}`, color: "#E2F0FF", colorScheme: "dark", ...F }}
            />
            <div className="flex items-center justify-between mt-2">
              <p style={{ fontSize: 11, color: !isValid && charCount > 0 ? "rgba(245,158,11,0.8)" : "rgba(148,185,230,0.35)", ...F }}>
                {!isValid && charCount > 0 ? "Please provide additional detail before saving." : " "}
              </p>
              <span style={{ fontSize: 11, fontWeight: 600, color: isValid ? "rgba(74,222,128,0.8)" : charCount > 0 ? "rgba(245,158,11,0.7)" : "rgba(148,185,230,0.35)", ...F }}>
                {charCount} / {MIN_LEN}
              </span>
            </div>
          </div>
        </div>

        <div className="px-5 pb-8 flex gap-3">
          <button onClick={onCancel}
            className="flex-1 py-3.5 rounded-2xl font-semibold text-sm"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(148,185,230,0.6)", ...F }}>
            Cancel
          </button>
          <button
            onClick={() => isValid && onConfirm(reason.trim())}
            disabled={!isValid || saving}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm disabled:opacity-40 active:scale-[0.98]"
            style={{ background: `linear-gradient(135deg,${accentColor}cc,${accentColor})`, color: "#fff", ...F }}>
            {saving
              ? <Loader2 style={{ width: 15, height: 15, animation: "sbv9-spin 1s linear infinite" }} />
              : <Check style={{ width: 15, height: 15 }} />}
            Override & Save
          </button>
        </div>
      </div>
    </div>
  );
}