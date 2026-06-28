import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format, startOfWeek, endOfWeek, subWeeks, parseISO } from "date-fns";
import {
  RefreshCw, AlertTriangle, CheckCircle2, Clock, Users,
  ChevronDown, ChevronUp, Send, Link2, Loader2
} from "lucide-react";

function parseTime(str) {
  if (!str) return null;
  const [h, m] = str.split(":").map(Number);
  return h * 60 + m;
}

function calcHours(clockIn, clockOut) {
  const s = parseTime(clockIn);
  const e = parseTime(clockOut);
  if (s == null || e == null) return 0;
  return Math.max(0, (e - s) / 60);
}

function scheduleHours(shift) {
  // shift.start_time / shift.end_time like "09:00"
  const s = parseTime(shift.start_time);
  const e = parseTime(shift.end_time);
  if (s == null || e == null) return 0;
  return Math.max(0, (e - s) / 60);
}

const DISCREPANCY_THRESHOLD = 0.5; // flag if actual vs scheduled differ by more than 30 mins

export default function ADPHoursSync({ compact = false }) {
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [expandedEmployee, setExpandedEmployee] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);

  const weekStart = format(startOfWeek(subWeeks(new Date(), selectedWeek), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(subWeeks(new Date(), selectedWeek), { weekStartsOn: 1 }), "yyyy-MM-dd");

  const { data: timeEntries = [], isLoading: loadingTime } = useQuery({
    queryKey: ["time-entries-adp-sync", weekStart, weekEnd],
    queryFn: () => base44.entities.TimeEntry.list(),
  });

  const { data: schedules = [], isLoading: loadingSchedule } = useQuery({
    queryKey: ["schedules-adp-sync", weekStart, weekEnd],
    queryFn: () => base44.entities.Schedule.list(),
  });

  const loading = loadingTime || loadingSchedule;

  // Filter to selected week
  const weekEntries = timeEntries.filter(e => e.date >= weekStart && e.date <= weekEnd);
  const weekSchedules = schedules.filter(s => s.date >= weekStart && s.date <= weekEnd);

  // Build per-employee per-day map
  const employeeData = useMemo(() => {
    const map = {};

    // Accumulate actual clock-in hours
    weekEntries.forEach(entry => {
      const name = entry.employee_name;
      if (!name) return;
      if (!map[name]) map[name] = { name, role: entry.role || "", actualHours: 0, scheduledHours: 0, days: {}, rate: entry.hourly_rate || 0 };
      const hrs = entry.hours_worked || calcHours(entry.clock_in, entry.clock_out);
      map[name].actualHours += hrs;
      if (!map[name].days[entry.date]) map[name].days[entry.date] = { actual: 0, scheduled: 0, clockIn: entry.clock_in, clockOut: entry.clock_out };
      map[name].days[entry.date].actual += hrs;
      map[name].days[entry.date].clockIn = entry.clock_in;
      map[name].days[entry.date].clockOut = entry.clock_out;
    });

    // Accumulate scheduled hours
    weekSchedules.forEach(shift => {
      const name = shift.employee_name;
      if (!name) return;
      if (!map[name]) map[name] = { name, role: shift.role || "", actualHours: 0, scheduledHours: 0, days: {}, rate: 0 };
      const hrs = scheduleHours(shift);
      map[name].scheduledHours += hrs;
      if (!map[name].days[shift.date]) map[name].days[shift.date] = { actual: 0, scheduled: 0, clockIn: null, clockOut: null };
      map[name].days[shift.date].scheduled += hrs;
    });

    return Object.values(map).sort((a, b) => a.name.localeCompare(b.name));
  }, [weekEntries, weekSchedules]);

  // Flag discrepancies
  const withFlags = employeeData.map(emp => {
    const diff = emp.actualHours - emp.scheduledHours;
    const absDiff = Math.abs(diff);
    const hasDiscrepancy = emp.scheduledHours > 0 && absDiff > DISCREPANCY_THRESHOLD;
    const missingClockIn = emp.scheduledHours > 0 && emp.actualHours === 0;

    // Day-level flags
    const dayFlags = Object.entries(emp.days)
      .map(([date, d]) => {
        const dayDiff = d.actual - d.scheduled;
        const flag = d.scheduled > 0 && Math.abs(dayDiff) > DISCREPANCY_THRESHOLD;
        return { date, ...d, diff: dayDiff, flagged: flag };
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    return { ...emp, diff, absDiff, hasDiscrepancy, missingClockIn, dayFlags };
  });

  const discrepancies = withFlags.filter(e => e.hasDiscrepancy || e.missingClockIn);
  const totalActual = withFlags.reduce((s, e) => s + e.actualHours, 0);
  const totalScheduled = withFlags.reduce((s, e) => s + e.scheduledHours, 0);

  const handlePushToADP = async () => {
    setSyncing(true);
    setSyncResult(null);
    const res = await base44.functions.invoke("syncADP", { type: "timesheets", weekStart, weekEnd });
    setSyncResult(res.data);
    setSyncing(false);
  };

  return (
    <div className="space-y-5">
      {/* Header + week selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <Link2 className="w-4 h-4 text-primary" /> ADP Hours Import & Discrepancy Check
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">Compares clock-in data against scheduled shifts and flags gaps</p>
        </div>
        <div className="flex gap-1 bg-muted rounded-xl p-1">
          {[1, 2, 3].map(w => {
            const ws = format(startOfWeek(subWeeks(new Date(), w), { weekStartsOn: 1 }), "MMM d");
            const we = format(endOfWeek(subWeeks(new Date(), w), { weekStartsOn: 1 }), "MMM d");
            return (
              <button key={w} onClick={() => { setSelectedWeek(w); setSyncResult(null); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${selectedWeek === w ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                {ws} – {we}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          {/* Summary stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Card>
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2 mb-1"><Users className="w-3.5 h-3.5 text-primary" /><span className="text-xs text-muted-foreground">Employees</span></div>
                <p className="text-xl font-bold text-foreground">{withFlags.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2 mb-1"><Clock className="w-3.5 h-3.5 text-blue-400" /><span className="text-xs text-muted-foreground">Actual Hours</span></div>
                <p className="text-xl font-bold text-foreground">{totalActual.toFixed(1)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2 mb-1"><Clock className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-xs text-muted-foreground">Scheduled Hours</span></div>
                <p className="text-xl font-bold text-foreground">{totalScheduled.toFixed(1)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2 mb-1"><AlertTriangle className="w-3.5 h-3.5 text-amber-400" /><span className="text-xs text-muted-foreground">Discrepancies</span></div>
                <p className={`text-xl font-bold ${discrepancies.length > 0 ? "text-amber-400" : "text-green-400"}`}>{discrepancies.length}</p>
              </CardContent>
            </Card>
          </div>

          {/* Discrepancy alert banner */}
          {discrepancies.length > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-amber-400">{discrepancies.length} employee{discrepancies.length !== 1 ? "s" : ""} with hour discrepancies</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Actual hours differ from scheduled by more than 30 minutes. Review before pushing to ADP.
                </p>
              </div>
            </div>
          )}

          {/* Employee rows */}
          <div className="space-y-2">
            {withFlags.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center">
                  <Clock className="w-8 h-8 mx-auto mb-2 text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">No clock-in or schedule data for this week.</p>
                </CardContent>
              </Card>
            ) : (
              withFlags.map(emp => {
                const isExpanded = expandedEmployee === emp.name;
                const flagColor = emp.missingClockIn
                  ? "text-red-400 border-red-500/30 bg-red-500/10"
                  : emp.hasDiscrepancy
                    ? "text-amber-400 border-amber-500/30 bg-amber-500/10"
                    : "text-green-400 border-green-500/30 bg-green-500/10";

                return (
                  <Card key={emp.name} className={emp.hasDiscrepancy || emp.missingClockIn ? "border-amber-500/20" : ""}>
                    <CardContent className="pt-4 pb-3">
                      <div
                        className="flex items-center justify-between cursor-pointer"
                        onClick={() => setExpandedEmployee(isExpanded ? null : emp.name)}
                      >
                        <div className="flex items-center gap-3">
                          <div>
                            <p className="text-sm font-semibold text-foreground">{emp.name}</p>
                            <p className="text-xs text-muted-foreground">{emp.role}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right hidden sm:block">
                            <p className="text-xs text-muted-foreground">Actual / Scheduled</p>
                            <p className="text-sm font-semibold text-foreground">
                              {emp.actualHours.toFixed(1)} / {emp.scheduledHours.toFixed(1)} hrs
                            </p>
                          </div>
                          <Badge variant="outline" className={`text-xs shrink-0 ${flagColor}`}>
                            {emp.missingClockIn
                              ? "No Clock-In"
                              : emp.hasDiscrepancy
                                ? `${emp.diff > 0 ? "+" : ""}${emp.diff.toFixed(1)}h`
                                : "✓ Match"}
                          </Badge>
                          {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t border-border overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="text-muted-foreground border-b border-border">
                                <th className="text-left py-1.5 pr-4">Date</th>
                                <th className="text-right py-1.5 pr-4">Clock In</th>
                                <th className="text-right py-1.5 pr-4">Clock Out</th>
                                <th className="text-right py-1.5 pr-4">Actual Hrs</th>
                                <th className="text-right py-1.5 pr-4">Scheduled Hrs</th>
                                <th className="text-right py-1.5">Diff</th>
                              </tr>
                            </thead>
                            <tbody>
                              {emp.dayFlags.map(d => (
                                <tr key={d.date} className={`border-b border-border/50 ${d.flagged ? "bg-amber-500/5" : ""}`}>
                                  <td className="py-1.5 pr-4 font-medium">{format(parseISO(d.date), "EEE, MMM d")}</td>
                                  <td className="text-right py-1.5 pr-4">{d.clockIn || "—"}</td>
                                  <td className="text-right py-1.5 pr-4">{d.clockOut || "—"}</td>
                                  <td className="text-right py-1.5 pr-4">{d.actual.toFixed(2)}</td>
                                  <td className="text-right py-1.5 pr-4">{d.scheduled.toFixed(2)}</td>
                                  <td className={`text-right py-1.5 font-semibold ${d.flagged ? "text-amber-400" : "text-muted-foreground"}`}>
                                    {d.diff > 0 ? "+" : ""}{d.diff.toFixed(2)}
                                    {d.flagged && " ⚠️"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>

          {/* Push to ADP */}
          <Card>
            <CardContent className="pt-5 pb-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">Push to ADP Payroll</p>
                  <p className="text-xs text-muted-foreground">
                    Send {withFlags.length} employee timesheets for {weekStart} – {weekEnd}
                    {discrepancies.length > 0 && (
                      <span className="text-amber-400 ml-1">({discrepancies.length} with discrepancies)</span>
                    )}
                  </p>
                </div>
                <Button
                  disabled={syncing || withFlags.length === 0}
                  onClick={handlePushToADP}
                  variant={discrepancies.length > 0 ? "outline" : "default"}
                  className="gap-2"
                >
                  {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {syncing ? "Sending..." : "Push to ADP"}
                </Button>
              </div>
              {syncResult && (
                <div className={`text-sm p-3 rounded-xl flex items-start gap-2 ${syncResult.success ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                  {syncResult.success
                    ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>{syncResult.message || syncResult.error}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}