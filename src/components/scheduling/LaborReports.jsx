import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Download, Archive, FileText } from "lucide-react";
import { format, startOfWeek, endOfWeek, parseISO } from "date-fns";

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

export default function LaborReports() {
  const [reportStart, setReportStart] = useState(format(startOfWeek(new Date(), { weekStartsOn: 0 }), "yyyy-MM-dd"));
  const [reportEnd, setReportEnd] = useState(format(endOfWeek(new Date(), { weekStartsOn: 0 }), "yyyy-MM-dd"));
  const [showArchived, setShowArchived] = useState(false);

  const { data: timeEntries = [] } = useQuery({
    queryKey: ["time-entries-report"],
    queryFn: () => base44.entities.TimeEntry.list(),
  });

  const { data: schedules = [] } = useQuery({
    queryKey: ["schedules-report"],
    queryFn: () => base44.entities.Schedule.list(),
  });

  const filteredEntries = timeEntries.filter(e => e.date >= reportStart && e.date <= reportEnd);
  const archivedSchedules = schedules.filter(s => s.is_archived);
  const activeSchedules = schedules.filter(s => !s.is_archived);

  // Group by employee for report
  const employeeMap = {};
  filteredEntries.forEach(e => {
    if (!employeeMap[e.employee_name]) employeeMap[e.employee_name] = { hours: 0, cost: 0, entries: [] };
    const h = e.hours_worked || calcHours(e.clock_in, e.clock_out);
    employeeMap[e.employee_name].hours += h;
    employeeMap[e.employee_name].cost += h * (e.hourly_rate || 0);
    employeeMap[e.employee_name].entries.push(e);
  });

  const totalHours = Object.values(employeeMap).reduce((a, v) => a + v.hours, 0);
  const totalCost = Object.values(employeeMap).reduce((a, v) => a + v.cost, 0);

  const exportCSV = () => {
    const rows = [
      ["Employee", "Date", "Clock In", "Clock Out", "Hours", "Hourly Rate", "Cost", "Edited"],
      ...filteredEntries.map(e => [
        e.employee_name,
        e.date,
        e.clock_in || "",
        e.clock_out || "",
        (e.hours_worked || 0).toFixed(2),
        e.hourly_rate || 0,
        ((e.hours_worked || 0) * (e.hourly_rate || 0)).toFixed(2),
        e.is_edited ? "Yes" : "No"
      ])
    ];
    const csv = rows.map(r => r.map(v => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `labor-report-${reportStart}-to-${reportEnd}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportArchivedCSV = (weekStart) => {
    const weekShifts = archivedSchedules.filter(s => s.week_start === weekStart);
    const rows = [
      ["Employee", "Role", "Date", "Start", "End", "Hours", "Rate", "Cost"],
      ...weekShifts.map(s => {
        const h = shiftHours(s.start_time, s.end_time);
        return [s.employee_name, s.role || "", s.date, s.start_time || "", s.end_time || "", h.toFixed(2), s.hourly_rate || 0, (h * (s.hourly_rate || 0)).toFixed(2)];
      })
    ];
    const csv = rows.map(r => r.map(v => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `archived-schedule-${weekStart}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const archivedWeeks = [...new Set(archivedSchedules.map(s => s.week_start))].sort().reverse();

  return (
    <div className="space-y-6">
      {/* Labor Report */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heading font-semibold text-foreground flex items-center gap-2"><FileText className="w-4 h-4 text-primary" />Labor Report</h3>
          <Button size="sm" className="gap-1.5 rounded-xl" onClick={exportCSV} disabled={filteredEntries.length === 0}>
            <Download className="w-3.5 h-3.5" /> Export CSV
          </Button>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground font-medium">From</label>
            <input type="date" className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" value={reportStart} onChange={e => setReportStart(e.target.value)} />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground font-medium">To</label>
            <input type="date" className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" value={reportEnd} onChange={e => setReportEnd(e.target.value)} />
          </div>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div className="bg-muted/50 rounded-xl p-3">
            <p className="text-xs text-muted-foreground">Total Hours</p>
            <p className="text-xl font-bold">{totalHours.toFixed(2)}</p>
          </div>
          <div className="bg-muted/50 rounded-xl p-3">
            <p className="text-xs text-muted-foreground">Total Labor Cost</p>
            <p className="text-xl font-bold">${totalCost.toFixed(2)}</p>
          </div>
          <div className="bg-muted/50 rounded-xl p-3">
            <p className="text-xs text-muted-foreground">Employees</p>
            <p className="text-xl font-bold">{Object.keys(employeeMap).length}</p>
          </div>
        </div>

        {/* Per-Employee Breakdown */}
        {Object.keys(employeeMap).length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm min-w-[400px]">
              <thead className="bg-muted/50">
                <tr>
                  {["Employee", "Total Hours", "Total Cost"].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-semibold text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(employeeMap).map(([name, v]) => (
                  <tr key={name} className="border-t border-border hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium">{name}</td>
                    <td className="px-4 py-3">{v.hours.toFixed(2)}</td>
                    <td className="px-4 py-3">${v.cost.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-6">No time entries found for this date range.</p>
        )}
      </div>

      {/* Archived Schedules */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-semibold text-foreground flex items-center gap-2"><Archive className="w-4 h-4 text-primary" />Archived Schedules</h3>
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{archivedWeeks.length} weeks</span>
        </div>
        {archivedWeeks.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No archived schedules yet. Archive a week from the Schedule tab.</p>
        ) : (
          <div className="space-y-2">
            {archivedWeeks.map(week => {
              const weekShifts = archivedSchedules.filter(s => s.week_start === week);
              const totalLbr = weekShifts.reduce((a, s) => a + shiftHours(s.start_time, s.end_time) * (s.hourly_rate || 0), 0);
              return (
                <div key={week} className="flex items-center justify-between p-3 bg-muted/40 rounded-xl border border-border/50 gap-3 flex-wrap">
                  <div>
                    <p className="font-medium text-sm">Week of {format(parseISO(week), "MMM d, yyyy")}</p>
                    <p className="text-xs text-muted-foreground">{weekShifts.length} shifts &middot; ${totalLbr.toFixed(2)} labor cost</p>
                  </div>
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={() => exportArchivedCSV(week)}>
                    <Download className="w-3.5 h-3.5" /> Export
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}