/**
 * MigrationQueue — Active Migration Batch Queue (Section 2)
 * Read-only view of MigrationStep records. No production writes.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { CheckCircle2, AlertTriangle, Clock, Loader2, ChevronRight, ChevronDown, RefreshCw, Package } from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

const STATUS_CFG = {
  pending:     { color: "#64748B", bg: "rgba(100,116,139,0.1)",  border: "rgba(100,116,139,0.25)", label: "Pending" },
  running:     { color: "#38BDF8", bg: "rgba(56,189,248,0.1)",   border: "rgba(56,189,248,0.25)",  label: "Running" },
  completed:   { color: "#22C55E", bg: "rgba(34,197,94,0.1)",    border: "rgba(34,197,94,0.25)",   label: "Completed" },
  failed:      { color: "#EF4444", bg: "rgba(239,68,68,0.1)",    border: "rgba(239,68,68,0.25)",   label: "Failed" },
  rolled_back: { color: "#F97316", bg: "rgba(249,115,22,0.1)",   border: "rgba(249,115,22,0.25)",  label: "Rolled Back" },
};

const MODE_CFG = {
  dry_run: { color: "#A78BFA", label: "Dry Run" },
  execute: { color: "#00E5FF", label: "Execute" },
  rollback:{ color: "#F97316", label: "Rollback" },
};

function pct(step) {
  const total = (step.records_scanned || 0);
  const done  = (step.records_processed || 0) + (step.records_skipped || 0) + (step.records_failed || 0);
  return total > 0 ? Math.min(100, Math.round(done / total * 100)) : (step.status === "completed" ? 100 : 0);
}

function duration(step) {
  if (!step.started_at) return "—";
  const end = step.completed_at ? new Date(step.completed_at) : new Date();
  const ms = end - new Date(step.started_at);
  if (ms < 60000) return `${Math.round(ms/1000)}s`;
  return `${Math.round(ms/60000)}m ${Math.round((ms%60000)/1000)}s`;
}

function BatchDetail({ step, logs, crosswalks }) {
  return (
    <div className="px-4 pb-4 space-y-3 border-t" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3">
        {[
          { l: "Scanned",   v: step.records_scanned   || 0, c: "#E2F0FF" },
          { l: "Processed", v: step.records_processed || 0, c: "#22C55E" },
          { l: "Skipped",   v: step.records_skipped   || 0, c: "#F59E0B" },
          { l: "Failed",    v: step.records_failed    || 0, c: "#EF4444" },
        ].map(r => (
          <div key={r.l} className="rounded-xl px-3 py-2.5 text-center"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <p style={{ fontSize: 20, fontWeight: 800, color: r.c, lineHeight: 1, ...F }}>{r.v}</p>
            <p style={{ fontSize: 10, color: "rgba(148,185,230,0.45)", marginTop: 2, ...F }}>{r.l}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>Framework Version</p>
          <p style={{ fontSize: 12, color: "#E2F0FF", fontFamily: "JetBrains Mono,monospace" }}>{step.framework_version || "—"}</p>
        </div>
        <div className="rounded-xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>Migration Version</p>
          <p style={{ fontSize: 12, color: "#E2F0FF", fontFamily: "JetBrains Mono,monospace" }}>{step.migration_version || "—"}</p>
        </div>
        <div className="rounded-xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>Duration</p>
          <p style={{ fontSize: 12, color: "#E2F0FF", ...F }}>{duration(step)}</p>
        </div>
        <div className="rounded-xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>Crosswalk Entries</p>
          <p style={{ fontSize: 12, color: "#00E5FF", ...F }}>{crosswalks.filter(c => c.migration_step === step.step_key).length}</p>
        </div>
      </div>

      {/* Error */}
      {step.error_message && (
        <div className="rounded-xl px-3 py-2.5" style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.25)" }}>
          <p style={{ fontSize: 10, fontWeight: 700, color: "#EF4444", marginBottom: 2, ...F }}>Error</p>
          <p style={{ fontSize: 11, color: "rgba(239,68,68,0.8)", fontFamily: "JetBrains Mono,monospace", wordBreak: "break-all" }}>{step.error_message}</p>
        </div>
      )}

      {/* Recent logs */}
      {logs.filter(l => l.migration_step === step.step_key).length > 0 && (
        <div>
          <p style={{ fontSize: 10, fontWeight: 700, color: "rgba(148,185,230,0.35)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6, ...F }}>
            Recent Logs ({logs.filter(l => l.migration_step === step.step_key).length})
          </p>
          <div className="space-y-1 max-h-40 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
            {logs.filter(l => l.migration_step === step.step_key).slice(-10).reverse().map((log, i) => (
              <div key={i} className="flex items-start gap-2 text-xs" style={{ fontFamily: "JetBrains Mono,monospace" }}>
                <span style={{ color: log.level === "error" ? "#EF4444" : log.level === "warning" ? "#F59E0B" : "#64748B", flexShrink: 0 }}>
                  [{log.level?.toUpperCase()}]
                </span>
                <span style={{ color: "rgba(148,185,230,0.7)" }}>{log.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dry run summary */}
      {step.dry_run_summary && (
        <div className="rounded-xl px-3 py-2.5" style={{ background: "rgba(167,139,250,0.06)", border: "1px solid rgba(167,139,250,0.2)" }}>
          <p style={{ fontSize: 10, fontWeight: 700, color: "#A78BFA", marginBottom: 4, ...F }}>Dry Run Summary</p>
          <pre style={{ fontSize: 10, color: "rgba(167,139,250,0.8)", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
            {JSON.stringify(step.dry_run_summary, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

export default function MigrationQueue({ refetchAll }) {
  const [expanded, setExpanded] = useState(null);

  const { data: steps = [], isLoading, refetch } = useQuery({
    queryKey: ["migration-steps"],
    queryFn: () => base44.entities.MigrationStep.list("-started_at", 200),
    staleTime: 15000,
    refetchInterval: 30000,
  });

  const { data: logs = [] } = useQuery({
    queryKey: ["migration-logs-queue"],
    queryFn: () => base44.entities.MigrationLog.list("-logged_at", 500),
    staleTime: 20000,
  });

  const { data: crosswalks = [] } = useQuery({
    queryKey: ["migration-crosswalks-queue"],
    queryFn: () => base44.entities.MigrationCrosswalk.list("-created_at", 1000),
    staleTime: 60000,
  });

  if (isLoading) return (
    <div className="flex items-center justify-center py-16">
      <Loader2 style={{ width: 20, height: 20, color: "#00E5FF", animation: "spin 1s linear infinite" }}/>
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p style={{ fontSize: 13, color: "rgba(148,185,230,0.5)", ...F }}>{steps.length} migration batch{steps.length !== 1 ? "es" : ""} recorded</p>
        <button onClick={() => { refetch(); refetchAll?.(); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold active:scale-95"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)", color: "rgba(148,185,230,0.6)", ...F }}>
          <RefreshCw style={{ width: 11, height: 11 }}/> Refresh
        </button>
      </div>

      {steps.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 rounded-2xl"
          style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <Package style={{ width: 24, height: 24, color: "rgba(148,185,230,0.2)" }}/>
          <p style={{ fontSize: 13, color: "rgba(148,185,230,0.35)", ...F }}>No migration batches found</p>
        </div>
      ) : (
        <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.08)" }}>
          {steps.map((step, i) => {
            const cfg = STATUS_CFG[step.status] || STATUS_CFG.pending;
            const mode = MODE_CFG[step.mode] || MODE_CFG.execute;
            const p = pct(step);
            const isOpen = expanded === step.id;
            return (
              <div key={step.id} style={{ borderBottom: i < steps.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none",
                background: isOpen ? "rgba(0,229,255,0.03)" : "rgba(4,8,22,0.98)" }}>
                <button onClick={() => setExpanded(isOpen ? null : step.id)}
                  className="w-full flex items-center gap-4 px-4 py-4 text-left"
                  onMouseEnter={e => { if (!isOpen) e.currentTarget.style.background = "rgba(255,255,255,0.02)"; }}
                  onMouseLeave={e => { if (!isOpen) e.currentTarget.style.background = "transparent"; }}>

                  {/* Status dot */}
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: cfg.color,
                    boxShadow: step.status === "running" ? `0 0 8px ${cfg.color}` : "none",
                    animation: step.status === "running" ? "pulse 2s infinite" : "none", flexShrink: 0 }}/>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", fontFamily: "JetBrains Mono,monospace" }}>{step.step_key}</span>
                      <span style={{ fontSize: 9, fontWeight: 700, color: mode.color, background: `${mode.color}15`,
                        border: `1px solid ${mode.color}30`, borderRadius: 4, padding: "1px 5px", ...F }}>{mode.label}</span>
                      <span style={{ fontSize: 9, fontWeight: 700, color: cfg.color, background: cfg.bg,
                        border: `1px solid ${cfg.border}`, borderRadius: 4, padding: "1px 5px", ...F }}>{cfg.label}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-1.5">
                      <div style={{ flex: 1, height: 3, borderRadius: 2, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${p}%`,
                          background: step.status === "failed" ? "#EF4444" : step.status === "rolled_back" ? "#F97316" : `linear-gradient(90deg,#00E5FF,#4f46e5)`,
                          borderRadius: 2, transition: "width 0.5s" }}/>
                      </div>
                      <span style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", flexShrink: 0, ...F }}>{p}%</span>
                    </div>
                    <p style={{ fontSize: 10, color: "rgba(148,185,230,0.35)", marginTop: 1, ...F }}>
                      {step.triggered_by || "system"} · {step.started_at ? new Date(step.started_at).toLocaleString() : "not started"} · {duration(step)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>
                        {step.records_processed || 0} / {step.records_scanned || 0}
                      </p>
                      {step.records_failed > 0 && (
                        <p style={{ fontSize: 10, color: "#EF4444", ...F }}>{step.records_failed} errors</p>
                      )}
                    </div>
                    {isOpen ? <ChevronDown style={{ width: 13, height: 13, color: "rgba(148,185,230,0.4)" }}/>
                             : <ChevronRight style={{ width: 13, height: 13, color: "rgba(148,185,230,0.3)" }}/>}
                  </div>
                </button>

                {isOpen && <BatchDetail step={step} logs={logs} crosswalks={crosswalks}/>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}