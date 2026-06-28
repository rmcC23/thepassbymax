/**
 * MigrationAuditLog — Section 9: Permanent audit trail.
 * Pulls from MigrationLog + ExceptionRegister audit_trail arrays.
 * Read-only. Nothing may ever be deleted.
 */
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Search, Loader2, Shield } from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

const LEVEL_CFG = {
  error:   { color: "#EF4444", bg: "rgba(239,68,68,0.1)",   label: "ERROR" },
  warning: { color: "#F59E0B", bg: "rgba(245,158,11,0.1)",  label: "WARN" },
  info:    { color: "#64748B", bg: "rgba(100,116,139,0.1)", label: "INFO" },
};

export default function MigrationAuditLog() {
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [stepFilter, setStepFilter] = useState("");

  const { data: logs = [], isLoading: l1 } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: () => base44.entities.MigrationLog.list("-logged_at", 1000),
    staleTime: 20000,
  });
  const { data: exceptions = [], isLoading: l2 } = useQuery({
    queryKey: ["audit-exceptions"],
    queryFn: () => base44.entities.MigrationExceptionRegister.list("-created_date", 500),
    staleTime: 20000,
  });

  // Flatten exception audit trails into log entries
  const exceptionAuditEntries = useMemo(() => {
    const entries = [];
    exceptions.forEach(exc => {
      (exc.audit_trail || []).forEach(entry => {
        entries.push({
          id: `${exc.id}-${entry.timestamp}`,
          type: "exception_audit",
          level: "info",
          message: `[Exception] ${entry.action} — ${exc.exception_type} on ${exc.source_entity_type}`,
          migration_step: exc.detected_during || "—",
          logged_at: entry.timestamp,
          approved_by: entry.approved_by,
          previous_value: entry.previous_value,
          new_value: entry.new_value,
          validation_result: entry.validation_result,
          reason: entry.reason,
          record_id: exc.id,
          record_type: "MigrationExceptionRegister",
        });
      });
    });
    return entries;
  }, [exceptions]);

  const allEntries = useMemo(() => {
    const logEntries = logs.map(l => ({
      id: l.id,
      type: "migration_log",
      level: l.level || "info",
      message: l.message,
      migration_step: l.migration_step,
      logged_at: l.logged_at,
      record_id: l.record_id,
      record_type: l.record_type,
      mode: l.mode,
    }));
    return [...logEntries, ...exceptionAuditEntries]
      .sort((a, b) => new Date(b.logged_at || 0) - new Date(a.logged_at || 0));
  }, [logs, exceptionAuditEntries]);

  const steps = useMemo(() => [...new Set(allEntries.map(e => e.migration_step).filter(Boolean))], [allEntries]);

  const filtered = useMemo(() => {
    return allEntries.filter(e => {
      if (levelFilter && e.level !== levelFilter) return false;
      if (stepFilter && e.migration_step !== stepFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!e.message?.toLowerCase().includes(q) && !e.record_id?.toLowerCase().includes(q) && !e.migration_step?.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [allEntries, levelFilter, stepFilter, search]);

  const loading = l1 || l2;

  return (
    <div>
      <div className="flex items-center gap-2 mb-3 px-4 py-2.5 rounded-xl"
        style={{ background: "rgba(0,229,255,0.04)", border: "1px solid rgba(0,229,255,0.12)" }}>
        <Shield style={{ width: 11, height: 11, color: "#00E5FF", flexShrink: 0 }}/>
        <p style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>
          Permanent audit trail — {allEntries.length} entries. Nothing may ever be deleted.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="flex items-center gap-2 px-3 rounded-xl flex-1 min-w-48"
          style={{ height: 36, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
          <Search style={{ width: 12, height: 12, color: "rgba(148,185,230,0.35)" }}/>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search logs…"
            className="flex-1 outline-none text-xs bg-transparent" style={{ color: "#E2F0FF", colorScheme: "dark", ...F }}/>
        </div>
        <select value={levelFilter} onChange={e => setLevelFilter(e.target.value)}
          className="px-3 rounded-xl text-xs outline-none"
          style={{ height: 36, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)", color: "#E2F0FF", colorScheme: "dark", ...F }}>
          <option value="">All Levels</option>
          <option value="error">Error</option>
          <option value="warning">Warning</option>
          <option value="info">Info</option>
        </select>
        <select value={stepFilter} onChange={e => setStepFilter(e.target.value)}
          className="px-3 rounded-xl text-xs outline-none"
          style={{ height: 36, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)", color: "#E2F0FF", colorScheme: "dark", ...F }}>
          <option value="">All Steps</option>
          {steps.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <span style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", display: "flex", alignItems: "center", ...F }}>
          {loading && <Loader2 style={{ width: 12, height: 12, color: "#00E5FF", animation: "spin 1s linear infinite", marginRight: 4 }}/>}
          {filtered.length} / {allEntries.length}
        </span>
      </div>

      <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.08)", maxHeight: 600, overflowY: "auto", scrollbarWidth: "none" }}>
        {filtered.slice(0, 300).map((entry, i) => {
          const lvl = LEVEL_CFG[entry.level] || LEVEL_CFG.info;
          return (
            <div key={entry.id || i} className="flex items-start gap-3 px-4 py-2.5"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.04)",
                background: entry.level === "error" ? "rgba(239,68,68,0.03)" : "transparent" }}>
              <span style={{ fontSize: 9, fontWeight: 700, color: lvl.color, background: lvl.bg,
                borderRadius: 4, padding: "1px 5px", flexShrink: 0, marginTop: 1, ...F, fontFamily: "JetBrains Mono,monospace" }}>
                {lvl.label}
              </span>
              <div className="flex-1 min-w-0">
                <p style={{ fontSize: 11, color: entry.level === "error" ? "rgba(239,68,68,0.9)" : "rgba(226,240,255,0.75)", lineHeight: 1.4, fontFamily: "JetBrains Mono,monospace", wordBreak: "break-all" }}>
                  {entry.message}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                  {entry.migration_step && <span style={{ fontSize: 9, color: "rgba(148,185,230,0.35)", ...F }}>{entry.migration_step}</span>}
                  {entry.approved_by && <span style={{ fontSize: 9, color: "rgba(148,185,230,0.35)", ...F }}>By: {entry.approved_by}</span>}
                  {entry.validation_result && <span style={{ fontSize: 9, color: entry.validation_result === "passed" ? "#22C55E" : "#EF4444", ...F }}>Validation: {entry.validation_result}</span>}
                </div>
              </div>
              <span style={{ fontSize: 9, color: "rgba(148,185,230,0.25)", flexShrink: 0, fontFamily: "JetBrains Mono,monospace" }}>
                {entry.logged_at ? new Date(entry.logged_at).toLocaleTimeString() : "—"}
              </span>
            </div>
          );
        })}
        {filtered.length === 0 && !loading && (
          <div className="flex flex-col items-center gap-2 py-12">
            <p style={{ fontSize: 13, color: "rgba(148,185,230,0.35)", ...F }}>No log entries match filters</p>
          </div>
        )}
      </div>
    </div>
  );
}