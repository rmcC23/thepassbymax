import { useState } from "react";
import { useRole } from "../../hooks/useRole";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Plus, ChevronLeft, ChevronRight, Archive, Bell, Repeat2, X, Check, Loader2 } from "lucide-react";
import { format, startOfWeek, addDays, addWeeks, subWeeks } from "date-fns";
import { toast } from "sonner";
import RequestShiftSwap from "./RequestShiftSwap";
import SwapRequestsPanel from "./SwapRequestsPanel";
import DesktopCalendarGrid from "./DesktopCalendarGrid";
import EmployeePanel from "./EmployeePanel";
import ShiftCreationDialog from "./ShiftCreationDialog";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const QUICK_TIMES = [
  { label: "AM", start: "07:00", end: "15:00" },
  { label: "MID", start: "11:00", end: "19:00" },
  { label: "PM", start: "15:00", end: "23:00" },
  { label: "CLOSE", start: "17:00", end: "23:00" },
];

function hoursFromTimes(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
}

const EMPTY_FORM = { employee_name: "", role: "", date: "", start_time: "09:00", end_time: "17:00", hourly_rate: "" };

export default function WeeklySchedule() {
  const qc = useQueryClient();
  const { isManager, userName } = useRole();
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 0 }));
  const [form, setForm] = useState(null); // null = closed, object = open
  const [editShift, setEditShift] = useState(null); // shift being edited
  const [selectedShift, setSelectedShift] = useState(null); // for swap
  const [showSwapPanel, setShowSwapPanel] = useState(false);
  const [projectedSales, setProjectedSales] = useState("");
  const [notifying, setNotifying] = useState(false);
  const [shiftDialogOpen, setShiftDialogOpen] = useState(false);
  const [selectedCell, setSelectedCell] = useState({ employee_name: "", date: "" });

  const weekEnd = addDays(weekStart, 6);
  const weekStartStr = format(weekStart, "yyyy-MM-dd");

  const { data: allShifts = [], error: shiftsError } = useQuery({
    queryKey: ["schedule-shifts", weekStartStr],
    queryFn: () => base44.entities.ScheduleShift.filter({ week_start: weekStartStr }),
  });

  if (shiftsError) {
    console.error("Error loading shifts:", shiftsError);
  }

  const { data: employees = [], error: employeesError } = useQuery({
    queryKey: ["employees-active"],
    queryFn: () => base44.entities.Employee.filter({ status: "active" }),
  });

  if (employeesError) {
    console.error("Error loading employees:", employeesError);
  }

  const shifts = isManager ? allShifts : allShifts.filter(s => s.employee_name === userName);

  const create = useMutation({
    mutationFn: (data) => base44.entities.ScheduleShift.create({ ...data, week_start: weekStartStr }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["schedule-shifts"] });
      toast.success(`Shift added for ${vars.employee_name}`);
      setShiftDialogOpen(false);
    },
  });

  const update = useMutation({
    mutationFn: ({ id, data }) => base44.entities.ScheduleShift.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["schedule-shifts"] });
      toast.success("Shift updated");
      setEditShift(null);
    },
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.ScheduleShift.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["schedule-shifts"] }),
  });

  const archiveWeek = useMutation({
    mutationFn: async () => {
      for (const s of shifts) await base44.entities.ScheduleShift.update(s.id, { status: "cancelled" });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["schedule-shifts"] }),
  });

  const totalLaborCost = shifts.reduce((acc, s) => acc + hoursFromTimes(s.start_time, s.end_time) * (s.hourly_rate || 0), 0);
  const totalHours = shifts.reduce((acc, s) => acc + hoursFromTimes(s.start_time, s.end_time), 0);
  const sales = parseFloat(projectedSales) || 0;
  const laborPct = sales > 0 ? ((totalLaborCost / sales) * 100).toFixed(1) : null;
  const laborOver = laborPct !== null && parseFloat(laborPct) > 30;

  const weekDays = DAYS.map((d, i) => ({
    label: d,
    date: format(addDays(weekStart, i), "yyyy-MM-dd"),
    display: format(addDays(weekStart, i), "M/d"),
  }));

  function openAddForm(employeeName = "", date = "") {
    setSelectedCell({ employee_name: employeeName, date });
    setShiftDialogOpen(true);
  }

  function handleSaveShift(data) {
    create.mutate({ 
      ...data,
      location_id: "default",
      location_name: "Main Location",
      position_name: data.position,
      role: data.position,
      break_minutes: data.break_minutes,
      notes: data.notes,
      status: "draft",
    });
  }

  function openEditShift(shift) {
    setEditShift({ ...shift });
    setForm(null);
  }

  function applyQuickTime(qt) {
    if (editShift) {
      setEditShift(s => ({ ...s, start_time: qt.start, end_time: qt.end }));
    } else if (form) {
      setForm(f => ({ ...f, start_time: qt.start, end_time: qt.end }));
    }
  }

  function detectConflict(empName, date, startTime, endTime, excludeId = null) {
    const toMins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
    const newStart = toMins(startTime);
    const newEnd = toMins(endTime);
    return allShifts.some(s => {
      if (s.id === excludeId) return false;
      if (s.employee_name !== empName || s.date !== date) return false;
      const sStart = toMins(s.start_time);
      const sEnd = toMins(s.end_time);
      return newStart < sEnd && newEnd > sStart;
    });
  }

  function saveForm() {
    if (!form.employee_name || !form.date) return;
    if (detectConflict(form.employee_name, form.date, form.start_time, form.end_time)) {
      toast.error(`${form.employee_name} already has a shift that overlaps on ${form.date}`);
      return;
    }
    create.mutate({ ...form, hourly_rate: parseFloat(form.hourly_rate) || 0 });
  }

  function saveEdit() {
    if (!editShift) return;
    if (detectConflict(editShift.employee_name, editShift.date, editShift.start_time, editShift.end_time, editShift.id)) {
      toast.error(`${editShift.employee_name} already has a shift that overlaps on ${editShift.date}`);
      return;
    }
    const { id, ...data } = editShift;
    update.mutate({ id, data: { ...data, hourly_rate: parseFloat(editShift.hourly_rate) || 0 } });
  }

  async function notifyStaff() {
    setNotifying(true);
    try {
      await base44.functions.invoke("sendShiftNotification", {});
      toast.success("Notifications sent");
    } catch {
      toast.error("Failed to send notifications");
    }
    setNotifying(false);
  }

  const empNames = employees.map(e => e.display_name || `${e.first_name} ${e.last_name}`);
  const empRoles = [...new Set(employees.flatMap(e => e.position_ids || []))];

  // Shared inline form UI
  function InlineForm({ data, setData, onSave, onCancel, saving, title }) {
    return (
      <div className="bg-muted/60 border border-border rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm">{title}</h3>
          <button onClick={onCancel} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
        </div>

        {/* Quick time presets */}
        <div className="flex gap-2">
          {QUICK_TIMES.map(qt => (
            <button
              key={qt.label}
              onClick={() => applyQuickTime(qt)}
              className="text-xs px-2.5 py-1 rounded-lg border border-border hover:border-primary/50 hover:bg-primary/10 transition-colors font-mono"
            >
              {qt.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {/* Employee name — datalist for fast autocomplete */}
          <div className="md:col-span-2">
            <input
              list="emp-list"
              className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
              placeholder="Employee name"
              value={data.employee_name}
              onChange={e => setData(d => ({ ...d, employee_name: e.target.value }))}
            />
            <datalist id="emp-list">
              {empNames.map(n => <option key={n} value={n} />)}
            </datalist>
          </div>

          <input
            className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="Role / Position"
            value={data.role}
            onChange={e => setData(d => ({ ...d, role: e.target.value }))}
          />

          <select
            className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            value={data.date}
            onChange={e => setData(d => ({ ...d, date: e.target.value }))}
          >
            <option value="">Day</option>
            {weekDays.map(d => <option key={d.date} value={d.date}>{d.label} {d.display}</option>)}
          </select>

          <input
            type="time"
            className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            value={data.start_time}
            onChange={e => setData(d => ({ ...d, start_time: e.target.value }))}
          />
          <input
            type="time"
            className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            value={data.end_time}
            onChange={e => setData(d => ({ ...d, end_time: e.target.value }))}
          />
          <input
            type="number"
            className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="$/hr"
            value={data.hourly_rate}
            onChange={e => setData(d => ({ ...d, hourly_rate: e.target.value }))}
          />
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
          <Button size="sm" onClick={onSave} disabled={saving || !data.employee_name || !data.date} className="gap-1.5">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            Save
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header with Week Nav and KPIs */}
      <div className="bg-card border border-border rounded-xl p-4 mb-4">
        {/* Top Row: Week Navigation and Actions */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="rounded-xl h-8 w-8" onClick={() => setWeekStart(subWeeks(weekStart, 1))}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="font-semibold text-sm min-w-[200px] text-center">
              Week: {format(weekStart, "MMMM d")} - {format(weekEnd, "MMMM d, yyyy")}
            </span>
            <Button variant="outline" size="icon" className="rounded-xl h-8 w-8" onClick={() => setWeekStart(addWeeks(weekStart, 1))}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          {isManager && (
            <div className="flex gap-2">
              <Button 
                size="default"
                className="gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md"
                onClick={() => { setSelectedCell({ employee_name: "", date: "" }); setShiftDialogOpen(true); }}
              >
                <Plus className="w-4 h-4" /> Add Shift
              </Button>
              <Button
                size="default"
                className="gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold"
                disabled={notifying}
                onClick={async () => {
                  const draftShifts = allShifts.filter(s => s.status === "draft" && s.employee_name);
                  if (draftShifts.length === 0) { toast.info("No draft shifts to publish"); return; }
                  setNotifying(true);
                  try {
                    await Promise.all(draftShifts.map(s => base44.entities.ScheduleShift.update(s.id, { ...s, status: "published", published_at: new Date().toISOString() })));
                    qc.invalidateQueries({ queryKey: ["schedule-shifts"] });
                    toast.success(`Published ${draftShifts.length} shift${draftShifts.length > 1 ? "s" : ""} — employees will be notified`);
                  } catch {
                    toast.error("Failed to publish shifts");
                  }
                  setNotifying(false);
                }}
              >
                {notifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bell className="w-4 h-4" />}
                Publish & Notify
              </Button>
            </div>
          )}
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">Projected Sales</p>
            <div className="flex items-center gap-2">
              <input
                className="text-lg font-bold bg-transparent focus:outline-none w-full"
                placeholder="$0"
                value={projectedSales}
                onChange={e => setProjectedSales(e.target.value)}
                type="number"
              />
            </div>
          </div>
          
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">Target Labor</p>
            <p className="text-lg font-bold text-foreground">28%</p>
          </div>
          
          <div className={`rounded-lg p-3 ${laborPct && parseFloat(laborPct) > 28 ? "bg-red-500/10" : "bg-green-500/10"}`}>
            <p className="text-xs text-muted-foreground mb-1">Scheduled Labor</p>
            <p className={`text-lg font-bold ${laborPct && parseFloat(laborPct) > 28 ? "text-red-400" : "text-green-400"}`}>
              {laborPct ? `${laborPct}%` : "0%"}
            </p>
          </div>
          
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">Hours Scheduled</p>
            <p className="text-lg font-bold text-foreground">{totalHours.toFixed(0)}</p>
          </div>
          
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">Labor Cost</p>
            <p className="text-lg font-bold text-foreground">${totalLaborCost.toFixed(0)}</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">

      {/* Shift Creation Dialog */}
      {weekDays && (
        <ShiftCreationDialog
          open={shiftDialogOpen}
          onOpenChange={setShiftDialogOpen}
          employeeName={selectedCell.employee_name}
          date={selectedCell.date}
          onSave={handleSaveShift}
          saving={create.isPending}
          employees={employees}
          weekDays={weekDays}
        />
      )}

      {/* Edit Shift Form */}
      {editShift && isManager && (
        <InlineForm
          data={editShift}
          setData={setEditShift}
          onSave={saveEdit}
          onCancel={() => setEditShift(null)}
          saving={update.isPending}
          title="Edit Shift"
        />
      )}

      {/* Swap Requests Panel */}
      {showSwapPanel && (
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm">Shift Swap Requests</h3>
            <Button variant="ghost" size="sm" onClick={() => setShowSwapPanel(false)}><X className="w-4 h-4" /></Button>
          </div>
          <SwapRequestsPanel />
        </div>
      )}

          <DesktopCalendarGrid
            shifts={shifts}
            weekStart={weekStart}
            onDeleteShift={(id) => remove.mutate(id)}
            onSwapShift={(shift) => setSelectedShift(shift)}
            onCellClick={(empName, date) => openAddForm(empName, date)}
            onEditShift={openEditShift}
            onMoveShift={(shift, newEmpName, newDate) => {
              update.mutate({ id: shift.id, data: { ...shift, employee_name: newEmpName, date: newDate } });
              toast.success(`Moved shift to ${newEmpName} on ${newDate}`);
            }}
            isManager={isManager}
            employees={employees}
          />
        </div>

      {/* Mobile list view */}
      <div className="md:hidden space-y-3">
        {weekDays.map(day => {
          const dayShifts = shifts.filter(s => s.date === day.date);
          return (
            <div key={day.date} className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-muted/30 border-b border-border">
                <span className="font-semibold text-sm">{day.label} {day.display}</span>
                {isManager && (
                  <button
                    onClick={() => openAddForm(day.date)}
                    className="text-primary hover:text-primary/80 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </div>
              {dayShifts.length === 0 ? (
                <p className="text-xs text-muted-foreground italic px-4 py-3">No shifts</p>
              ) : (
                <div className="divide-y divide-border">
                  {dayShifts.map(shift => (
                    <div key={shift.id} className="flex items-center justify-between px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold">{shift.employee_name}</p>
                        <p className="text-xs text-muted-foreground">{shift.role} · {shift.start_time}–{shift.end_time}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {isManager && (
                          <button onClick={() => openEditShift(shift)} className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded border border-border">Edit</button>
                        )}
                        {!isManager && (
                          <button onClick={() => setSelectedShift(shift)} className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded border border-border">Swap</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Shift Swap Dialog */}
      {selectedShift && (
        <RequestShiftSwap
          shift={selectedShift}
          open={!!selectedShift}
          onOpenChange={(open) => { if (!open) setSelectedShift(null); }}
          allSchedules={allShifts}
        />
      )}
    </div>
  );
}