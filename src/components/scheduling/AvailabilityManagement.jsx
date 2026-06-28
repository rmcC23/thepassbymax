import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, parseISO, addDays } from "date-fns";
import { Check, X, Plus, Trash2, Loader2, Calendar, Users, ChevronDown, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useRole } from "@/hooks/useRole";

const F = { fontFamily: "Inter, sans-serif" };

const NEXT_DAYS = Array.from({ length: 28 }, (_, i) => {
  const d = addDays(new Date(), i);
  return { date: format(d, "yyyy-MM-dd"), label: format(d, "EEE"), num: format(d, "d"), month: format(d, "MMM") };
});

const UNAVAILABLE_REASONS = [
  "Vacation", "School", "Medical", "Second job", "Family commitment", "Other"
];

// ── Quick date picker with multi-select
function DatePicker({ selected, onToggle }) {
  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex gap-1.5" style={{ minWidth: "max-content" }}>
        {NEXT_DAYS.map(d => {
          const isSelected = selected.includes(d.date);
          const isToday = d.date === format(new Date(), "yyyy-MM-dd");
          return (
            <button key={d.date} onClick={() => onToggle(d.date)}
              className="flex flex-col items-center rounded-xl transition-all active:scale-95"
              style={{
                width: 44, height: 64, flexShrink: 0,
                background: isSelected ? "rgba(0,229,255,0.15)" : "rgba(255,255,255,0.04)",
                border: `1px solid ${isSelected ? "rgba(0,229,255,0.4)" : isToday ? "rgba(0,229,255,0.2)" : "rgba(255,255,255,0.08)"}`,
                justifyContent: "center", gap: 1,
              }}>
              <span style={{ fontSize: 8, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em",
                color: isSelected ? "#00E5FF" : isToday ? "rgba(0,229,255,0.7)" : "rgba(148,185,230,0.4)", ...F }}>
                {d.label}
              </span>
              <span style={{ fontSize: 15, fontWeight: 800, color: isSelected ? "#00E5FF" : "#E2F0FF", ...F }}>
                {d.num}
              </span>
              <span style={{ fontSize: 8, color: isSelected ? "rgba(0,229,255,0.6)" : "rgba(148,185,230,0.3)", ...F }}>{d.month}</span>
              {isSelected && <div className="w-1.5 h-1.5 rounded-full" style={{ background: "#00E5FF" }} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Add Availability Sheet
function AddAvailabilitySheet({ userName, isManager, employees, onClose, onSuccess }) {
  const [available, setAvailable] = useState(true);
  const [selectedDates, setSelectedDates] = useState([]);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [empName, setEmpName] = useState(isManager ? "" : userName);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const toggleDate = (d) => setSelectedDates(prev =>
    prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]
  );

  async function handleSave() {
    if (!selectedDates.length || !empName) return;
    setSaving(true);
    await Promise.all(selectedDates.map(date =>
      base44.entities.StaffAvailability.create({
        employee_name: empName,
        date,
        available,
        unavailable_reason: !available ? reason : "",
        notes,
      })
    ));
    setSaving(false);
    setDone(true);
    setTimeout(() => { onSuccess(); onClose(); }, 1400);
  }

  const isValid = selectedDates.length > 0 && empName && (available || reason);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-t-3xl overflow-hidden flex flex-col"
        style={{ background: "#070F24", border: "1px solid rgba(0,229,255,0.2)", maxHeight: "90vh" }}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: "rgba(148,185,230,0.3)" }} />
        </div>

        <div className="px-5 pb-6 flex-1 overflow-y-auto space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <p style={{ fontSize: 17, fontWeight: 700, color: "#E2F0FF", ...F }}>Update Availability</p>
              <p style={{ fontSize: 11, color: "rgba(148,185,230,0.4)", ...F }}>
                {selectedDates.length > 0 ? `${selectedDates.length} date${selectedDates.length > 1 ? "s" : ""} selected` : "Select dates below"}
              </p>
            </div>
            <button onClick={onClose} className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <X style={{ width: 14, height: 14, color: "rgba(148,185,230,0.4)" }} />
            </button>
          </div>

          {/* Manager: employee select */}
          {isManager && (
            <div>
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F, display: "block", marginBottom: 6 }}>
                Employee
              </label>
              <div className="relative">
                <select value={empName} onChange={e => setEmpName(e.target.value)}
                  style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF",
                    borderRadius: 12, padding: "0 14px", height: 48, width: "100%", fontSize: 14, outline: "none",
                    colorScheme: "dark", appearance: "none", WebkitAppearance: "none", ...F }}>
                  <option value="">Select employee…</option>
                  {employees.map(e => (
                    <option key={e.id} value={e.display_name || `${e.first_name} ${e.last_name}`}>
                      {e.display_name || `${e.first_name} ${e.last_name}`}
                    </option>
                  ))}
                </select>
                <ChevronDown style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", width: 15, height: 15, color: "rgba(148,185,230,0.4)", pointerEvents: "none" }} />
              </div>
            </div>
          )}

          {/* Available toggle */}
          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F, display: "block", marginBottom: 8 }}>
              Status
            </label>
            <div className="flex gap-2">
              <button onClick={() => setAvailable(true)}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl font-semibold transition-all"
                style={{
                  height: 48, background: available ? "rgba(74,222,128,0.12)" : "rgba(255,255,255,0.04)",
                  border: `1px solid ${available ? "rgba(74,222,128,0.4)" : "rgba(255,255,255,0.08)"}`,
                  color: available ? "#4ADE80" : "rgba(148,185,230,0.4)", fontSize: 14, ...F,
                }}>
                <Check style={{ width: 15, height: 15 }} /> Available
              </button>
              <button onClick={() => setAvailable(false)}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl font-semibold transition-all"
                style={{
                  height: 48, background: !available ? "rgba(255,77,122,0.1)" : "rgba(255,255,255,0.04)",
                  border: `1px solid ${!available ? "rgba(255,77,122,0.35)" : "rgba(255,255,255,0.08)"}`,
                  color: !available ? "#FF4D7A" : "rgba(148,185,230,0.4)", fontSize: 14, ...F,
                }}>
                <X style={{ width: 15, height: 15 }} /> Unavailable
              </button>
            </div>
          </div>

          {/* Reason (if unavailable) */}
          {!available && (
            <div>
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F, display: "block", marginBottom: 8 }}>
                Reason
              </label>
              <div className="flex flex-wrap gap-2">
                {UNAVAILABLE_REASONS.map(r => (
                  <button key={r} onClick={() => setReason(r)}
                    className="px-3 rounded-xl text-xs font-semibold transition-all"
                    style={{
                      height: 36, background: reason === r ? "rgba(255,77,122,0.12)" : "rgba(255,255,255,0.04)",
                      border: `1px solid ${reason === r ? "rgba(255,77,122,0.35)" : "rgba(255,255,255,0.08)"}`,
                      color: reason === r ? "#FF4D7A" : "rgba(148,185,230,0.5)", ...F,
                    }}>{r}</button>
                ))}
              </div>
            </div>
          )}

          {/* Date picker */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F }}>
                Dates (next 28 days)
              </label>
              {selectedDates.length > 0 && (
                <button onClick={() => setSelectedDates([])}
                  style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", ...F }}>
                  Clear
                </button>
              )}
            </div>
            <DatePicker selected={selectedDates} onToggle={toggleDate} />
          </div>

          {/* Notes */}
          <div>
            <label style={{ fontSize: 10, color: "rgba(148,185,230,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", ...F, display: "block", marginBottom: 6 }}>
              Notes (optional)
            </label>
            <input value={notes} onChange={e => setNotes(e.target.value)}
              placeholder="Any extra details for the manager…"
              className="w-full outline-none rounded-xl px-4"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#E2F0FF", height: 48, fontSize: 13, ...F }} />
          </div>

          {done ? (
            <div className="flex items-center justify-center gap-3 py-4 rounded-2xl"
              style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.25)" }}>
              <Check style={{ width: 20, height: 20, color: "#4ADE80" }} />
              <p style={{ fontSize: 14, fontWeight: 700, color: "#4ADE80", ...F }}>
                {selectedDates.length} date{selectedDates.length > 1 ? "s" : ""} saved!
              </p>
            </div>
          ) : (
            <div className="flex gap-3">
              <button onClick={onClose}
                className="flex-1 flex items-center justify-center rounded-xl text-sm font-medium"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.5)", height: 52, ...F }}>
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving || !isValid}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl font-bold disabled:opacity-40 transition-all active:scale-95"
                style={{ background: isValid ? "#00E5FF" : "rgba(0,229,255,0.2)", color: "#050B1E", height: 52, fontSize: 14, ...F }}>
                {saving ? <Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 16, height: 16 }} />}
                {saving ? "Saving…" : `Save ${selectedDates.length > 1 ? `${selectedDates.length} dates` : "Availability"}`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AvailabilityManagement() {
  const qc = useQueryClient();
  const { isManager, userName } = useRole();
  const [showAdd, setShowAdd] = useState(false);

  const { data: allAvailability = [], isLoading } = useQuery({
    queryKey: ["staff-availability"],
    queryFn: () => base44.entities.StaffAvailability.filter({}),
    staleTime: 1000 * 60 * 3,
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees-active"],
    queryFn: () => base44.entities.Employee.filter({ status: "active" }),
    enabled: isManager,
    staleTime: 1000 * 60 * 5,
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.StaffAvailability.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["staff-availability"] });
      toast.success("Record removed");
    },
    onError: () => toast.error("Failed to remove — try again"),
  });

  const myRecords = allAvailability.filter(a => a.employee_name === userName)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Group team records by employee
  const teamByEmployee = {};
  if (isManager) {
    allAvailability.forEach(a => {
      if (!teamByEmployee[a.employee_name]) teamByEmployee[a.employee_name] = [];
      teamByEmployee[a.employee_name].push(a);
    });
  }

  const today = format(new Date(), "yyyy-MM-dd");
  const upcomingMine = myRecords.filter(r => r.date >= today);
  const pastMine = myRecords.filter(r => r.date < today);

  return (
    <div className="space-y-5" style={{ ...F }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "#E2F0FF", ...F }}>Availability</h2>
          <p style={{ fontSize: 12, color: "rgba(148,185,230,0.4)", ...F, marginTop: 2 }}>
            Let your manager know when you're available
          </p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 rounded-xl font-bold transition-all active:scale-95"
          style={{ background: "#00E5FF", color: "#050B1E", height: 44, fontSize: 13, ...F }}>
          <Plus style={{ width: 15, height: 15 }} /> Update
        </button>
      </div>

      {/* My upcoming availability */}
      {!isManager && (
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 10, ...F }}>
            My Upcoming
          </p>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 style={{ width: 24, height: 24, color: "#00E5FF", animation: "spin 1s linear infinite" }} />
            </div>
          ) : upcomingMine.length === 0 ? (
            <div className="py-10 text-center rounded-2xl space-y-2"
              style={{ background: "rgba(255,255,255,0.02)", border: "1px dashed rgba(0,229,255,0.1)" }}>
              <Calendar style={{ width: 32, height: 32, color: "rgba(0,229,255,0.2)", margin: "0 auto" }} />
              <p style={{ fontSize: 14, fontWeight: 600, color: "rgba(148,185,230,0.4)", ...F }}>No availability set</p>
              <p style={{ fontSize: 12, color: "rgba(148,185,230,0.25)", ...F }}>
                Add upcoming dates so your manager can schedule you accurately
              </p>
              <button onClick={() => setShowAdd(true)}
                className="px-4 rounded-xl text-sm font-semibold"
                style={{ background: "rgba(0,229,255,0.08)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.15)", height: 40 }}>
                + Add Availability
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {upcomingMine.map(rec => (
                <div key={rec.id} className="flex items-center gap-3 px-4 rounded-2xl"
                  style={{
                    background: rec.available ? "rgba(74,222,128,0.06)" : "rgba(255,77,122,0.06)",
                    border: `1px solid ${rec.available ? "rgba(74,222,128,0.18)" : "rgba(255,77,122,0.18)"}`,
                    height: 56,
                  }}>
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: rec.available ? "rgba(74,222,128,0.12)" : "rgba(255,77,122,0.1)" }}>
                    {rec.available
                      ? <Check style={{ width: 14, height: 14, color: "#4ADE80" }} />
                      : <X style={{ width: 14, height: 14, color: "#FF4D7A" }} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p style={{ fontSize: 13, fontWeight: 600, color: "#E2F0FF", ...F }}>
                      {format(parseISO(rec.date), "EEE, MMM d")}
                    </p>
                    {!rec.available && rec.unavailable_reason && (
                      <p style={{ fontSize: 11, color: "rgba(148,185,230,0.5)", ...F }}>{rec.unavailable_reason}</p>
                    )}
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: rec.available ? "#4ADE80" : "#FF4D7A", ...F }}>
                    {rec.available ? "Available" : "Unavailable"}
                  </span>
                  <button onClick={() => remove.mutate(rec.id)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg ml-1 transition-opacity hover:opacity-60">
                    <Trash2 style={{ width: 13, height: 13, color: "rgba(148,185,230,0.35)" }} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Manager: team view */}
      {isManager && (
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 10, ...F }}>
            Team Availability ({allAvailability.length} records)
          </p>
          {Object.keys(teamByEmployee).length === 0 ? (
            <div className="py-10 text-center rounded-2xl"
              style={{ background: "rgba(255,255,255,0.02)", border: "1px dashed rgba(0,229,255,0.1)" }}>
              <Users style={{ width: 32, height: 32, color: "rgba(0,229,255,0.2)", margin: "0 auto 8px" }} />
              <p style={{ fontSize: 14, fontWeight: 600, color: "rgba(148,185,230,0.4)", ...F }}>No team availability on file</p>
            </div>
          ) : (
            <div className="space-y-3">
              {Object.entries(teamByEmployee)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([emp, records]) => {
                  const upcoming = records.filter(r => r.date >= today).sort((a, b) => a.date.localeCompare(b.date));
                  const unavailCount = upcoming.filter(r => !r.available).length;
                  const availCount = upcoming.filter(r => r.available).length;
                  return (
                    <div key={emp} className="rounded-2xl overflow-hidden"
                      style={{ background: "rgba(8,18,42,0.7)", border: "1px solid rgba(0,229,255,0.08)" }}>
                      <div className="flex items-center gap-3 px-4 py-3"
                        style={{ borderBottom: upcoming.length ? "1px solid rgba(0,229,255,0.06)" : "none" }}>
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                          style={{ background: "linear-gradient(135deg,#0066ff,#00cfff)", color: "#fff" }}>
                          {emp.split(" ").map(n => n[0]).join("").slice(0, 2)}
                        </div>
                        <p style={{ fontSize: 13, fontWeight: 700, color: "#E2F0FF", flex: 1, ...F }}>{emp}</p>
                        <div className="flex items-center gap-2">
                          {availCount > 0 && (
                            <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 99,
                              background: "rgba(74,222,128,0.12)", color: "#4ADE80", ...F }}>
                              {availCount} avail
                            </span>
                          )}
                          {unavailCount > 0 && (
                            <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 99,
                              background: "rgba(255,77,122,0.1)", color: "#FF4D7A", ...F }}>
                              {unavailCount} off
                            </span>
                          )}
                        </div>
                      </div>
                      {upcoming.slice(0, 4).map(rec => (
                        <div key={rec.id} className="flex items-center gap-3 px-4 py-2.5"
                          style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                          <div className="w-2 h-2 rounded-full shrink-0"
                            style={{ background: rec.available ? "#4ADE80" : "#FF4D7A" }} />
                          <p style={{ fontSize: 12, color: "#E2F0FF", flex: 1, ...F }}>
                            {format(parseISO(rec.date), "EEE, MMM d")}
                          </p>
                          <p style={{ fontSize: 11, color: rec.available ? "#4ADE80" : "#FF4D7A", ...F }}>
                            {rec.available ? "Available" : rec.unavailable_reason || "Unavailable"}
                          </p>
                          <button onClick={() => remove.mutate(rec.id)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg ml-1 transition-opacity hover:opacity-60">
                            <Trash2 style={{ width: 12, height: 12, color: "rgba(148,185,230,0.3)" }} />
                          </button>
                        </div>
                      ))}
                      {upcoming.length > 4 && (
                        <p style={{ fontSize: 11, color: "rgba(148,185,230,0.3)", padding: "8px 16px", ...F }}>
                          + {upcoming.length - 4} more dates
                        </p>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {showAdd && (
        <AddAvailabilitySheet
          userName={userName}
          isManager={isManager}
          employees={employees}
          onClose={() => setShowAdd(false)}
          onSuccess={() => qc.invalidateQueries({ queryKey: ["staff-availability"] })} />
      )}
    </div>
  );
}