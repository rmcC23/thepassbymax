import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Users, Clock } from "lucide-react";

export default function WhosOnToday() {
  const todayStr = format(new Date(), "yyyy-MM-dd");

  const { data: schedules = [], isLoading } = useQuery({
    queryKey: ["schedules-today-whos-on"],
    queryFn: () => base44.entities.Schedule.filter({ date: todayStr }),
  });

  const active = schedules.filter(s => !s.is_archived);

  return (
    <div className="bg-card border border-border rounded-2xl p-5 h-full">
      <div className="flex items-center gap-2 mb-4">
        <Users className="w-4 h-4 text-primary" />
        <h2 className="font-heading font-semibold text-foreground">Who's On Today</h2>
        <span className="ml-auto text-xs text-muted-foreground">{format(new Date(), "EEEE, MMMM d")}</span>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map(i => (
            <div key={i} className="h-10 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : active.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No one scheduled for today.</p>
      ) : (
        <div className="space-y-2">
          {active.map((s, i) => (
            <div key={s.id || i} className="flex items-center justify-between bg-muted/40 rounded-xl px-4 py-2.5">
              <div>
                <p className="text-sm font-medium text-foreground">{s.employee_name}</p>
                {s.role && <p className="text-xs text-muted-foreground">{s.role}</p>}
              </div>
              {(s.start_time || s.end_time) && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  <span>{s.start_time || "?"} – {s.end_time || "?"}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}