/**
 * TemplateShiftEditor — inline editor for shift rows inside a weekly template.
 */
import { useState } from "react";
import { Plus, Trash2, Copy } from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const POSITIONS = ["Server", "Bartender", "Host", "Line Cook", "Prep Cook", "Dishwasher", "Busser", "Expo", "Manager", "Barback"];

function hrs(s, e) {
  if (!s || !e) return 0;
  const [sh, sm] = s.split(":").map(Number);
  const [eh, em] = e.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
}

export default function TemplateShiftEditor({ shifts = [], onChange }) {
  function add() {
    onChange([...shifts, { day_of_week: 1, position_name: "Server", start_time: "09:00", end_time: "17:00", min_staff: 1, hourly_rate: "", notes: "", color: "#38BDF8" }]);
  }
  function remove(i) { onChange(shifts.filter((_, idx) => idx !== i)); }
  function dupe(i) { onChange([...shifts, { ...shifts[i] }]); }
  function update(i, k, v) {
    const next = [...shifts];
    next[i] = { ...next[i], [k]: v };
    onChange(next);
  }

  const totalHrs = shifts.reduce((s, sh) => s + hrs(sh.start_time, sh.end_time) * (sh.min_staff || 1), 0);
  const totalCost = shifts.reduce((s, sh) => s + hrs(sh.start_time, sh.end_time) * (sh.min_staff || 1) * (parseFloat(sh.hourly_rate) || 0), 0);

  return (
    <div className="space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>
          Shifts ({shifts.length}) · {totalHrs.toFixed(0)}h/wk{totalCost > 0 ? ` · ~$${totalCost.toFixed(0)}/wk` : ""}
        </p>
        <button onClick={add}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-opacity hover:opacity-80"
          style={{ background: "rgba(0,229,255,0.1)", border: "1px solid rgba(0,229,255,0.2)", color: "#00E5FF", ...F }}>
          <Plus style={{ width: 11, height: 11 }} /> Add Shift
        </button>
      </div>

      {shifts.length === 0 && (
        <p style={{ fontSize: 12, color: "rgba(148,185,230,0.3)", textAlign: "center", padding: "16px 0", ...F }}>No shifts yet. Click Add Shift.</p>
      )}

      <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
        {shifts.map((sh, i) => (
          <div key={i} className="grid gap-1.5 p-2.5 rounded-xl"
            style={{ gridTemplateColumns: "90px 1fr 70px 70px 50px 50px auto", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            {/* Day */}
            <select value={sh.day_of_week} onChange={e => update(i, "day_of_week", parseInt(e.target.value))}
              className="px-2 py-1 rounded-lg outline-none text-xs"
              style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }}>
              {DAYS.map((d, di) => <option key={di} value={di}>{d}</option>)}
            </select>
            {/* Position */}
            <input list={`pos-list-${i}`} value={sh.position_name} onChange={e => update(i, "position_name", e.target.value)}
              placeholder="Position"
              className="px-2 py-1 rounded-lg outline-none text-xs"
              style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }} />
            <datalist id={`pos-list-${i}`}>{POSITIONS.map(p => <option key={p} value={p} />)}</datalist>
            {/* Start */}
            <input type="time" value={sh.start_time} onChange={e => update(i, "start_time", e.target.value)}
              className="px-2 py-1 rounded-lg outline-none text-xs"
              style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F, colorScheme: "dark" }} />
            {/* End */}
            <input type="time" value={sh.end_time} onChange={e => update(i, "end_time", e.target.value)}
              className="px-2 py-1 rounded-lg outline-none text-xs"
              style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F, colorScheme: "dark" }} />
            {/* Staff */}
            <input type="number" min="1" max="20" value={sh.min_staff || 1} onChange={e => update(i, "min_staff", parseInt(e.target.value))}
              className="px-2 py-1 rounded-lg outline-none text-xs text-center"
              style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }}
              title="Min staff" />
            {/* Rate */}
            <input type="number" min="0" step="0.5" value={sh.hourly_rate || ""} onChange={e => update(i, "hourly_rate", e.target.value)}
              placeholder="$/hr" className="px-2 py-1 rounded-lg outline-none text-xs"
              style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", ...F }} />
            {/* Actions */}
            <div className="flex items-center gap-1">
              <button onClick={() => dupe(i)} className="w-6 h-6 flex items-center justify-center rounded-lg transition-opacity hover:opacity-70"
                style={{ color: "rgba(148,185,230,0.4)" }}>
                <Copy style={{ width: 10, height: 10 }} />
              </button>
              <button onClick={() => remove(i)} className="w-6 h-6 flex items-center justify-center rounded-lg transition-opacity hover:opacity-70"
                style={{ color: "rgba(255,77,122,0.5)" }}>
                <Trash2 style={{ width: 10, height: 10 }} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}