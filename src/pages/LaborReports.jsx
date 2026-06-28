import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search, Download, ChevronRight, X, FileText, Clock, Calendar,
  AlertTriangle, User, Plane, TrendingUp, Users, Shield, GitCompare,
  CheckSquare, DollarSign, BarChart2, ArrowLeft
} from "lucide-react";
import { format, parseISO, startOfWeek, endOfWeek, subDays, differenceInMinutes } from "date-fns";

// ── helpers ──────────────────────────────────────────────────────────────────
function calcHours(clockIn, clockOut) {
  if (!clockIn || !clockOut) return 0;
  const [ih, im] = clockIn.split(":").map(Number);
  const [oh, om] = clockOut.split(":").map(Number);
  return Math.max(0, (oh * 60 + om - (ih * 60 + im)) / 60);
}
function shiftHours(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
}
function fmtMoney(n) { return `$${(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; }
function fmtHrs(n) { return `${(n || 0).toFixed(2)}h`; }
function downloadCSV(rows, filename) {
  const csv = rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ── date range picker ─────────────────────────────────────────────────────────
function DateRange({ start, end, onStart, onEnd }) {
  const setPreset = (days) => {
    onEnd(format(new Date(), "yyyy-MM-dd"));
    onStart(format(subDays(new Date(), days - 1), "yyyy-MM-dd"));
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex gap-1 bg-muted rounded-lg p-0.5">
        {[7, 14, 30].map(d => (
          <button key={d} onClick={() => setPreset(d)}
            className="px-3 py-1 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-background transition-all">
            {d}d
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 text-sm">
        <label className="text-xs text-muted-foreground font-medium">From</label>
        <input type="date" value={start} onChange={e => onStart(e.target.value)}
          className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" />
      </div>
      <div className="flex items-center gap-2 text-sm">
        <label className="text-xs text-muted-foreground font-medium">To</label>
        <input type="date" value={end} onChange={e => onEnd(e.target.value)}
          className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" />
      </div>
    </div>
  );
}

// ── summary cards ─────────────────────────────────────────────────────────────
function SummaryCards({ cards }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {cards.map(({ label, value, sub, color }) => (
        <div key={label} className="bg-muted/40 rounded-xl p-3 border border-border/50">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className={`text-xl font-bold mt-0.5 ${color || "text-foreground"}`}>{value}</p>
          {sub && <p className="text-xs text-muted-foreground/70 mt-0.5">{sub}</p>}
        </div>
      ))}
    </div>
  );
}

// ── data table ────────────────────────────────────────────────────────────────
function DataTable({ headers, rows, emptyMsg = "No data for this period." }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground text-center py-8">{emptyMsg}</p>;
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr>{headers.map(h => <th key={h} className="text-left px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-border hover:bg-muted/30 transition-colors">
              {row.map((cell, j) => <td key={j} className="px-4 py-2.5 whitespace-nowrap">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// INDIVIDUAL REPORT COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

function ActualsReport({ timeEntries, schedules }) {
  const [start, setStart] = useState(format(subDays(new Date(), 13), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));
  const [roleFilter, setRoleFilter] = useState("All");

  const entries = timeEntries.filter(e => e.date >= start && e.date <= end);
  const scheds = schedules.filter(s => s.date >= start && s.date <= end && !s.is_archived);
  const roles = ["All", ...new Set([...entries.map(e => e.role), ...scheds.map(s => s.role)].filter(Boolean))];

  const filteredEntries = roleFilter === "All" ? entries : entries.filter(e => e.role === roleFilter);
  const filteredScheds = roleFilter === "All" ? scheds : scheds.filter(s => s.role === roleFilter);

  const actualHours = filteredEntries.reduce((a, e) => a + calcHours(e.clock_in, e.clock_out), 0);
  const actualCost = filteredEntries.reduce((a, e) => a + calcHours(e.clock_in, e.clock_out) * (e.hourly_rate || 0), 0);
  const scheduledHours = filteredScheds.reduce((a, s) => a + shiftHours(s.start_time, s.end_time), 0);
  const scheduledCost = filteredScheds.reduce((a, s) => a + shiftHours(s.start_time, s.end_time) * (s.hourly_rate || 0), 0);
  const projSales = filteredScheds.reduce((a, s) => a + (s.projected_sales || 0), 0);
  const laborPct = projSales > 0 ? (actualCost / projSales * 100).toFixed(1) + "%" : "N/A";

  const rows = filteredEntries.map(e => {
    const h = calcHours(e.clock_in, e.clock_out);
    return [e.employee_name, e.role || "—", e.date, e.clock_in || "—", e.clock_out || "—", fmtHrs(h), fmtMoney(h * (e.hourly_rate || 0))];
  });

  const exportData = () => downloadCSV([
    ["Employee", "Role", "Date", "Clock In", "Clock Out", "Hours", "Cost"], ...rows
  ], `actuals-${start}-${end}.csv`);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <DateRange start={start} end={end} onStart={setStart} onEnd={setEnd} />
        <div className="flex items-center gap-2">
          <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
            className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring">
            {roles.map(r => <option key={r}>{r}</option>)}
          </select>
          <Button size="sm" variant="outline" className="gap-1.5 rounded-xl" onClick={exportData}>
            <Download className="w-3.5 h-3.5" /> Export
          </Button>
        </div>
      </div>
      <SummaryCards cards={[
        { label: "Actual Hours", value: fmtHrs(actualHours) },
        { label: "Actual Labor Cost", value: fmtMoney(actualCost) },
        { label: "Scheduled Labor Cost", value: fmtMoney(scheduledCost) },
        { label: "Labor %", value: laborPct, color: parseFloat(laborPct) > 30 ? "text-red-400" : "text-green-400" },
      ]} />
      <DataTable headers={["Employee", "Role", "Date", "Clock In", "Clock Out", "Hours", "Cost"]} rows={rows} />
    </div>
  );
}

function WorkedHoursWagesReport({ timeEntries }) {
  const [start, setStart] = useState(format(subDays(new Date(), 13), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));

  const entries = timeEntries.filter(e => e.date >= start && e.date <= end);
  const empMap = {};
  entries.forEach(e => {
    if (!empMap[e.employee_name]) empMap[e.employee_name] = { role: e.role || "—", regularHours: 0, overtimeHours: 0, cost: 0 };
    const h = calcHours(e.clock_in, e.clock_out);
    empMap[e.employee_name].regularHours += h;
    empMap[e.employee_name].cost += h * (e.hourly_rate || 0);
  });

  const totalHours = Object.values(empMap).reduce((a, v) => a + v.regularHours, 0);
  const totalCost = Object.values(empMap).reduce((a, v) => a + v.cost, 0);

  const rows = Object.entries(empMap).map(([name, v]) => [
    name, v.role, fmtHrs(v.regularHours), fmtHrs(Math.max(0, v.regularHours - 40)),
    fmtMoney(v.cost)
  ]);

  const exportData = () => downloadCSV([
    ["Employee", "Role", "Regular Hours", "Overtime Hours", "Total Cost"], ...rows
  ], `worked-hours-wages-${start}-${end}.csv`);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <DateRange start={start} end={end} onStart={setStart} onEnd={setEnd} />
        <Button size="sm" variant="outline" className="gap-1.5 rounded-xl" onClick={exportData}>
          <Download className="w-3.5 h-3.5" /> Export
        </Button>
      </div>
      <SummaryCards cards={[
        { label: "Total Hours Worked", value: fmtHrs(totalHours) },
        { label: "Total Wages", value: fmtMoney(totalCost) },
        { label: "Employees", value: Object.keys(empMap).length },
        { label: "Avg Wage / Hour", value: totalHours > 0 ? fmtMoney(totalCost / totalHours) : "—" },
      ]} />
      <DataTable headers={["Employee", "Role", "Regular Hours", "Overtime Hours", "Total Wages"]} rows={rows} />
    </div>
  );
}

function ScheduledHoursWagesReport({ schedules }) {
  const [start, setStart] = useState(format(subDays(new Date(), 13), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));

  const scheds = schedules.filter(s => s.date >= start && s.date <= end && !s.is_archived);
  const empMap = {};
  scheds.forEach(s => {
    if (!empMap[s.employee_name]) empMap[s.employee_name] = { role: s.role || "—", hours: 0, cost: 0, shifts: 0 };
    const h = shiftHours(s.start_time, s.end_time);
    empMap[s.employee_name].hours += h;
    empMap[s.employee_name].cost += h * (s.hourly_rate || 0);
    empMap[s.employee_name].shifts += 1;
  });

  const totalHours = Object.values(empMap).reduce((a, v) => a + v.hours, 0);
  const totalCost = Object.values(empMap).reduce((a, v) => a + v.cost, 0);
  const rows = Object.entries(empMap).map(([name, v]) => [name, v.role, v.shifts, fmtHrs(v.hours), fmtMoney(v.cost)]);

  const exportData = () => downloadCSV([
    ["Employee", "Role", "Shifts", "Scheduled Hours", "Scheduled Wages"], ...rows
  ], `scheduled-hours-wages-${start}-${end}.csv`);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <DateRange start={start} end={end} onStart={setStart} onEnd={setEnd} />
        <Button size="sm" variant="outline" className="gap-1.5 rounded-xl" onClick={exportData}>
          <Download className="w-3.5 h-3.5" /> Export
        </Button>
      </div>
      <SummaryCards cards={[
        { label: "Total Scheduled Hours", value: fmtHrs(totalHours) },
        { label: "Total Scheduled Wages", value: fmtMoney(totalCost) },
        { label: "Total Shifts", value: scheds.length },
        { label: "Employees Scheduled", value: Object.keys(empMap).length },
      ]} />
      <DataTable headers={["Employee", "Role", "Shifts", "Scheduled Hours", "Scheduled Wages"]} rows={rows} />
    </div>
  );
}

function WeeklyOvertimeReport({ timeEntries }) {
  const [weekStart, setWeekStart] = useState(format(startOfWeek(new Date(), { weekStartsOn: 0 }), "yyyy-MM-dd"));
  const weekEnd = format(new Date(weekStart + "T00:00:00"), "yyyy-MM-dd");
  const wsDate = new Date(weekStart + "T00:00:00");
  const weDate = new Date(wsDate.getTime() + 6 * 86400000);
  const weEndStr = format(weDate, "yyyy-MM-dd");

  const entries = timeEntries.filter(e => e.date >= weekStart && e.date <= weEndStr);
  const empMap = {};
  entries.forEach(e => {
    if (!empMap[e.employee_name]) empMap[e.employee_name] = { role: e.role || "—", hours: 0, rate: e.hourly_rate || 0 };
    empMap[e.employee_name].hours += calcHours(e.clock_in, e.clock_out);
  });

  const rows = Object.entries(empMap).map(([name, v]) => {
    const ot = Math.max(0, v.hours - 40);
    const remaining = Math.max(0, 40 - v.hours);
    const risk = v.hours >= 35 ? "High" : v.hours >= 28 ? "Medium" : "Low";
    return [
      name, v.role, fmtHrs(v.hours),
      <span key="ot" className={ot > 0 ? "text-red-400 font-medium" : ""}>{fmtHrs(ot)}</span>,
      fmtHrs(remaining),
      <Badge key="risk" variant="outline" className={risk === "High" ? "border-red-500 text-red-400" : risk === "Medium" ? "border-amber-500 text-amber-400" : "border-green-500 text-green-400"}>{risk}</Badge>
    ];
  }).sort((a, b) => parseFloat(b[2]) - parseFloat(a[2]));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <label className="text-xs text-muted-foreground font-medium">Week Starting</label>
        <input type="date" value={weekStart} onChange={e => setWeekStart(e.target.value)}
          className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" />
      </div>
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-sm text-amber-400">
        ⚠️ Employees with <strong>35+ hours</strong> this week are at high risk of overtime. Review their remaining shifts.
      </div>
      <DataTable
        headers={["Employee", "Role", "Hours Worked", "Overtime Hours", "Hours Until OT", "Risk"]}
        rows={rows}
        emptyMsg="No time entries for this week."
      />
    </div>
  );
}

function EmployeeTimesheetReport({ timeEntries }) {
  const [start, setStart] = useState(format(subDays(new Date(), 13), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));
  const [selectedEmp, setSelectedEmp] = useState("All");

  const entries = timeEntries.filter(e => e.date >= start && e.date <= end);
  const employees = ["All", ...new Set(entries.map(e => e.employee_name))];
  const filtered = selectedEmp === "All" ? entries : entries.filter(e => e.employee_name === selectedEmp);

  const rows = filtered.sort((a, b) => a.date.localeCompare(b.date)).map(e => {
    const h = calcHours(e.clock_in, e.clock_out);
    return [
      e.employee_name, e.role || "—", e.date, e.clock_in || "—", e.clock_out || "—",
      fmtHrs(h), fmtMoney(h * (e.hourly_rate || 0)),
      e.is_edited ? <Badge key="ed" variant="outline" className="border-amber-500 text-amber-400 text-xs">Edited</Badge> : "—"
    ];
  });

  const totalH = filtered.reduce((a, e) => a + calcHours(e.clock_in, e.clock_out), 0);
  const totalC = filtered.reduce((a, e) => a + calcHours(e.clock_in, e.clock_out) * (e.hourly_rate || 0), 0);

  const exportData = () => downloadCSV([
    ["Employee", "Role", "Date", "Clock In", "Clock Out", "Hours", "Cost", "Edited"],
    ...filtered.sort((a, b) => a.date.localeCompare(b.date)).map(e => {
      const h = calcHours(e.clock_in, e.clock_out);
      return [e.employee_name, e.role || "", e.date, e.clock_in || "", e.clock_out || "", fmtHrs(h), fmtMoney(h * (e.hourly_rate || 0)), e.is_edited ? "Yes" : "No"];
    })
  ], `timesheet-${selectedEmp}-${start}-${end}.csv`);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <DateRange start={start} end={end} onStart={setStart} onEnd={setEnd} />
        <div className="flex items-center gap-2">
          <select value={selectedEmp} onChange={e => setSelectedEmp(e.target.value)}
            className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring">
            {employees.map(emp => <option key={emp}>{emp}</option>)}
          </select>
          <Button size="sm" variant="outline" className="gap-1.5 rounded-xl" onClick={exportData}>
            <Download className="w-3.5 h-3.5" /> Export
          </Button>
        </div>
      </div>
      <SummaryCards cards={[
        { label: "Total Hours", value: fmtHrs(totalH) },
        { label: "Total Wages", value: fmtMoney(totalC) },
        { label: "Shifts", value: filtered.length },
        { label: "Edited Entries", value: filtered.filter(e => e.is_edited).length, color: "text-amber-400" },
      ]} />
      <DataTable headers={["Employee", "Role", "Date", "Clock In", "Clock Out", "Hours", "Wages", "Flag"]} rows={rows} />
    </div>
  );
}

function TimeOffReportView({ timeOffRequests }) {
  const [start, setStart] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));
  const [statusFilter, setStatusFilter] = useState("All");

  const requests = (timeOffRequests || []).filter(r => {
    const inRange = (!r.start_date || r.start_date >= start) && (!r.start_date || r.start_date <= end);
    const statusMatch = statusFilter === "All" || r.status === statusFilter;
    return inRange && statusMatch;
  });

  const rows = requests.map(r => [
    r.employee_name || "—", r.request_type || "—", r.start_date || "—", r.end_date || "—",
    r.days_requested || "—",
    <Badge key={r.id} variant="outline" className={
      r.status === "Approved" ? "border-green-500 text-green-400" :
      r.status === "Denied" ? "border-red-500 text-red-400" : "border-amber-500 text-amber-400"
    }>{r.status || "Pending"}</Badge>,
    r.notes || "—"
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <DateRange start={start} end={end} onStart={setStart} onEnd={setEnd} />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring">
          {["All", "Pending", "Approved", "Denied"].map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <SummaryCards cards={[
        { label: "Total Requests", value: requests.length },
        { label: "Approved", value: requests.filter(r => r.status === "Approved").length, color: "text-green-400" },
        { label: "Pending", value: requests.filter(r => r.status === "Pending").length, color: "text-amber-400" },
        { label: "Denied", value: requests.filter(r => r.status === "Denied").length, color: "text-red-400" },
      ]} />
      <DataTable headers={["Employee", "Type", "Start Date", "End Date", "Days", "Status", "Notes"]} rows={rows} />
    </div>
  );
}

function VarianceReport({ timeEntries, schedules }) {
  const [start, setStart] = useState(format(subDays(new Date(), 13), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));

  const entries = timeEntries.filter(e => e.date >= start && e.date <= end);
  const scheds = schedules.filter(s => s.date >= start && s.date <= end && !s.is_archived);

  const empMap = {};
  scheds.forEach(s => {
    if (!empMap[s.employee_name]) empMap[s.employee_name] = { role: s.role || "—", scheduledH: 0, scheduledCost: 0, actualH: 0, actualCost: 0 };
    const h = shiftHours(s.start_time, s.end_time);
    empMap[s.employee_name].scheduledH += h;
    empMap[s.employee_name].scheduledCost += h * (s.hourly_rate || 0);
  });
  entries.forEach(e => {
    if (!empMap[e.employee_name]) empMap[e.employee_name] = { role: e.role || "—", scheduledH: 0, scheduledCost: 0, actualH: 0, actualCost: 0 };
    const h = calcHours(e.clock_in, e.clock_out);
    empMap[e.employee_name].actualH += h;
    empMap[e.employee_name].actualCost += h * (e.hourly_rate || 0);
  });

  const rows = Object.entries(empMap).map(([name, v]) => {
    const varH = v.actualH - v.scheduledH;
    const varC = v.actualCost - v.scheduledCost;
    return [
      name, v.role,
      fmtHrs(v.scheduledH), fmtHrs(v.actualH),
      <span key="vh" className={varH > 0 ? "text-red-400" : varH < 0 ? "text-green-400" : ""}>{varH > 0 ? "+" : ""}{fmtHrs(varH)}</span>,
      fmtMoney(v.scheduledCost), fmtMoney(v.actualCost),
      <span key="vc" className={varC > 0 ? "text-red-400" : varC < 0 ? "text-green-400" : ""}>{varC > 0 ? "+" : ""}{fmtMoney(varC)}</span>
    ];
  });

  const totalSchedH = Object.values(empMap).reduce((a, v) => a + v.scheduledH, 0);
  const totalActualH = Object.values(empMap).reduce((a, v) => a + v.actualH, 0);
  const totalSchedC = Object.values(empMap).reduce((a, v) => a + v.scheduledCost, 0);
  const totalActualC = Object.values(empMap).reduce((a, v) => a + v.actualCost, 0);

  return (
    <div className="space-y-4">
      <DateRange start={start} end={end} onStart={setStart} onEnd={setEnd} />
      <SummaryCards cards={[
        { label: "Scheduled Hours", value: fmtHrs(totalSchedH) },
        { label: "Actual Hours", value: fmtHrs(totalActualH) },
        { label: "Hour Variance", value: `${totalActualH - totalSchedH > 0 ? "+" : ""}${fmtHrs(totalActualH - totalSchedH)}`, color: totalActualH > totalSchedH ? "text-red-400" : "text-green-400" },
        { label: "Cost Variance", value: `${totalActualC - totalSchedC > 0 ? "+" : ""}${fmtMoney(totalActualC - totalSchedC)}`, color: totalActualC > totalSchedC ? "text-red-400" : "text-green-400" },
      ]} />
      <DataTable headers={["Employee", "Role", "Sched Hrs", "Actual Hrs", "Hr Variance", "Sched Cost", "Actual Cost", "Cost Variance"]} rows={rows} />
    </div>
  );
}

function AttendanceReport({ timeEntries, schedules }) {
  const [start, setStart] = useState(format(subDays(new Date(), 13), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));

  const scheds = schedules.filter(s => s.date >= start && s.date <= end && !s.is_archived);
  const entries = timeEntries.filter(e => e.date >= start && e.date <= end);

  const rows = scheds.map(s => {
    const actual = entries.find(e => e.employee_name === s.employee_name && e.date === s.date);
    const status = actual ? (actual.clock_in > s.start_time ? "Late" : "On Time") : "No Show";
    return [
      s.employee_name, s.role || "—", s.date, s.start_time || "—",
      actual?.clock_in || "—", actual?.clock_out || "—",
      <Badge key={`${s.id}-st`} variant="outline" className={
        status === "On Time" ? "border-green-500 text-green-400" :
        status === "Late" ? "border-amber-500 text-amber-400" : "border-red-500 text-red-400"
      }>{status}</Badge>
    ];
  });

  const onTime = rows.filter((_, i) => scheds[i] && entries.find(e => e.employee_name === scheds[i].employee_name && e.date === scheds[i].date)).length;
  const noShows = scheds.filter(s => !entries.find(e => e.employee_name === s.employee_name && e.date === s.date)).length;

  return (
    <div className="space-y-4">
      <DateRange start={start} end={end} onStart={setStart} onEnd={setEnd} />
      <SummaryCards cards={[
        { label: "Total Shifts", value: scheds.length },
        { label: "Clocked In", value: onTime, color: "text-green-400" },
        { label: "No Shows", value: noShows, color: "text-red-400" },
        { label: "Attendance Rate", value: scheds.length > 0 ? `${((onTime / scheds.length) * 100).toFixed(1)}%` : "—" },
      ]} />
      <DataTable headers={["Employee", "Role", "Date", "Scheduled Start", "Actual Clock In", "Clock Out", "Status"]} rows={rows} />
    </div>
  );
}

function ShiftFeedbackReport({ shiftReports }) {
  const [start, setStart] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));

  const reports = (shiftReports || []).filter(r => r.date >= start && r.date <= end);
  const rows = reports.map(r => [
    r.employee_name, r.date,
    r.overall_rating ? "⭐".repeat(r.overall_rating) : "—",
    r.what_went_well || "—", r.challenges || "—",
    r.staffing_adequate || "—",
    r.would_flag_manager ? <Badge key={r.id} variant="outline" className="border-red-500 text-red-400">Flagged</Badge> : "—"
  ]);

  const avgRating = reports.filter(r => r.overall_rating).reduce((a, r) => a + r.overall_rating, 0) / (reports.filter(r => r.overall_rating).length || 1);

  return (
    <div className="space-y-4">
      <DateRange start={start} end={end} onStart={setStart} onEnd={setEnd} />
      <SummaryCards cards={[
        { label: "Total Reports", value: reports.length },
        { label: "Avg Rating", value: `${avgRating.toFixed(1)} / 5` },
        { label: "Flagged Shifts", value: reports.filter(r => r.would_flag_manager).length, color: "text-red-400" },
        { label: "Understaffed Reports", value: reports.filter(r => r.staffing_adequate === "Understaffed").length, color: "text-amber-400" },
      ]} />
      <DataTable headers={["Employee", "Date", "Rating", "What Went Well", "Challenges", "Staffing", "Flag"]} rows={rows} />
    </div>
  );
}

function ShiftSwapReport({ shiftSwaps }) {
  const [start, setStart] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));

  const swaps = (shiftSwaps || []).filter(s => !s.created_date || s.created_date?.substring(0, 10) >= start);
  const rows = swaps.map(s => [
    s.requester_name || "—", s.target_name || "—", s.shift_date || "—",
    s.original_shift || "—", s.requested_shift || "—",
    <Badge key={s.id} variant="outline" className={
      s.status === "Approved" ? "border-green-500 text-green-400" :
      s.status === "Denied" ? "border-red-500 text-red-400" : "border-amber-500 text-amber-400"
    }>{s.status || "Pending"}</Badge>
  ]);

  return (
    <div className="space-y-4">
      <DateRange start={start} end={end} onStart={setStart} onEnd={setEnd} />
      <SummaryCards cards={[
        { label: "Total Swap Requests", value: swaps.length },
        { label: "Approved", value: swaps.filter(s => s.status === "Approved").length, color: "text-green-400" },
        { label: "Pending", value: swaps.filter(s => s.status === "Pending").length, color: "text-amber-400" },
        { label: "Denied", value: swaps.filter(s => s.status === "Denied").length, color: "text-red-400" },
      ]} />
      <DataTable headers={["Requester", "Coverage By", "Shift Date", "Original Shift", "Requested Shift", "Status"]} rows={rows} />
    </div>
  );
}

function TipPoolingReport({ tipPools }) {
  const [start, setStart] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));

  const pools = (tipPools || []).filter(t => t.date >= start && t.date <= end);
  const rows = pools.flatMap(p =>
    (p.distributions || []).map(d => [
      p.date, d.employee_name || "—", d.role || "—",
      fmtHrs(d.hours_worked || 0),
      fmtMoney(d.tip_amount || 0), fmtMoney(p.total_tips || 0)
    ])
  );

  const totalTips = pools.reduce((a, p) => a + (p.total_tips || 0), 0);

  return (
    <div className="space-y-4">
      <DateRange start={start} end={end} onStart={setStart} onEnd={setEnd} />
      <SummaryCards cards={[
        { label: "Tip Pool Sessions", value: pools.length },
        { label: "Total Tips Pooled", value: fmtMoney(totalTips) },
        { label: "Avg Pool Size", value: pools.length > 0 ? fmtMoney(totalTips / pools.length) : "—" },
        { label: "Distributions", value: rows.length },
      ]} />
      <DataTable headers={["Date", "Employee", "Role", "Hours Worked", "Tip Amount", "Pool Total"]} rows={rows} />
    </div>
  );
}

function LaborExceptionsReport({ timeEntries, schedules }) {
  const [start, setStart] = useState(format(subDays(new Date(), 13), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));

  const entries = timeEntries.filter(e => e.date >= start && e.date <= end);
  const scheds = schedules.filter(s => s.date >= start && s.date <= end && !s.is_archived);

  const exceptions = [];
  entries.forEach(e => {
    const h = calcHours(e.clock_in, e.clock_out);
    if (h > 10) exceptions.push({ employee: e.employee_name, date: e.date, type: "Long Shift", detail: `${fmtHrs(h)} worked (>10h)`, severity: "High" });
    if (e.is_edited) exceptions.push({ employee: e.employee_name, date: e.date, type: "Edited Punch", detail: "Time entry was manually edited", severity: "Medium" });
  });

  const empWeeklyHours = {};
  entries.forEach(e => {
    if (!empWeeklyHours[e.employee_name]) empWeeklyHours[e.employee_name] = 0;
    empWeeklyHours[e.employee_name] += calcHours(e.clock_in, e.clock_out);
  });
  Object.entries(empWeeklyHours).forEach(([name, h]) => {
    if (h > 40) exceptions.push({ employee: name, date: "Period Total", type: "Overtime", detail: `${fmtHrs(h)} total (>${fmtHrs(40)} threshold)`, severity: "High" });
  });

  const rows = exceptions.map(ex => [
    ex.employee, ex.date, ex.type, ex.detail,
    <Badge key={`${ex.employee}-${ex.type}`} variant="outline" className={
      ex.severity === "High" ? "border-red-500 text-red-400" : "border-amber-500 text-amber-400"
    }>{ex.severity}</Badge>
  ]);

  return (
    <div className="space-y-4">
      <DateRange start={start} end={end} onStart={setStart} onEnd={setEnd} />
      <SummaryCards cards={[
        { label: "Total Exceptions", value: exceptions.length, color: exceptions.length > 0 ? "text-amber-400" : "text-green-400" },
        { label: "High Severity", value: exceptions.filter(e => e.severity === "High").length, color: "text-red-400" },
        { label: "Edited Punches", value: exceptions.filter(e => e.type === "Edited Punch").length, color: "text-amber-400" },
        { label: "OT Incidents", value: exceptions.filter(e => e.type === "Overtime").length, color: "text-red-400" },
      ]} />
      <DataTable headers={["Employee", "Date", "Exception Type", "Detail", "Severity"]} rows={rows} emptyMsg="No exceptions found for this period. 🎉" />
    </div>
  );
}

function PunchAuditReport({ timeEntries }) {
  const [start, setStart] = useState(format(subDays(new Date(), 13), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));

  const entries = timeEntries.filter(e => e.date >= start && e.date <= end);
  const edited = entries.filter(e => e.is_edited);

  const rows = entries.sort((a, b) => b.date.localeCompare(a.date)).map(e => [
    e.employee_name, e.date, e.clock_in || "—", e.clock_out || "—",
    e.clock_in_ip || "—", e.clock_out_ip || "—",
    e.is_edited
      ? <Badge key={e.id} variant="outline" className="border-amber-500 text-amber-400">Edited</Badge>
      : <Badge key={e.id} variant="outline" className="border-green-500 text-green-400">Original</Badge>,
    e.notes || "—"
  ]);

  return (
    <div className="space-y-4">
      <DateRange start={start} end={end} onStart={setStart} onEnd={setEnd} />
      <SummaryCards cards={[
        { label: "Total Punches", value: entries.length },
        { label: "Original", value: entries.length - edited.length, color: "text-green-400" },
        { label: "Edited", value: edited.length, color: edited.length > 0 ? "text-amber-400" : "text-green-400" },
        { label: "Edit Rate", value: entries.length > 0 ? `${((edited.length / entries.length) * 100).toFixed(1)}%` : "—" },
      ]} />
      <DataTable headers={["Employee", "Date", "Clock In", "Clock Out", "Clock In IP", "Clock Out IP", "Status", "Notes"]} rows={rows} />
    </div>
  );
}

function EmployeeExportReport({ employees }) {
  const [statusFilter, setStatusFilter] = useState("All");
  const filtered = (employees || []).filter(e => statusFilter === "All" || e.status === statusFilter);

  const rows = filtered.map(e => [
    e.full_name, e.role || "—", e.department || "—", e.employment_type || "—",
    e.status || "—", e.start_date || "—", e.phone || "—", e.email || "—",
    fmtMoney(e.hourly_rate || 0)
  ]);

  const exportData = () => downloadCSV([
    ["Name", "Role", "Department", "Type", "Status", "Start Date", "Phone", "Email", "Hourly Rate"],
    ...filtered.map(e => [e.full_name, e.role || "", e.department || "", e.employment_type || "", e.status || "", e.start_date || "", e.phone || "", e.email || "", e.hourly_rate || 0])
  ], "employee-export.csv");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring">
          {["All", "Active", "Onboarding", "On Leave", "Terminated"].map(s => <option key={s}>{s}</option>)}
        </select>
        <Button size="sm" variant="outline" className="gap-1.5 rounded-xl" onClick={exportData}>
          <Download className="w-3.5 h-3.5" /> Export CSV
        </Button>
      </div>
      <SummaryCards cards={[
        { label: "Total Employees", value: filtered.length },
        { label: "Active", value: filtered.filter(e => e.status === "Active").length, color: "text-green-400" },
        { label: "On Leave", value: filtered.filter(e => e.status === "On Leave").length, color: "text-amber-400" },
        { label: "Terminated", value: filtered.filter(e => e.status === "Terminated").length, color: "text-red-400" },
      ]} />
      <DataTable headers={["Name", "Role", "Dept", "Type", "Status", "Start Date", "Phone", "Email", "Rate"]} rows={rows} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// REPORT DEFINITIONS
// ═══════════════════════════════════════════════════════════════════════════════

const REPORTS = [
  { id: "actuals", icon: BarChart2, label: "Actuals", color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20", desc: "Projected sales vs actual labor cost with custom filtering." },
  { id: "worked-hours", icon: Clock, label: "Worked Hours & Wages", color: "text-green-400", bg: "bg-green-500/10 border-green-500/20", desc: "Summary of all worked hours and wages recorded from time entries." },
  { id: "scheduled-hours", icon: Calendar, label: "Scheduled Hours & Wages", color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/20", desc: "Summary of all scheduled hours and wages for any date range." },
  { id: "weekly-overtime", icon: AlertTriangle, label: "Weekly Overtime", color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20", desc: "See who's at risk of going into overtime by comparing worked vs remaining scheduled hours." },
  { id: "timesheet", icon: FileText, label: "Employee Timesheet", color: "text-cyan-400", bg: "bg-cyan-500/10 border-cyan-500/20", desc: "All hours worked over any time period for payroll, record-keeping, and tax purposes." },
  { id: "time-off", icon: Plane, label: "Time Off", color: "text-rose-400", bg: "bg-rose-500/10 border-rose-500/20", desc: "Breakdown of approved and pending time off for your employees." },
  { id: "variance", icon: GitCompare, label: "Variance", color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20", desc: "Difference between scheduled hours/wages and actual worked hours/wages." },
  { id: "attendance", icon: CheckSquare, label: "Attendance", color: "text-teal-400", bg: "bg-teal-500/10 border-teal-500/20", desc: "Monitor active employee attendance including no-shows and late arrivals." },
  { id: "shift-feedback", icon: TrendingUp, label: "Shift Feedback", color: "text-indigo-400", bg: "bg-indigo-500/10 border-indigo-500/20", desc: "Filter and review shift feedback replies for easy tracking and searching." },
  { id: "shift-pool", icon: Users, label: "Shift Pool / Swaps", color: "text-pink-400", bg: "bg-pink-500/10 border-pink-500/20", desc: "Track how often employees are offering up, picking up, and trading shifts." },
  { id: "tip-pooling", icon: DollarSign, label: "Tip Pooling", color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/20", desc: "Breakdown of tip pool inputs and outputs by employee." },
  { id: "labor-exceptions", icon: Shield, label: "Labor Exceptions", color: "text-red-400", bg: "bg-red-500/10 border-red-500/20", desc: "Monitor compliance with labor laws — long shifts, edited punches, overtime alerts." },
  { id: "punch-audit", icon: Search, label: "Punch Audit", color: "text-slate-400", bg: "bg-slate-500/10 border-slate-500/20", desc: "View history of all modifications made to employee time punches." },
  { id: "employee-export", icon: User, label: "Employee Export", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", desc: "Comprehensive report containing full profile data for all current and former employees." },
];

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════════════════════════════
export default function LaborReports() {
  const [search, setSearch] = useState("");
  const [activeReport, setActiveReport] = useState(null);

  const { data: timeEntries = [] } = useQuery({ queryKey: ["time-entries-all"], queryFn: () => base44.entities.TimeEntry.list() });
  const { data: schedules = [] } = useQuery({ queryKey: ["schedules-all"], queryFn: () => base44.entities.Schedule.list() });
  const { data: shiftReports = [] } = useQuery({ queryKey: ["shift-reports-all"], queryFn: () => base44.entities.ShiftReport.list() });
  const { data: shiftSwaps = [] } = useQuery({ queryKey: ["shift-swaps-all"], queryFn: () => base44.entities.ShiftSwapRequest.list() });
  const { data: tipPools = [] } = useQuery({ queryKey: ["tip-pools-all"], queryFn: () => base44.entities.TipPool.list() });
  const { data: timeOffRequests = [] } = useQuery({ queryKey: ["time-off-all"], queryFn: () => base44.entities.TimeOffRequest.list() });
  const { data: employees = [] } = useQuery({ queryKey: ["employees-all"], queryFn: () => base44.entities.Employee.list() });

  const filtered = REPORTS.filter(r =>
    r.label.toLowerCase().includes(search.toLowerCase()) ||
    r.desc.toLowerCase().includes(search.toLowerCase())
  );

  const renderReport = () => {
    const p = { timeEntries, schedules, shiftReports, shiftSwaps, tipPools, timeOffRequests, employees };
    switch (activeReport) {
      case "actuals": return <ActualsReport {...p} />;
      case "worked-hours": return <WorkedHoursWagesReport {...p} />;
      case "scheduled-hours": return <ScheduledHoursWagesReport {...p} />;
      case "weekly-overtime": return <WeeklyOvertimeReport {...p} />;
      case "timesheet": return <EmployeeTimesheetReport {...p} />;
      case "time-off": return <TimeOffReportView {...p} />;
      case "variance": return <VarianceReport {...p} />;
      case "attendance": return <AttendanceReport {...p} />;
      case "shift-feedback": return <ShiftFeedbackReport {...p} />;
      case "shift-pool": return <ShiftSwapReport {...p} />;
      case "tip-pooling": return <TipPoolingReport {...p} />;
      case "labor-exceptions": return <LaborExceptionsReport {...p} />;
      case "punch-audit": return <PunchAuditReport {...p} />;
      case "employee-export": return <EmployeeExportReport {...p} />;
      default: return null;
    }
  };

  const activeReportDef = REPORTS.find(r => r.id === activeReport);

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">Labor Reports</h1>
        <p className="text-muted-foreground mt-1">Run, filter, and export detailed labor reports for your team.</p>
      </div>

      {/* Active Report View */}
      {activeReport ? (
        <div className="space-y-4">
          <button onClick={() => setActiveReport(null)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to All Reports
          </button>
          <div className={`rounded-2xl border p-5 space-y-4 ${activeReportDef?.bg}`}>
            <div className="flex items-start gap-3">
              {activeReportDef && <activeReportDef.icon className={`w-5 h-5 mt-0.5 ${activeReportDef.color}`} />}
              <div>
                <h2 className="font-heading font-bold text-lg text-foreground">{activeReportDef?.label}</h2>
                <p className="text-sm text-muted-foreground">{activeReportDef?.desc}</p>
              </div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-5">
            {renderReport()}
          </div>
        </div>
      ) : (
        <>
          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search for a report..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 rounded-xl"
            />
            {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-4 h-4 text-muted-foreground" /></button>}
          </div>

          {/* Report List */}
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-3">All Reports ({filtered.length})</p>
            <div className="bg-card border border-border rounded-2xl divide-y divide-border overflow-hidden">
              {filtered.map(report => (
                <button
                  key={report.id}
                  onClick={() => setActiveReport(report.id)}
                  className="w-full flex items-center gap-4 px-6 py-4 hover:bg-muted/40 transition-colors text-left group"
                >
                  <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${report.bg}`}>
                    <report.icon className={`w-4 h-4 ${report.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-foreground">{report.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{report.desc}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
                </button>
              ))}
              {filtered.length === 0 && (
                <div className="px-6 py-10 text-center text-muted-foreground text-sm">No reports match "{search}"</div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}