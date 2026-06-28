import { useState, useEffect } from "react";
import { X, Clock, Plus, HelpCircle, ChevronDown, Check } from "lucide-react";
import { format } from "date-fns";

const F = { fontFamily: "Inter, sans-serif" };

const QUICK_TIMES = [
  { label: "AM",    start: "07:00", end: "15:00" },
  { label: "MID",   start: "11:00", end: "19:00" },
  { label: "PM",    start: "15:00", end: "23:00" },
  { label: "CLOSE", start: "17:00", end: "23:00" },
];

const DAYS = [
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
  { label: "Sun", value: 0 },
];

export default function ShiftCreationDialog({
  open,
  onOpenChange,
  employeeName,
  date,
  onSave,
  saving,
  employees,
  weekDays
}) {
  const [activeTab, setActiveTab] = useState("shift");
  const [formData, setFormData] = useState({
    employee_name: employeeName || "",
    department: "",
    position: "",
    date: date || "",
    start_time: "07:30",
    end_time: "15:00",
    hourly_rate: "",
    break_minutes: 0,
    notes: "",
    is_close: false,
    is_bd: false,
  });

  useEffect(() => {
    if (open) {
      setFormData({
        employee_name: employeeName || "",
        department: "",
        position: "",
        date: date || "",
        start_time: "07:30",
        end_time: "15:00",
        hourly_rate: "",
        break_minutes: 0,
        notes: "",
        is_close: false,
        is_bd: false,
      });
      setActiveTab("shift");
    }
  }, [open, employeeName, date]);

  const calculateHours = () => {
    if (!formData.start_time || !formData.end_time) return 0;
    const [sh, sm] = formData.start_time.split(":").map(Number);
    const [eh, em] = formData.end_time.split(":").map(Number);
    return Math.max(0, ((eh * 60 + em) - (sh * 60 + sm)) / 60);
  };

  const set = (k, v) => setFormData(prev => ({ ...prev, [k]: v }));
  const isComplete = formData.employee_name && formData.date && formData.start_time && formData.end_time;

  const getSelectedDayIndex = () => {
    if (!formData.date) return -1;
    const dayOfWeek = new Date(formData.date + "T12:00:00").getDay();
    return DAYS.findIndex(d => d.value === dayOfWeek);
  };

  if (!open) return null;

  const inputStyle = {
    background: "rgba(0,229,255,0.05)",
    border: "1px solid rgba(0,229,255,0.18)",
    color: "#E2F0FF",
    borderRadius: 12,
    padding: "0 14px",
    height: 48,
    width: "100%",
    fontSize: 14,
    outline: "none",
    colorScheme: "dark",
    appearance: "none",
    WebkitAppearance: "none",
    ...F,
  };

  const labelStyle = {
    fontSize: 10,
    color: "rgba(148,185,230,0.5)",
    textTransform: "uppercase",
    letterSpacing: "0.1em",
    display: "block",
    marginBottom: 6,
    ...F,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onOpenChange(false)}>

      <div className="w-full md:max-w-[520px] rounded-t-3xl md:rounded-2xl overflow-hidden flex flex-col max-h-[92vh]"
        style={{ background: "#070F24", border: "1px solid rgba(0,229,255,0.2)", boxShadow: "0 0 40px rgba(0,229,255,0.1)" }}>

        {/* Mobile drag handle */}
        <div className="flex justify-center pt-3 pb-1 md:hidden">
          <div className="w-10 h-1 rounded-full" style={{ background: "rgba(148,185,230,0.3)" }} />
        </div>

        {/* Header + Tabs */}
        <div className="px-5 pt-3 pb-0 shrink-0" style={{ borderBottom: "1px solid rgba(0,229,255,0.1)" }}>
          <div className="flex items-center justify-between mb-3">
            <p style={{ fontSize: 16, fontWeight: 700, color: "#E2F0FF", ...F }}>
              {formData.employee_name ? `Shift for ${formData.employee_name}` : "New Shift"}
            </p>
            <button onClick={() => onOpenChange(false)}
              className="w-10 h-10 flex items-center justify-center rounded-xl"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <X style={{ width: 16, height: 16, color: "rgba(148,185,230,0.5)" }} />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-0">
            {[
              { id: "shift",   label: "New Shift" },
              { id: "timeoff", label: "Time Off"  },
            ].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className="px-4 pb-3 text-sm font-medium transition-all"
                style={{
                  color: activeTab === tab.id ? "#00E5FF" : "rgba(148,185,230,0.4)",
                  borderBottom: activeTab === tab.id ? "2px solid #00E5FF" : "2px solid transparent",
                  ...F,
                  minHeight: 44,
                }}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {activeTab === "shift" ? (
            <>
              {/* Employee */}
              <div>
                <label style={labelStyle}>Employee</label>
                <div className="relative">
                  <select value={formData.employee_name}
                    onChange={e => set("employee_name", e.target.value)}
                    style={inputStyle}>
                    <option value="">Select employee…</option>
                    {(employees || []).map(emp => (
                      <option key={emp.id} value={emp.display_name || `${emp.first_name} ${emp.last_name}`}>
                        {emp.display_name || `${emp.first_name} ${emp.last_name}`}
                      </option>
                    ))}
                  </select>
                  <ChevronDown style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", width: 16, height: 16, color: "rgba(148,185,230,0.4)", pointerEvents: "none" }} />
                </div>
              </div>

              {/* Department + Position */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label style={labelStyle}>Department</label>
                  <div className="relative">
                    <select value={formData.department}
                      onChange={e => set("department", e.target.value)}
                      style={inputStyle}>
                      <option value="">Select…</option>
                      <option value="Kitchen">Kitchen</option>
                      <option value="FOH">Front of House</option>
                      <option value="Bar">Bar</option>
                      <option value="Management">Management</option>
                    </select>
                    <ChevronDown style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", width: 14, height: 14, color: "rgba(148,185,230,0.4)", pointerEvents: "none" }} />
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Position</label>
                  <div className="relative">
                    <select value={formData.position}
                      onChange={e => set("position", e.target.value)}
                      style={inputStyle}>
                      <option value="">Select…</option>
                      <option value="Cook">Cook</option>
                      <option value="Server">Server</option>
                      <option value="Bartender">Bartender</option>
                      <option value="Host">Host</option>
                      <option value="Manager">Manager</option>
                    </select>
                    <ChevronDown style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", width: 14, height: 14, color: "rgba(148,185,230,0.4)", pointerEvents: "none" }} />
                  </div>
                </div>
              </div>

              {/* Times */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label style={labelStyle}>Shift Time</label>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#4ADE80", ...F }}>
                    {calculateHours().toFixed(1)} hrs
                  </span>
                </div>

                {/* Quick presets */}
                <div className="grid grid-cols-4 gap-2 mb-3">
                  {QUICK_TIMES.map(qt => (
                    <button key={qt.label}
                      onClick={() => setFormData(prev => ({ ...prev, start_time: qt.start, end_time: qt.end }))}
                      className="rounded-xl text-xs font-bold transition-all active:scale-95"
                      style={{
                        height: 44,
                        background: formData.start_time === qt.start ? "rgba(0,229,255,0.15)" : "rgba(255,255,255,0.04)",
                        border: `1px solid ${formData.start_time === qt.start ? "rgba(0,229,255,0.4)" : "rgba(255,255,255,0.08)"}`,
                        color: formData.start_time === qt.start ? "#00E5FF" : "rgba(148,185,230,0.5)",
                        ...F,
                      }}>
                      {qt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label style={{ ...labelStyle, marginBottom: 4 }}>Start</label>
                    <input type="time" value={formData.start_time}
                      onChange={e => set("start_time", e.target.value)}
                      style={inputStyle} />
                  </div>
                  <div>
                    <label style={{ ...labelStyle, marginBottom: 4 }}>End</label>
                    <input type="time" value={formData.end_time}
                      onChange={e => set("end_time", e.target.value)}
                      style={inputStyle} />
                  </div>
                </div>
              </div>

              {/* Hourly Rate */}
              <div>
                <label style={labelStyle}>Hourly Rate ($)</label>
                <input type="number" step="0.50" min="0"
                  placeholder="e.g. 15.00"
                  value={formData.hourly_rate}
                  onChange={e => set("hourly_rate", e.target.value)}
                  style={inputStyle} />
              </div>

              {/* Day selector */}
              <div>
                <label style={labelStyle}>Day</label>
                <div className="grid grid-cols-7 gap-1.5">
                  {DAYS.map((day, idx) => {
                    const isSelected = idx === getSelectedDayIndex();
                    return (
                      <button key={day.label}
                        onClick={() => {
                          const base = formData.date
                            ? new Date(formData.date + "T12:00:00")
                            : new Date();
                          const currentDayOfWeek = base.getDay();
                          let diff = day.value - currentDayOfWeek;
                          // Keep within the same week
                          const newDate = new Date(base);
                          newDate.setDate(newDate.getDate() + diff);
                          set("date", format(newDate, "yyyy-MM-dd"));
                        }}
                        className="rounded-xl text-xs font-bold transition-all active:scale-95"
                        style={{
                          height: 44,
                          background: isSelected ? "#00E5FF" : "rgba(255,255,255,0.04)",
                          border: `1px solid ${isSelected ? "#00E5FF" : "rgba(255,255,255,0.08)"}`,
                          color: isSelected ? "#050B1E" : "rgba(148,185,230,0.5)",
                          ...F,
                        }}>
                        {day.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label style={labelStyle}>Notes (optional)</label>
                <textarea
                  placeholder="Add notes the employee needs to know about this shift…"
                  rows={2}
                  value={formData.notes}
                  onChange={e => set("notes", e.target.value)}
                  className="w-full outline-none resize-none"
                  style={{
                    ...inputStyle,
                    height: "auto",
                    padding: "12px 14px",
                    lineHeight: 1.5,
                  }} />
              </div>

              {/* Close / BD toggles */}
              <div className="flex gap-4">
                {[
                  { key: "is_close", label: "Close" },
                  { key: "is_bd",    label: "BD" },
                ].map(toggle => (
                  <button key={toggle.key}
                    onClick={() => set(toggle.key, !formData[toggle.key])}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all active:scale-95"
                    style={{
                      background: formData[toggle.key] ? "rgba(0,229,255,0.12)" : "rgba(255,255,255,0.04)",
                      border: `1px solid ${formData[toggle.key] ? "rgba(0,229,255,0.3)" : "rgba(255,255,255,0.08)"}`,
                      minHeight: 44,
                    }}>
                    <div className="w-5 h-5 rounded flex items-center justify-center"
                      style={{ background: formData[toggle.key] ? "#00E5FF" : "rgba(255,255,255,0.08)", border: `1px solid ${formData[toggle.key] ? "#00E5FF" : "rgba(255,255,255,0.2)"}` }}>
                      {formData[toggle.key] && <Check style={{ width: 12, height: 12, color: "#050B1E" }} />}
                    </div>
                    <span style={{ fontSize: 13, color: formData[toggle.key] ? "#00E5FF" : "rgba(148,185,230,0.5)", fontWeight: 600, ...F }}>{toggle.label}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="py-10 text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto"
                style={{ background: "rgba(167,139,250,0.1)", border: "1px solid rgba(167,139,250,0.2)" }}>
                <span style={{ fontSize: 28 }}>🗓️</span>
              </div>
              <p style={{ fontSize: 15, fontWeight: 700, color: "#E2F0FF", ...F }}>Use Time Off Management</p>
              <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", ...F, maxWidth: 260, margin: "0 auto" }}>
                Go to Time Off Requests in the left sidebar to submit a time-off request.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 flex gap-3 shrink-0"
          style={{ borderTop: "1px solid rgba(0,229,255,0.1)", background: "rgba(5,11,30,0.8)" }}>
          <button onClick={() => onOpenChange(false)}
            className="flex-1 flex items-center justify-center rounded-xl text-sm font-medium"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.6)", height: 52, ...F }}>
            Cancel
          </button>
          {activeTab === "shift" && (
            <button onClick={() => onSave({ ...formData, hourly_rate: parseFloat(formData.hourly_rate) || 0 })}
              disabled={!isComplete || saving}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:opacity-40 transition-all active:scale-95"
              style={{ background: isComplete ? "#00E5FF" : "rgba(0,229,255,0.2)", color: "#050B1E", height: 52, ...F }}>
              {saving
                ? <><span style={{ fontSize: 13 }}>Saving…</span></>
                : <><Check style={{ width: 16, height: 16 }} /> Save Shift</>
              }
            </button>
          )}
        </div>
      </div>
    </div>
  );
}