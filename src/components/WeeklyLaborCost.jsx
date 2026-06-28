import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfWeek, endOfWeek } from "date-fns";
import { Users, Link as LinkIcon } from "lucide-react";
import { Link } from "react-router-dom";

function calcShiftHours(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
}

export default function WeeklyLaborCost() {
  const now = new Date();
  const weekStart = format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekLabel = `${format(startOfWeek(now, { weekStartsOn: 1 }), "MMM d")} – ${format(endOfWeek(now, { weekStartsOn: 1 }), "MMM d")}`;

  const { data: schedules = [], isLoading } = useQuery({
    queryKey: ["schedules-week", weekStart],
    queryFn: () => base44.entities.Schedule.list(),
  });

  const weekSchedules = schedules.filter(
    (s) => !s.is_archived && s.date >= weekStart && s.date <= weekEnd
  );

  const totalCost = weekSchedules.reduce((sum, s) => {
    return sum + calcShiftHours(s.start_time, s.end_time) * (s.hourly_rate || 0);
  }, 0);

  const totalHours = weekSchedules.reduce((sum, s) => {
    return sum + calcShiftHours(s.start_time, s.end_time);
  }, 0);

  const staffCount = new Set(weekSchedules.map((s) => s.employee_name)).size;

  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-primary" />
          <h2 className="font-heading font-semibold text-foreground">Labor — {weekLabel}</h2>
        </div>
        <Link to="/scheduling" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
          Schedule <LinkIcon className="w-3 h-3" />
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <div className="h-8 bg-muted rounded-xl animate-pulse w-1/2" />
          <div className="h-4 bg-muted rounded-xl animate-pulse w-1/3" />
        </div>
      ) : weekSchedules.length === 0 ? (
        <p className="text-sm text-muted-foreground">No shifts scheduled this week.</p>
      ) : (
        <div className="flex items-end gap-8">
          <div>
            <p className="text-3xl font-bold text-foreground">
              ${totalCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-sm text-muted-foreground mt-1">Projected labor cost</p>
          </div>
          <div className="flex gap-6 pb-1">
            <div>
              <p className="text-lg font-semibold text-foreground">{totalHours.toFixed(1)}h</p>
              <p className="text-xs text-muted-foreground">Total hours</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">{staffCount}</p>
              <p className="text-xs text-muted-foreground">Staff scheduled</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}