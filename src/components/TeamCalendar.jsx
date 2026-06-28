import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, CalendarDays, Clock, Users } from "lucide-react";
import { format, startOfMonth, endOfMonth, startOfWeek, addDays, isSameMonth, isSameDay, isToday, parseISO } from "date-fns";

const ROLE_COLORS = [
  "bg-blue-100 text-blue-700",
  "bg-green-100 text-green-700",
  "bg-purple-100 text-purple-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-teal-100 text-teal-700",
];
const roleColorMap = {};
let colorIdx = 0;
function getRoleColor(role) {
  if (!role) return ROLE_COLORS[0];
  if (!roleColorMap[role]) roleColorMap[role] = ROLE_COLORS[colorIdx++ % ROLE_COLORS.length];
  return roleColorMap[role];
}

export default function TeamCalendar({ compact = false, onExpand }) {
  const [current, setCurrent] = useState(new Date());
  const [selected, setSelected] = useState(new Date());

  const { data: schedules = [] } = useQuery({
    queryKey: ["schedules-calendar"],
    queryFn: () => base44.entities.Schedule.list(),
  });

  const activeSchedules = schedules.filter(s => !s.is_archived);

  const monthStart = startOfMonth(current);
  const monthEnd = endOfMonth(current);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });

  const weeks = [];
  let day = calStart;
  while (day <= monthEnd || weeks.length < 6) {
    const week = [];
    for (let i = 0; i < 7; i++) {
      week.push(new Date(day));
      day = addDays(day, 1);
    }
    weeks.push(week);
    if (day > monthEnd && weeks.length >= 5) break;
  }

  function shiftsOnDay(date) {
    const dateStr = format(date, "yyyy-MM-dd");
    return activeSchedules.filter(s => s.date === dateStr);
  }

  const selectedShifts = shiftsOnDay(selected);

  if (compact) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <button
            onClick={onExpand}
            className="flex items-center gap-2 hover:text-primary transition-colors"
          >
            <CalendarDays className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-foreground hover:text-primary">Team Schedule</span>
          </button>
          <div className="flex items-center gap-1">
            <button onClick={() => setCurrent(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))} className="p-1 rounded hover:bg-muted">
              <ChevronLeft className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
            <span className="text-xs text-muted-foreground w-20 text-center">{format(current, "MMM yyyy")}</span>
            <button onClick={() => setCurrent(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))} className="p-1 rounded hover:bg-muted">
              <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 mb-0.5">
          {["M","T","W","T","F","S","S"].map((d, i) => (
            <div key={i} className="text-center text-[10px] font-medium text-muted-foreground py-0.5">{d}</div>
          ))}
        </div>
        {weeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7">
            {week.map((date, di) => {
              const shifts = shiftsOnDay(date);
              const inMonth = isSameMonth(date, current);
              const isSelected = isSameDay(date, selected);
              const today = isToday(date);
              return (
                <div key={di} onClick={() => setSelected(date)}
                  className={`relative flex flex-col items-center py-0.5 cursor-pointer rounded-lg transition-all ${
                    isSelected ? "bg-primary/10" : "hover:bg-muted/50"
                  } ${!inMonth ? "opacity-25" : ""}`}>
                  <span className={`text-[11px] w-5 h-5 flex items-center justify-center rounded-full font-medium ${
                    today ? "bg-primary text-primary-foreground" : "text-foreground"
                  }`}>{format(date, "d")}</span>
                  {shifts.length > 0 && (
                    <div className="flex gap-px mt-0.5 flex-wrap justify-center">
                      {shifts.slice(0, 3).map((_, i) => (
                        <div key={i} className="w-1 h-1 rounded-full bg-primary/60" />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}

        {selectedShifts.length > 0 && (
          <div className="mt-1 space-y-1.5 pt-2 border-t border-border">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">{format(selected, "EEE, MMM d")}</p>
            {selectedShifts.map((s, i) => (
              <div key={i} className={`text-[11px] px-2 py-1 rounded-lg font-medium flex items-center justify-between ${getRoleColor(s.role)}`}>
                <span>{s.employee_name}</span>
                {s.start_time && <span className="opacity-70">{s.start_time}</span>}
              </div>
            ))}
          </div>
        )}

        <Link to="/scheduling" className="block text-center text-[11px] text-primary font-medium hover:underline pt-1">View full schedule →</Link>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-primary" />
          <h2 className="font-heading font-semibold text-foreground">Team Schedule</h2>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setCurrent(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
            <ChevronLeft className="w-4 h-4 text-muted-foreground" />
          </button>
          <span className="text-sm font-medium text-foreground w-28 text-center">{format(current, "MMMM yyyy")}</span>
          <button onClick={() => setCurrent(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
          <Link to="/scheduling" className="ml-2 text-xs text-primary font-medium hover:underline">Manage →</Link>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row">
        {/* Calendar Grid */}
        <div className="flex-1 p-4">
          {/* Day headers */}
          <div className="grid grid-cols-7 mb-1">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => (
              <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>
            ))}
          </div>

          {/* Weeks */}
          {weeks.map((week, wi) => (
            <div key={wi} className="grid grid-cols-7">
              {week.map((date, di) => {
                const shifts = shiftsOnDay(date);
                const inMonth = isSameMonth(date, current);
                const isSelected = isSameDay(date, selected);
                const today = isToday(date);

                return (
                  <div
                    key={di}
                    onClick={() => setSelected(date)}
                    className={`min-h-[64px] p-1 border border-transparent cursor-pointer rounded-xl transition-all ${
                      isSelected ? "bg-primary/10 border-primary/30" : "hover:bg-muted/50"
                    } ${!inMonth ? "opacity-30" : ""}`}
                  >
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium mb-1 ${
                      today ? "bg-primary text-primary-foreground" : "text-foreground"
                    }`}>
                      {format(date, "d")}
                    </div>
                    <div className="space-y-0.5">
                      {shifts.slice(0, 2).map((s, i) => (
                        <div key={i} className={`text-[10px] px-1.5 py-0.5 rounded-md truncate font-medium ${getRoleColor(s.role)}`}>
                          {s.employee_name?.split(" ")[0]}
                        </div>
                      ))}
                      {shifts.length > 2 && (
                        <div className="text-[10px] text-muted-foreground px-1">+{shifts.length - 2} more</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Day Detail Panel */}
        <div className="lg:w-56 border-t lg:border-t-0 lg:border-l border-border p-4 space-y-3">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{format(selected, "EEEE")}</p>
            <p className="font-heading font-semibold text-foreground">{format(selected, "MMMM d, yyyy")}</p>
          </div>

          {selectedShifts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <Users className="w-6 h-6 text-muted-foreground/30 mb-2" />
              <p className="text-xs text-muted-foreground">No shifts scheduled</p>
            </div>
          ) : (
            <div className="space-y-2">
              {selectedShifts.map((s, i) => (
                <div key={i} className="bg-muted/50 rounded-xl p-3 space-y-1">
                  <p className="text-sm font-semibold text-foreground leading-tight">{s.employee_name}</p>
                  {s.role && <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${getRoleColor(s.role)}`}>{s.role}</span>}
                  {(s.start_time || s.end_time) && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground pt-1">
                      <Clock className="w-3 h-3" />
                      {s.start_time} – {s.end_time}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="pt-1 border-t border-border">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Users className="w-3.5 h-3.5" />
              <span>{selectedShifts.length} staff on this day</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}