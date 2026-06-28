import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { format, startOfWeek, endOfWeek } from "date-fns";

export default function OvertimeTracker() {
  const weekStart = format(startOfWeek(new Date()), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(new Date()), "yyyy-MM-dd");

  const { data: schedules = [] } = useQuery({
    queryKey: ["schedules-week-ot", weekStart],
    queryFn: () => base44.entities.Schedule.list(),
  });

  const { data: timeEntries = [] } = useQuery({
    queryKey: ["time-entries-week-ot", weekStart],
    queryFn: () => base44.entities.TimeEntry.list(),
  });

  // Group by employee and sum hours this week
  const weekEntries = timeEntries.filter(e => e.date >= weekStart && e.date <= weekEnd);
  const weekSchedules = schedules.filter(s => s.date >= weekStart && s.date <= weekEnd && !s.is_archived);

  const employeeHours = {};
  for (const s of weekSchedules) {
    const name = s.employee_name;
    if (!employeeHours[name]) employeeHours[name] = { name, scheduled: 0, actual: 0 };
    employeeHours[name].scheduled += s.hours || 0;
  }
  for (const e of weekEntries) {
    const name = e.employee_name;
    if (!employeeHours[name]) employeeHours[name] = { name, scheduled: 0, actual: 0 };
    employeeHours[name].actual += e.hours_worked || 0;
  }

  const employees = Object.values(employeeHours).sort((a, b) => b.scheduled - a.scheduled);
  const atRisk = employees.filter(e => e.scheduled >= 36); // within 4 hrs of OT
  const overOT = employees.filter(e => e.actual > 40);

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-heading flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" />
          Overtime Tracker — Week of {format(new Date(weekStart), "MMM d")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {overOT.length > 0 && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-3 mb-4">
            <div className="flex items-center gap-2 text-destructive text-sm font-semibold mb-1">
              <AlertTriangle className="w-4 h-4" /> {overOT.length} employee{overOT.length > 1 ? "s" : ""} over 40 hrs
            </div>
            <div className="flex flex-wrap gap-2">
              {overOT.map(e => (
                <Badge key={e.name} className="bg-destructive/20 text-destructive">
                  {e.name} — {e.actual.toFixed(1)} hrs
                </Badge>
              ))}
            </div>
          </div>
        )}

        {atRisk.length > 0 && overOT.length === 0 && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 mb-4">
            <div className="flex items-center gap-2 text-amber-400 text-sm font-semibold">
              <AlertTriangle className="w-4 h-4" /> {atRisk.length} employee{atRisk.length > 1 ? "s" : ""} approaching overtime (36+ hrs scheduled)
            </div>
          </div>
        )}

        <div className="space-y-2">
          {employees.slice(0, 10).map(e => {
            const hours = Math.max(e.scheduled, e.actual);
            const pct = Math.min((hours / 40) * 100, 100);
            const isOver = e.actual > 40;
            const isWarn = e.scheduled >= 36 && !isOver;
            return (
              <div key={e.name}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-foreground font-medium">{e.name}</span>
                  <span className={isOver ? "text-destructive font-bold" : isWarn ? "text-amber-400 font-medium" : "text-muted-foreground"}>
                    {hours.toFixed(1)} / 40 hrs
                    {isOver && " ⚠️ OT"}
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${isOver ? "bg-destructive" : isWarn ? "bg-amber-400" : "bg-primary"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
          {employees.length === 0 && (
            <div className="flex items-center gap-2 text-muted-foreground text-sm py-2">
              <CheckCircle2 className="w-4 h-4 text-green-400" /> No scheduled shifts this week yet.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}