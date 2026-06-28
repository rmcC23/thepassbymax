/**
 * Migration Control Center — Enterprise Operations Dashboard
 * Phase 2B Step 4.4
 *
 * PERMANENT SAFETY RULES (enforced throughout — DO NOT REMOVE):
 * ✗ Does NOT execute migrations
 * ✗ Does NOT modify SchedulePeriod, Shift, ShiftAssignment, Attendance, Schedule
 * ✗ Does NOT modify any production records
 * ✓ Only updates MigrationExceptionRegister after explicit user approval
 * ✓ All audit trail entries are permanent — never deleted
 * ✓ Migration execution remains disabled in this UI
 */
import { useState, useMemo, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import {
  Shield, Lock, RefreshCw, AlertTriangle, CheckCircle2,
  Clock, BarChart2, Activity, Database, RotateCcw,
  FileText, Search, Layers, Package, Cpu, Users,
  ChevronRight, Loader2, TrendingUp, XCircle
} from "lucide-react";
import ExceptionDetailPanel from "../components/migration/ExceptionDetailPanel";
import ReadinessGauge from "../components/migration/ReadinessGauge";
import MigrationQueue from "../components/migration/MigrationQueue";
import ValidationCenter from "../components/migration/ValidationCenter";
import FrameworkHealth from "../components/migration/FrameworkHealth";
import RollbackCenter from "../components/migration/RollbackCenter";
import MigrationAuditLog from "../components/migration/MigrationAuditLog";

const F = { fontFamily: "Inter, sans-serif" };

// ── Role permission matrix ──────────────────────────────────────
const ROLE_PERMISSIONS = {
  admin:   { canApproveExceptions: true, canViewAll: true },
  owner:   { canApproveExceptions: true, canViewAll: true },
  general_manager: { canApproveExceptions: false, canViewAll: true },
  foh_manager:     { canApproveExceptions: false, canViewAll: true },
  kitchen_manager: { canApproveExceptions: false, canViewAll: true },
  employee:        { canApproveExceptions: false, canViewAll: false },
};

function getPermissions(user) {
  const role = user?.role || "employee";
  return ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.employee;
}

// ── Constants ───────────────────────────────────────────────────
const SEVERITY_COLORS = {
  critical: { color: "#EF4444", bg: "rgba(239,68,68,0.1)", border: "rgba(239,68,68,0.25)" },
  high:     { color: "#F97316", bg: "rgba(249,115,22,0.1)", border: "rgba(249,115,22,0.25)" },
  medium:   { color: "#F59E0B", bg: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.25)" },
  low:      { color: "#22C55E", bg: "rgba(34,197,94,0.1)",  border: "rgba(34,197,94,0.25)" },
};
const STATUS_COLORS = {
  open: "#F59E0B", in_review: "#38BDF8", resolved: "#22C55E", wont_fix: "#64748B",
};
const EXCEPTION_LABELS = {
  missing_position: "Missing Position", invalid_position_value: "Invalid Position Value",
  missing_department: "Missing Department", employee_collision: "Employee Collision",
  employee_no_match: "Employee No Match", missing_hourly_rate: "Missing Hourly Rate",
  ambiguous_department_name: "Ambiguous Department", other: "Other",
};

const TABS = [
  { id: "dashboard",   label: "Executive",   icon: BarChart2 },
  { id: "queue",       label: "Queue",        icon: Package },
  { id: "exceptions",  label: "Exceptions",   icon: AlertTriangle },
  { id: "validation",  label: "Validation",   icon: CheckCircle2 },
  { id: "rollback",    label: "Rollback",     icon: RotateCcw },
  { id: "health",      label: "Health",       icon: Activity },
  { id: "audit",       label: "Audit",        icon: FileText },
];

// ── Shared KPI card ─────────────────────────────────────────────
function KPICard({ label, value, color, sub, icon: Icon }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl px-4 py-3"
      style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
      <div className="flex items-center gap-1.5">
        {Icon && <Icon style={{ width: 11, height: 11, color: color || "rgba(148,185,230,0.4)" }}/>}
        <span style={{ fontSize: 9, fontWeight: 600, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>{label}</span>
      </div>
      <span style={{ fontSize: 24, fontWeight: 800, color: color || "#E2F0FF", lineHeight: 1, ...F }}>{value ?? "—"}</span>
      {sub && <span style={{ fontSize: 9, color: "rgba(148,185,230,0.35)", ...F }}>{sub}</span>}
    </div>
  );
}

// ── Executive Dashboard ─────────────────────────────────────────
function ExecutiveDashboard({ exceptions, steps, crosswalks, snapshots, logs, refetchAll }) {
  const stats = useMemo(() => {
    const open      = exceptions.filter(e => e.resolution_status === "open").length;
    const inReview  = exceptions.filter(e => e.resolution_status === "in_review").length;
    const resolved  = exceptions.filter(e => e.resolution_status === "resolved" || e.resolution_status === "wont_fix").length;
    const blocked   = exceptions.filter(e => e.resolution_status === "open" && (e.severity === "critical" || e.severity === "high")).length;
    const eligible  = exceptions.filter(e => e.resolution_status === "resolved" || e.resolution_status === "wont_fix").length;
    const completedSteps = steps.filter(s => s.status === "completed").length;
    const failedSteps = steps.filter(s => s.status === "failed").length;
    const activeLocks = 0; // from locks query if available
    const rollbackReady = snapshots.filter(s => s.status === "active").length;
    const errorLogs = logs.filter(l => l.level === "error").length;
    const validationSuccess = logs.length > 0 ? Math.round(((logs.length - errorLogs) / logs.length) * 100) : 100;
    const healthScore = Math.max(0, 100 - failedSteps * 15 - blocked * 5);
    const safetyScore = open === 0 && blocked === 0 ? 100 : Math.max(0, 100 - blocked * 20 - open * 2);
    const readinessPct = exceptions.length > 0 ? Math.round(resolved / exceptions.length * 100) : 100;
    return { open, inReview, resolved, blocked, eligible, completedSteps, failedSteps, rollbackReady, validationSuccess, healthScore, safetyScore, readinessPct, total: exceptions.length };
  }, [exceptions, steps, snapshots, logs]);

  const allReady = stats.total > 0 && stats.open === 0 && stats.inReview === 0;

  return (
    <div className="space-y-5">
      {/* Primary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
        <KPICard label="Health Score"         value={`${stats.healthScore}%`}       color={stats.healthScore >= 90 ? "#22C55E" : stats.healthScore >= 70 ? "#F59E0B" : "#EF4444"} icon={Activity}/>
        <KPICard label="Safety Score"         value={`${stats.safetyScore}%`}        color={stats.safetyScore >= 90 ? "#22C55E" : "#F59E0B"} icon={Shield}/>
        <KPICard label="Open Exceptions"      value={stats.open}                     color={stats.open === 0 ? "#22C55E" : "#F59E0B"} icon={AlertTriangle}/>
        <KPICard label="Resolved"             value={stats.resolved}                 color="#22C55E" icon={CheckCircle2}/>
        <KPICard label="Blocked Records"      value={stats.blocked}                  color={stats.blocked === 0 ? "#22C55E" : "#EF4444"} sub="high+ unresolved"/>
        <KPICard label="Pending Approvals"    value={stats.inReview}                 color="#38BDF8" icon={Clock}/>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
        <KPICard label="Migration Ready"      value={stats.eligible}                 color="#22C55E" sub="eligible records"/>
        <KPICard label="Completed Batches"    value={stats.completedSteps}           color="#00E5FF" icon={Package}/>
        <KPICard label="Rollback Ready"       value={stats.rollbackReady}            color="#A78BFA" sub="active snapshots"/>
        <KPICard label="Framework Integrity"  value={stats.healthScore >= 80 ? "Healthy" : "Warning"} color={stats.healthScore >= 80 ? "#22C55E" : "#F59E0B"}/>
        <KPICard label="Avg Validation"       value={`${stats.validationSuccess}%`}  color={stats.validationSuccess >= 95 ? "#22C55E" : "#F59E0B"}/>
        <KPICard label="Crosswalk Entries"    value={crosswalks.filter(c => !c.is_voided).length} color="#00E5FF" icon={Database}/>
      </div>

      {/* Readiness + status */}
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="rounded-2xl p-5 flex items-center gap-6"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", minWidth: 300 }}>
          <ReadinessGauge total={stats.total} resolved={stats.resolved} open={stats.open} inReview={stats.inReview}/>
          <div className="space-y-2">
            {[
              { l: "Open",              v: stats.open,      c: "#F59E0B" },
              { l: "In Review",         v: stats.inReview,  c: "#38BDF8" },
              { l: "Resolved",          v: stats.resolved,  c: "#22C55E" },
              { l: "Blocked",           v: stats.blocked,   c: "#EF4444" },
              { l: "Eligible",          v: stats.eligible,  c: "#22C55E" },
            ].map(r => (
              <div key={r.l} className="flex items-center justify-between gap-8">
                <span style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>{r.l}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: r.c, ...F }}>{r.v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 rounded-2xl p-5 flex flex-col justify-center"
          style={{ background: allReady ? "rgba(34,197,94,0.06)" : "rgba(255,255,255,0.02)",
            border: `1px solid ${allReady ? "rgba(34,197,94,0.3)" : "rgba(255,255,255,0.07)"}` }}>
          {allReady ? (
            <>
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 style={{ width: 20, height: 20, color: "#22C55E" }}/>
                <span style={{ fontSize: 18, fontWeight: 800, color: "#22C55E", ...F }}>Migration Ready</span>
              </div>
              <p style={{ fontSize: 12, color: "rgba(148,185,230,0.6)", marginBottom: 12, ...F }}>
                All {stats.total} exceptions resolved. Run Approved Migration is available.
              </p>
              <button disabled className="self-start flex items-center gap-2 px-5 py-2.5 rounded-2xl font-bold text-sm cursor-not-allowed opacity-50"
                style={{ background: "linear-gradient(135deg,#22C55E,#16a34a)", color: "#fff", ...F }}>
                <Lock style={{ width: 13, height: 13 }}/> Run Approved Migration
              </button>
              <p style={{ fontSize: 10, color: "rgba(148,185,230,0.3)", marginTop: 6, ...F }}>Execution must be triggered from Migration Engine — not this UI.</p>
            </>
          ) : (
            <>
              <p style={{ fontSize: 15, fontWeight: 700, color: "#E2F0FF", marginBottom: 4, ...F }}>
                {stats.open + stats.inReview} Exception{(stats.open + stats.inReview) !== 1 ? "s" : ""} Remaining
              </p>
              <p style={{ fontSize: 12, color: "rgba(148,185,230,0.5)", marginBottom: 10, ...F }}>
                Resolve all open exceptions to unlock migration execution.
              </p>
              <div className="flex items-center gap-2 mb-8">
                <div style={{ flex: 1, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${stats.readinessPct}%`,
                    background: "linear-gradient(90deg,#22C55E,#16a34a)", borderRadius: 2, transition: "width 0.5s" }}/>
                </div>
                <span style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>{stats.readinessPct}%</span>
              </div>
              <button disabled className="self-start flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-not-allowed"
                style={{ background: "rgba(100,116,139,0.08)", border: "1px solid rgba(100,116,139,0.18)", color: "rgba(100,116,139,0.35)", ...F }}>
                <Lock style={{ width: 10, height: 10 }}/> Run Approved Migration — Disabled
              </button>
            </>
          )}
        </div>
      </div>

      {/* Recent batch summary */}
      {steps.length > 0 && (
        <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.08)" }}>
          <div className="px-4 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: "rgba(148,185,230,0.35)", textTransform: "uppercase", letterSpacing: "0.12em", ...F }}>Recent Migration Batches</p>
          </div>
          {steps.slice(0, 5).map((step, i) => {
            const cfg = { completed: { c: "#22C55E" }, failed: { c: "#EF4444" }, running: { c: "#38BDF8" }, pending: { c: "#64748B" }, rolled_back: { c: "#F97316" } }[step.status] || { c: "#64748B" };
            return (
              <div key={step.id} className="flex items-center gap-4 px-4 py-3"
                style={{ borderBottom: i < Math.min(steps.length, 5) - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: cfg.c, flexShrink: 0 }}/>
                <span style={{ fontSize: 12, color: "#E2F0FF", flex: 1, fontFamily: "JetBrains Mono,monospace" }}>{step.step_key}</span>
                <span style={{ fontSize: 11, color: cfg.c, fontWeight: 700, ...F }}>{step.status}</span>
                <span style={{ fontSize: 10, color: "rgba(148,185,230,0.35)", ...F }}>{step.records_processed || 0} records</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Exception Queue (tab) ───────────────────────────────────────
function ExceptionQueue({ exceptions, refetch, currentUser, permissions }) {
  const [selectedId, setSelectedId] = useState(null);
  const [filters, setFilters] = useState({ status: "", severity: "", type: "", entity: "", search: "", groupBy: "" });

  const selected = exceptions.find(e => e.id === selectedId) || null;

  const exceptionTypes = useMemo(() => [...new Set(exceptions.map(e => e.exception_type))], [exceptions]);
  const entities       = useMemo(() => [...new Set(exceptions.map(e => e.source_entity_type).filter(Boolean))], [exceptions]);
  const batches        = useMemo(() => [...new Set(exceptions.map(e => e.migration_batch).filter(Boolean))], [exceptions]);

  const filtered = useMemo(() => {
    return exceptions.filter(e => {
      if (filters.status && e.resolution_status !== filters.status) return false;
      if (filters.severity && e.severity !== filters.severity) return false;
      if (filters.type && e.exception_type !== filters.type) return false;
      if (filters.entity && e.source_entity_type !== filters.entity) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!EXCEPTION_LABELS[e.exception_type]?.toLowerCase().includes(q) &&
            !e.source_record_id?.toLowerCase().includes(q) &&
            !e.detected_during?.toLowerCase().includes(q) &&
            !e.resolution_notes?.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [exceptions, filters]);

  // Live counters
  const counters = useMemo(() => ({
    open: filtered.filter(e => e.resolution_status === "open").length,
    inReview: filtered.filter(e => e.resolution_status === "in_review").length,
    resolved: filtered.filter(e => e.resolution_status === "resolved" || e.resolution_status === "wont_fix").length,
    critical: filtered.filter(e => e.severity === "critical").length,
    high: filtered.filter(e => e.severity === "high").length,
  }), [filtered]);

  const sel = (k, v) => setFilters(f => ({ ...f, [k]: f[k] === v ? "" : v }));

  return (
    <div>
      {/* Live counters */}
      <div className="flex flex-wrap gap-2 mb-4">
        {[
          { label: "Open",      value: counters.open,     color: "#F59E0B", key: "status", val: "open" },
          { label: "In Review", value: counters.inReview, color: "#38BDF8", key: "status", val: "in_review" },
          { label: "Resolved",  value: counters.resolved, color: "#22C55E", key: "status", val: "resolved" },
          { label: "Critical",  value: counters.critical, color: "#EF4444", key: "severity", val: "critical" },
          { label: "High",      value: counters.high,     color: "#F97316", key: "severity", val: "high" },
        ].map(c => (
          <button key={c.label} onClick={() => sel(c.key, c.val)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold active:scale-95"
            style={{ background: `${c.color}12`, border: `1px solid ${c.color}30`, color: c.color, ...F }}>
            <span style={{ fontSize: 14, fontWeight: 800 }}>{c.value}</span> {c.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="flex items-center gap-2 px-3 rounded-xl"
          style={{ height: 34, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", flex: 1, minWidth: 160 }}>
          <Search style={{ width: 12, height: 12, color: "rgba(148,185,230,0.35)" }}/>
          <input value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
            placeholder="Search exceptions…" className="flex-1 outline-none text-xs bg-transparent"
            style={{ color: "#E2F0FF", colorScheme: "dark", ...F }}/>
        </div>
        {[
          { label: "Type", key: "type", options: exceptionTypes.map(t => ({ v: t, l: EXCEPTION_LABELS[t] || t })) },
          { label: "Entity", key: "entity", options: entities.map(e => ({ v: e, l: e })) },
        ].map(f => (
          <select key={f.key} value={filters[f.key]} onChange={e => setFilters(ff => ({ ...ff, [f.key]: e.target.value }))}
            className="px-3 rounded-xl text-xs outline-none"
            style={{ height: 34, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)", color: "#E2F0FF", colorScheme: "dark", ...F }}>
            <option value="">All {f.label}s</option>
            {f.options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
          </select>
        ))}
        {Object.values(filters).some(Boolean) && (
          <button onClick={() => setFilters({ status: "", severity: "", type: "", entity: "", search: "", groupBy: "" })}
            className="px-3 rounded-xl text-xs font-semibold active:scale-95"
            style={{ height: 34, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", color: "#EF4444", ...F }}>
            Clear
          </button>
        )}
      </div>

      {/* Split panel */}
      <div className="flex rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.08)", minHeight: 500 }}>
        {/* List */}
        <div className={`flex flex-col ${selectedId ? "w-2/5" : "w-full"}`}
          style={{ background: "rgba(4,8,22,0.98)", borderRight: selectedId ? "1px solid rgba(255,255,255,0.07)" : "none" }}>
          <div className="px-4 py-2.5" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
            <span style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>{filtered.length} / {exceptions.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-12">
                <CheckCircle2 style={{ width: 20, height: 20, color: "rgba(34,197,94,0.3)" }}/>
                <p style={{ fontSize: 12, color: "rgba(148,185,230,0.35)", ...F }}>No exceptions match filters</p>
              </div>
            ) : filtered.map(exc => {
              const sev = SEVERITY_COLORS[exc.severity] || SEVERITY_COLORS.medium;
              const stCol = STATUS_COLORS[exc.resolution_status] || "#F59E0B";
              const isRes = exc.resolution_status === "resolved" || exc.resolution_status === "wont_fix";
              const isSel = exc.id === selectedId;
              return (
                <button key={exc.id} onClick={() => setSelectedId(exc.id === selectedId ? null : exc.id)}
                  className="w-full flex items-start gap-3 px-4 py-3 text-left"
                  style={{ borderBottom: "1px solid rgba(255,255,255,0.04)",
                    background: isSel ? "rgba(0,229,255,0.06)" : "transparent",
                    borderLeft: isSel ? "2px solid #00E5FF" : "2px solid transparent" }}>
                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: sev.color, marginTop: 5, flexShrink: 0 }}/>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span style={{ fontSize: 12, fontWeight: 600, color: isRes ? "rgba(148,185,230,0.4)" : "#E2F0FF", ...F }}>
                        {EXCEPTION_LABELS[exc.exception_type] || exc.exception_type}
                      </span>
                      <span style={{ fontSize: 8, fontWeight: 700, color: sev.color, background: sev.bg,
                        border: `1px solid ${sev.border}`, borderRadius: 4, padding: "1px 4px", ...F }}>
                        {exc.severity?.toUpperCase()}
                      </span>
                    </div>
                    <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", marginTop: 1, ...F }}>
                      {exc.source_entity_type} · {exc.detected_during || "—"}
                    </p>
                  </div>
                  <span style={{ fontSize: 8, fontWeight: 700, color: stCol, background: `${stCol}15`,
                    border: `1px solid ${stCol}30`, borderRadius: 4, padding: "1px 5px", flexShrink: 0, ...F }}>
                    {exc.resolution_status?.replace("_", " ").toUpperCase()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detail */}
        {selectedId && (
          <div className="flex-1 flex flex-col" style={{ minWidth: 0 }}>
            {permissions.canApproveExceptions ? (
              <ExceptionDetailPanel
                exception={selected}
                onClose={() => setSelectedId(null)}
                onResolved={() => refetch()}
                currentUser={currentUser}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-3 p-8">
                <Lock style={{ width: 24, height: 24, color: "rgba(100,116,139,0.4)" }}/>
                <p style={{ fontSize: 14, fontWeight: 600, color: "rgba(148,185,230,0.5)", textAlign: "center", ...F }}>
                  Read-only access
                </p>
                <p style={{ fontSize: 12, color: "rgba(148,185,230,0.35)", textAlign: "center", ...F }}>
                  Exception approval requires Owner or Administrator role.
                </p>
                {/* Read-only view of exception details */}
                {selected && (
                  <div className="w-full mt-4 space-y-3">
                    {[
                      { l: "Type", v: EXCEPTION_LABELS[selected.exception_type] || selected.exception_type },
                      { l: "Severity", v: selected.severity },
                      { l: "Status", v: selected.resolution_status },
                      { l: "Entity", v: selected.source_entity_type },
                      { l: "Detected", v: selected.detected_during },
                    ].map(r => (
                      <div key={r.l} className="flex items-center justify-between px-3 py-2 rounded-xl"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                        <span style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>{r.l}</span>
                        <span style={{ fontSize: 12, color: "#E2F0FF", ...F }}>{r.v || "—"}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Page ───────────────────────────────────────────────────
export default function MigrationCenter() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(u => setCurrentUser(u)).catch(() => {});
  }, []);

  const permissions = getPermissions(currentUser);

  const { data: exceptions = [], refetch: refetchExc } = useQuery({
    queryKey: ["mcc-exceptions"],
    queryFn: () => base44.entities.MigrationExceptionRegister.list("-created_date", 500),
    staleTime: 15000,
    refetchInterval: 30000,
  });
  const { data: steps = [], refetch: refetchSteps } = useQuery({
    queryKey: ["mcc-steps"],
    queryFn: () => base44.entities.MigrationStep.list("-started_at", 200),
    staleTime: 20000,
    refetchInterval: 60000,
  });
  const { data: crosswalks = [] } = useQuery({
    queryKey: ["mcc-crosswalks"],
    queryFn: () => base44.entities.MigrationCrosswalk.list("-created_at", 1000),
    staleTime: 60000,
  });
  const { data: snapshots = [] } = useQuery({
    queryKey: ["mcc-snapshots"],
    queryFn: () => base44.entities.MigrationSnapshot.list("-created_at", 100),
    staleTime: 60000,
  });
  const { data: logs = [] } = useQuery({
    queryKey: ["mcc-logs"],
    queryFn: () => base44.entities.MigrationLog.list("-logged_at", 500),
    staleTime: 30000,
  });

  function refetchAll() { refetchExc(); refetchSteps(); }

  // Tab badge counts
  const openExceptions = exceptions.filter(e => e.resolution_status === "open" || e.resolution_status === "in_review").length;
  const runningSteps   = steps.filter(s => s.status === "running").length;

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(170deg,#020915 0%,#050f28 35%,#071530 65%,#020915 100%)", ...F }}>

      {/* ── HEADER ── */}
      <div style={{ background: "rgba(3,7,20,0.98)", backdropFilter: "blur(24px)", borderBottom: "1px solid rgba(255,255,255,0.07)", position: "sticky", top: 0, zIndex: 50 }}>
        <div className="max-w-screen-2xl mx-auto px-5 py-3">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.3)" }}>
                  <Shield style={{ width: 14, height: 14, color: "#00E5FF" }}/>
                </div>
                <h1 style={{ fontSize: 18, fontWeight: 800, color: "#E2F0FF", ...F }}>Migration Control Center</h1>
                <span style={{ fontSize: 10, fontWeight: 700, color: "#00E5FF",
                  background: "rgba(0,229,255,0.1)", border: "1px solid rgba(0,229,255,0.3)",
                  borderRadius: 5, padding: "1px 7px", ...F }}>Enterprise</span>
              </div>
              <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", marginTop: 1, ...F }}>
                Phase 2B Step 4.4 · {currentUser?.email || "loading…"} · Role: {currentUser?.role || "—"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl"
                style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.18)" }}>
                <Lock style={{ width: 10, height: 10, color: "#EF4444" }}/>
                <span style={{ fontSize: 10, fontWeight: 600, color: "#EF4444", ...F }}>Migration Execution Disabled</span>
              </div>
              {runningSteps > 0 && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl"
                  style={{ background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.3)" }}>
                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#38BDF8", boxShadow: "0 0 6px rgba(56,189,248,0.8)" }}/>
                  <span style={{ fontSize: 10, fontWeight: 600, color: "#38BDF8", ...F }}>{runningSteps} Running</span>
                </div>
              )}
              <button onClick={refetchAll}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold active:scale-95"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)", color: "rgba(148,185,230,0.6)", ...F }}>
                <RefreshCw style={{ width: 11, height: 11 }}/> Refresh
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
            {TABS.map(tab => {
              const badge = tab.id === "exceptions" ? openExceptions : tab.id === "queue" ? runningSteps : 0;
              const isActive = activeTab === tab.id;
              return (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className="relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 active:scale-95 transition-all"
                  style={{ background: isActive ? "rgba(0,229,255,0.1)" : "transparent",
                    border: `1px solid ${isActive ? "rgba(0,229,255,0.35)" : "rgba(255,255,255,0.07)"}`,
                    color: isActive ? "#00E5FF" : "rgba(148,185,230,0.5)", ...F }}>
                  <tab.icon style={{ width: 12, height: 12 }}/>
                  {tab.label}
                  {badge > 0 && (
                    <span style={{ minWidth: 15, height: 15, borderRadius: 999, background: "#EF4444",
                      fontSize: 8, fontWeight: 800, color: "#fff",
                      display: "inline-flex", alignItems: "center", justifyContent: "center",
                      padding: "0 3px", boxShadow: "0 0 6px rgba(239,68,68,0.7)" }}>
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── CONTENT ── */}
      <div className="max-w-screen-2xl mx-auto px-5 py-5">
        {activeTab === "dashboard" && (
          <ExecutiveDashboard
            exceptions={exceptions} steps={steps}
            crosswalks={crosswalks} snapshots={snapshots}
            logs={logs} refetchAll={refetchAll}
          />
        )}
        {activeTab === "queue" && <MigrationQueue refetchAll={refetchAll}/>}
        {activeTab === "exceptions" && (
          <ExceptionQueue
            exceptions={exceptions} refetch={refetchExc}
            currentUser={currentUser} permissions={permissions}
          />
        )}
        {activeTab === "validation" && <ValidationCenter/>}
        {activeTab === "rollback" && <RollbackCenter/>}
        {activeTab === "health" && <FrameworkHealth/>}
        {activeTab === "audit" && <MigrationAuditLog/>}

        {/* Permanent safety footer */}
        <div className="mt-5 flex items-start gap-2 px-4 py-2.5 rounded-xl"
          style={{ background: "rgba(0,229,255,0.03)", border: "1px solid rgba(0,229,255,0.1)" }}>
          <Shield style={{ width: 11, height: 11, color: "#00E5FF", flexShrink: 0, marginTop: 1 }}/>
          <p style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>
            <strong style={{ color: "rgba(148,185,230,0.65)" }}>Production Safety:</strong> This UI only updates{" "}
            <code style={{ color: "#00E5FF", fontSize: 9 }}>MigrationExceptionRegister</code> after explicit confirmation.
            No SchedulePeriod, Shift, ShiftAssignment, Attendance, Schedule, or production records are ever modified.
            Migration execution remains permanently disabled in this interface. All audit records are permanent and immutable.
          </p>
        </div>
      </div>
    </div>
  );
}