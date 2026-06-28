import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, addDays } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { Link } from "react-router-dom";

export default function QuickScheduleWidget() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const dateStr = format(selectedDate, "yyyy-MM-dd");
  const isToday = dateStr === format(new Date(), "yyyy-MM-dd");

  const { data: schedules = [], isLoading } = useQuery({
    queryKey: ["widget-schedules", dateStr],
    queryFn: () => base44.entities.Schedule.filter({ date: dateStr }),
  });

  const sorted = [...schedules].sort((a, b) => (a.start_time || "").localeCompare(b.start_time || ""));

  return (
    <div className="bg-card border border-border rounded-2xl p-5 space-y-3 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-primary" />
          <span className="font-semibold text-sm text-foreground">
            {isToday ? "Today's Schedule" : format(selectedDate, "MMM d")}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setSelectedDate(d => addDays(d, -1))}
            className="w-7 h-7 rounded-lg hover:bg-muted flex items-center justify-center transition-colors">
            <ChevronLeft className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
          <button onClick={() => setSelectedDate(d => addDays(d, 1))}
            className="w-7 h-7 rounded-lg hover:bg-muted flex items-center justify-center transition-colors">
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Date label */}
      <p className="text-xs text-muted-foreground">{format(selectedDate, "EEEE, MMMM d")}</p>

      {/* Staff list */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map(i => <div key={i} className="h-8 bg-muted rounded-xl animate-pulse" />)}
        </div>
      ) : sorted.length === 0 ? (
        <div className="text-center py-4 text-muted-foreground">
          <p className="text-sm">No shifts scheduled</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-52 overflow-y-auto">
          {sorted.map(s => (
            <div key={s.id} className="flex items-center gap-3 py-1.5">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-300 to-amber-600 flex-shrink-0 flex items-center justify-center text-xs font-bold text-white">
                {s.employee_name?.charAt(0) || "?"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{s.employee_name}</p>
                <p className="text-xs text-muted-foreground">{s.role}</p>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                <Clock className="w-3 h-3" />
                {s.start_time} – {s.end_time}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-1 border-t border-border">
        <span className="text-xs text-muted-foreground">{schedules.length} staff</span>
        <Link to="/scheduling" className="text-xs text-primary hover:underline">Full schedule →</Link>
      </div>
    </div>
  );
}