/**
 * MobileScheduleToolbar — Responsive toolbar for ScheduleBuilder
 * Desktop: full horizontal toolbar
 * Mobile: compact week nav + FAB + bottom action sheet
 */
import { useState } from "react";
import { format, addDays, addWeeks, subWeeks } from "date-fns";
import {
  ChevronLeft, ChevronRight, Plus, Copy, Trash2, Bell,
  Zap, LayoutGrid, Users, CalendarDays, X,
  DollarSign, Loader2
} from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

export default function MobileScheduleToolbar({
  weekStart,
  onPrevWeek,
  onNextWeek,
  viewMode,
  onViewChange,
  onAddShift,
  onCopyLastWeek,
  onBulkDelete,
  onPublish,
  onBuildWithMax,
  selectedCount,
  draftCount,
  notifying,
  projSales,
  onProjSalesChange,
  totalHours,
  totalCost,
  laborPct,
  laborOver,
  shiftCount,
  coverageWarnings,
}) {
  const weekLabel = `${format(weekStart, "MMM d")} – ${format(addDays(weekStart, 6), "MMM d")}`;

  return (
    <>
      {/* ── Desktop toolbar (md+) ─────────────────────────────────── */}
      <div className="hidden md:flex flex-wrap items-center gap-2 pb-3">
        {/* Week nav */}
        <div className="flex items-center gap-1 rounded-xl overflow-hidden"
          style={{ border: "1px solid rgba(0,229,255,0.15)" }}>
          <button onClick={onPrevWeek}
            className="w-9 h-9 flex items-center justify-center hover:opacity-80 transition-opacity"
            style={{ background: "rgba(0,229,255,0.06)", color: "#00E5FF" }}>
            <ChevronLeft style={{ width: 15, height: 15 }} />
          </button>
          <span className="px-3 text-sm font-semibold"
            style={{ color: "#E2F0FF", background: "rgba(0,229,255,0.04)", lineHeight: "36px", whiteSpace: "nowrap" }}>
            {format(weekStart, "MMM d")} – {format(addDays(weekStart, 6), "MMM d, yyyy")}
          </span>
          <button onClick={onNextWeek}
            className="w-9 h-9 flex items-center justify-center hover:opacity-80 transition-opacity"
            style={{ background: "rgba(0,229,255,0.06)", color: "#00E5FF" }}>
            <ChevronRight style={{ width: 15, height: 15 }} />
          </button>
        </div>

        {/* View toggle */}
        <div className="flex rounded-xl overflow-hidden"
          style={{ border: "1px solid rgba(0,229,255,0.15)" }}>
          {[
            { id: "grid",     icon: LayoutGrid,  label: "Grid"     },
            { id: "employee", icon: Users,        label: "Employee" },
            { id: "calendar", icon: CalendarDays, label: "Calendar" },
          ].map(v => (
            <button key={v.id} onClick={() => onViewChange(v.id)}
              className="flex items-center gap-1.5 px-3 h-9 text-xs font-medium transition-all"
              style={{
                background: viewMode === v.id ? "rgba(0,229,255,0.18)" : "rgba(0,229,255,0.04)",
                color: viewMode === v.id ? "#00E5FF" : "rgba(148,185,230,0.5)",
                borderRight: "1px solid rgba(0,229,255,0.1)",
              }}>
              <v.icon style={{ width: 12, height: 12 }} /> {v.label}
            </button>
          ))}
        </div>

        <button onClick={onAddShift}
          className="flex items-center gap-1.5 px-3 h-9 text-xs font-semibold rounded-xl transition-all hover:opacity-90"
          style={{ background: "rgba(0,229,255,0.12)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.25)", ...F }}>
          <Plus style={{ width: 14, height: 14 }} /> Add Shift
        </button>
        <button onClick={onCopyLastWeek}
          className="flex items-center gap-1.5 px-3 h-9 text-xs font-semibold rounded-xl transition-all hover:opacity-90"
          style={{ background: "rgba(56,189,248,0.08)", color: "rgba(148,185,230,0.7)", border: "1px solid rgba(56,189,248,0.15)", ...F }}>
          <Copy style={{ width: 13, height: 13 }} /> Copy Last Week
        </button>

        {selectedCount > 0 && (
          <button onClick={onBulkDelete}
            className="flex items-center gap-1.5 px-3 h-9 text-xs font-semibold rounded-xl"
            style={{ background: "rgba(255,77,122,0.1)", color: "#FF4D7A", border: "1px solid rgba(255,77,122,0.25)", ...F }}>
            <Trash2 style={{ width: 13, height: 13 }} /> Delete {selectedCount}
          </button>
        )}

        {/* Publish — always visible; greyed when no drafts */}
        <button onClick={onPublish} disabled={notifying || draftCount === 0}
          className="flex items-center gap-1.5 px-3 h-9 text-xs font-semibold rounded-xl disabled:opacity-40 transition-all hover:opacity-90"
          style={{ background: draftCount > 0 ? "rgba(74,222,128,0.14)" : "rgba(255,255,255,0.04)", color: draftCount > 0 ? "#4ADE80" : "rgba(148,185,230,0.35)", border: `1px solid ${draftCount > 0 ? "rgba(74,222,128,0.35)" : "rgba(255,255,255,0.08)"}`, ...F }}>
          {notifying
            ? <Loader2 style={{ width: 13, height: 13, animation: "spin 1s linear infinite" }} />
            : <Bell style={{ width: 13, height: 13 }} />}
          Publish{draftCount > 0 ? ` (${draftCount})` : ""}
        </button>

        <button onClick={onBuildWithMax}
          className="ml-auto flex items-center gap-2 px-4 h-9 rounded-xl font-bold text-sm transition-all hover:opacity-90 active:scale-95"
          style={{ background: "linear-gradient(135deg,#00cfff,#0066ff)", color: "#fff", boxShadow: "0 0 20px rgba(0,207,255,0.4)", ...F }}>
          <Zap style={{ width: 15, height: 15 }} /> Max AI
        </button>
      </div>

      {/* ── Mobile toolbar (< md) ─────────────────────────────────── */}
      <div className="flex md:hidden items-center gap-2 pb-3">
        {/* Compact week nav */}
        <button onClick={onPrevWeek}
          className="w-11 h-11 flex items-center justify-center rounded-xl shrink-0"
          style={{ background: "rgba(0,229,255,0.08)", border: "1px solid rgba(0,229,255,0.2)", color: "#00E5FF" }}>
          <ChevronLeft style={{ width: 18, height: 18 }} />
        </button>

        <div className="flex-1 text-center">
          <p style={{ fontSize: 14, fontWeight: 700, color: "#E2F0FF", ...F, lineHeight: 1.2 }}>{weekLabel}</p>
          <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>{shiftCount} shifts · {totalHours.toFixed(0)}h</p>
        </div>

        <button onClick={onNextWeek}
          className="w-11 h-11 flex items-center justify-center rounded-xl shrink-0"
          style={{ background: "rgba(0,229,255,0.08)", border: "1px solid rgba(0,229,255,0.2)", color: "#00E5FF" }}>
          <ChevronRight style={{ width: 18, height: 18 }} />
        </button>

      </div>

      {/* ── Desktop KPI strip ────────────────────────────────────── */}
      <div className="hidden md:flex items-stretch gap-2 pb-3 flex-wrap">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl"
          style={{ background: "rgba(14,23,45,0.7)", border: "1px solid rgba(0,229,255,0.12)", minWidth: 130 }}>
          <DollarSign style={{ width: 13, height: 13, color: "#4ADE80", flexShrink: 0 }} />
          <div>
            <p style={{ fontSize: 9, color: "rgba(148,185,230,0.45)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>Proj. Sales</p>
            <input value={projSales} onChange={e => onProjSalesChange(e.target.value)} type="number" placeholder="0"
              className="bg-transparent outline-none w-20 font-bold text-sm"
              style={{ color: "#E2F0FF", ...F }} />
          </div>
        </div>
        {[
          { label: "Total Hours", value: totalHours.toFixed(0) + "h", color: "#38BDF8" },
          { label: "Labor Cost",  value: `$${totalCost.toFixed(0)}`,  color: laborOver ? "#FF4D7A" : "#4ADE80" },
          { label: "Labor %",     value: laborPct ? `${laborPct}%` : "—", color: laborOver ? "#FF4D7A" : "#4ADE80" },
          { label: "Shifts",      value: shiftCount,                   color: "#A78BFA" },
          { label: "Coverage Gaps", value: coverageWarnings,           color: coverageWarnings > 0 ? "#FF4D7A" : "#4ADE80" },
        ].map(k => (
          <div key={k.label} className="flex flex-col justify-center px-3 py-2 rounded-xl"
            style={{ background: "rgba(14,23,45,0.7)", border: `1px solid ${k.color}18` }}>
            <p style={{ fontSize: 9, color: "rgba(148,185,230,0.45)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>{k.label}</p>
            <p style={{ fontSize: 16, fontWeight: 800, color: k.color, lineHeight: 1.2, ...F }}>{k.value}</p>
          </div>
        ))}
      </div>


      {/* ── Mobile: Publish pill (when drafts exist) ─────────────── */}
      {draftCount > 0 && (
        <button
          onClick={onPublish}
          disabled={notifying}
          className="fixed md:hidden z-40 flex items-center gap-2 rounded-full shadow-lg transition-all active:scale-95 disabled:opacity-50"
          style={{
            bottom: 92,
            right: 16,
            padding: "10px 18px",
            background: "#4ADE80",
            color: "#050B1E",
            boxShadow: "0 0 20px rgba(74,222,128,0.5), 0 4px 16px rgba(0,0,0,0.4)",
            fontSize: 13, fontWeight: 800, ...F,
          }}>
          {notifying
            ? <Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} />
            : <Bell style={{ width: 16, height: 16 }} />}
          Publish {draftCount}
        </button>
      )}

      {/* ── Mobile FAB (always visible) ──────────────────────────── */}
      <button
        onClick={onAddShift}
        className="fixed md:hidden z-40 flex items-center justify-center rounded-full shadow-lg transition-all active:scale-95"
        style={{
          bottom: 24,
          right: 20,
          width: 56,
          height: 56,
          background: "linear-gradient(135deg,#00cfff,#0066ff)",
          boxShadow: "0 0 24px rgba(0,207,255,0.5), 0 4px 16px rgba(0,0,0,0.4)",
        }}>
        <Plus style={{ width: 26, height: 26, color: "#fff" }} />
      </button>
    </>
  );
}