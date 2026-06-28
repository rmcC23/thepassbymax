/**
 * RollbackCenter — Section 6: Rollback status overview.
 * Execution remains permanently disabled in this UI.
 */
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Lock, CheckCircle2, AlertTriangle, XCircle, Loader2, RotateCcw } from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

function StatusPill({ status, label }) {
  const colors = {
    ready:    { c: "#22C55E", bg: "rgba(34,197,94,0.1)",   b: "rgba(34,197,94,0.3)" },
    warning:  { c: "#F59E0B", bg: "rgba(245,158,11,0.1)",  b: "rgba(245,158,11,0.3)" },
    blocked:  { c: "#EF4444", bg: "rgba(239,68,68,0.1)",   b: "rgba(239,68,68,0.3)" },
    unknown:  { c: "#64748B", bg: "rgba(100,116,139,0.1)", b: "rgba(100,116,139,0.3)" },
  };
  const cfg = colors[status] || colors.unknown;
  return (
    <span style={{ fontSize: 10, fontWeight: 700, color: cfg.c, background: cfg.bg,
      border: `1px solid ${cfg.b}`, borderRadius: 5, padding: "1px 7px", ...F }}>
      {label}
    </span>
  );
}

export default function RollbackCenter() {
  const { data: steps = [], isLoading: l1 } = useQuery({
    queryKey: ["rb-steps"],
    queryFn: () => base44.entities.MigrationStep.filter({ status: "completed" }),
    staleTime: 30000,
  });
  const { data: snapshots = [], isLoading: l2 } = useQuery({
    queryKey: ["rb-snapshots"],
    queryFn: () => base44.entities.MigrationSnapshot.list("-created_at", 100),
    staleTime: 30000,
  });
  const { data: crosswalks = [], isLoading: l3 } = useQuery({
    queryKey: ["rb-crosswalks"],
    queryFn: () => base44.entities.MigrationCrosswalk.list("-created_at", 500),
    staleTime: 60000,
  });
  const { data: exceptions = [], isLoading: l4 } = useQuery({
    queryKey: ["rb-exceptions"],
    queryFn: () => base44.entities.MigrationExceptionRegister.filter({}),
    staleTime: 20000,
  });

  const loading = l1 || l2 || l3 || l4;

  const rollbackBatches = steps.map(step => {
    const stepSnapshots = snapshots.filter(s => s.migration_step === step.step_key);
    const stepCrosswalk = crosswalks.filter(c => c.migration_step === step.step_key);
    const activeCw = stepCrosswalk.filter(c => !c.is_voided);
    const stepExceptions = exceptions.filter(e => e.detected_during?.includes(step.step_key));
    const openExceptions = stepExceptions.filter(e => e.resolution_status === "open" || e.resolution_status === "in_review");

    const snapshotStatus = stepSnapshots.some(s => s.status === "active") ? "ready" : "blocked";
    const validationStatus = openExceptions.length > 0 ? "warning" : "ready";
    const overallReady = snapshotStatus === "ready" && openExceptions.length === 0;

    return {
      step,
      snapshots: stepSnapshots,
      activeCw: activeCw.length,
      totalCw: stepCrosswalk.length,
      openExceptions: openExceptions.length,
      snapshotStatus,
      validationStatus,
      overallReady,
      estimatedRecords: activeCw.length,
    };
  });

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <Loader2 style={{ width: 20, height: 20, color: "#00E5FF", animation: "spin 1s linear infinite" }}/>
    </div>
  );

  return (
    <div>
      <div className="flex items-center gap-2 mb-4 px-4 py-2.5 rounded-xl"
        style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)" }}>
        <Lock style={{ width: 12, height: 12, color: "#EF4444", flexShrink: 0 }}/>
        <p style={{ fontSize: 12, color: "rgba(239,68,68,0.8)", ...F }}>
          Rollback execution is permanently disabled in this UI. All rollback operations must be triggered from the Migration Engine with administrative authorization.
        </p>
      </div>

      {rollbackBatches.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 rounded-2xl"
          style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <RotateCcw style={{ width: 24, height: 24, color: "rgba(148,185,230,0.2)" }}/>
          <p style={{ fontSize: 13, color: "rgba(148,185,230,0.35)", ...F }}>No completed migrations available for rollback assessment</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rollbackBatches.map(({ step, snapshots: snaps, activeCw, totalCw, openExceptions, snapshotStatus, validationStatus, overallReady, estimatedRecords }) => (
            <div key={step.id} className="rounded-2xl p-4"
              style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${overallReady ? "rgba(255,255,255,0.08)" : "rgba(245,158,11,0.2)"}` }}>
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", fontFamily: "JetBrains Mono,monospace" }}>{step.step_key}</p>
                  <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", marginTop: 1, ...F }}>
                    Completed: {step.completed_at ? new Date(step.completed_at).toLocaleString() : "—"} · By: {step.triggered_by || "system"}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusPill status={overallReady ? "ready" : "warning"} label={overallReady ? "Rollback Ready" : "Not Ready"}/>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {[
                  { label: "Rollback Status",      value: overallReady ? "Ready" : "Blocked", status: overallReady ? "ready" : "blocked" },
                  { label: "Snapshot Available",    value: snaps.length > 0 ? `${snaps.length} snapshot${snaps.length !== 1 ? "s" : ""}` : "None", status: snapshotStatus },
                  { label: "Crosswalk Status",      value: `${activeCw} active / ${totalCw} total`, status: "ready" },
                  { label: "Open Exceptions",       value: openExceptions > 0 ? `${openExceptions} blocking` : "None", status: openExceptions > 0 ? "warning" : "ready" },
                  { label: "Validation Status",     value: validationStatus === "ready" ? "Passed" : "Warnings", status: validationStatus },
                  { label: "Estimated Records",     value: `~${estimatedRecords}`, status: "unknown" },
                ].map(r => {
                  const colors = { ready: "#22C55E", warning: "#F59E0B", blocked: "#EF4444", unknown: "#64748B" };
                  return (
                    <div key={r.label} className="rounded-xl px-3 py-2"
                      style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
                      <p style={{ fontSize: 9, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.08em", ...F }}>{r.label}</p>
                      <p style={{ fontSize: 12, fontWeight: 600, color: colors[r.status] || "#E2F0FF", ...F }}>{r.value}</p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center justify-between">
                <p style={{ fontSize: 10, color: "rgba(148,185,230,0.3)", ...F }}>
                  Framework v{step.framework_version || "—"} · Migration v{step.migration_version || "—"}
                </p>
                <button disabled
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-not-allowed"
                  style={{ background: "rgba(100,116,139,0.08)", border: "1px solid rgba(100,116,139,0.2)", color: "rgba(100,116,139,0.35)", ...F }}>
                  <Lock style={{ width: 10, height: 10 }}/> Execute Rollback — Disabled
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}