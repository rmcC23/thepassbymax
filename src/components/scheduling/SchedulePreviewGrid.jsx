import { useMemo } from "react";
import { format, addDays } from "date-fns";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const COLORS = ["bg-blue-600", "bg-emerald-600", "bg-amber-600", "bg-rose-600", "bg-violet-600", "bg-cyan-600"];

export default function SchedulePreviewGrid({ shifts, weekStart }) {
  const weekDays = useMemo(() =>
    DAYS.map((d, i) => ({
      label: d,
      date: format(addDays(weekStart, i), "yyyy-MM-dd"),
      display: format(addDays(weekStart, i), "M/d"),
    })),
    [weekStart]
  );

  const employeeRows = useMemo(() => {
    const map = {};
    shifts.forEach(shift => {
      const key = shift.employee_name;
      if (!map[key]) map[key] = { name: key, shifts: [] };
      map[key].shifts.push(shift);
    });
    return Object.values(map);
  }, [shifts]);

  if (employeeRows.length === 0) return null;

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden text-xs">
      <div className="overflow-x-auto">
        <div className="grid" style={{ gridTemplateColumns: "120px repeat(7, minmax(80px, 1fr))" }}>
          {/* Header */}
          <div className="bg-muted/50 border-r border-b border-border p-2" />
          {weekDays.map(day => (
            <div key={day.date} className="bg-muted/50 border-r border-b border-border p-2 text-center">
              <p className="font-semibold text-muted-foreground">{day.label}</p>
              <p className="font-bold text-foreground">{day.display}</p>
            </div>
          ))}

          {/* Rows */}
          {employeeRows.map((emp, empIdx) => (
            <div key={emp.name} className="contents">
              <div className="bg-card border-r border-b border-border p-2 sticky left-0">
                <p className="font-semibold text-foreground truncate">{emp.name}</p>
              </div>
              {weekDays.map(day => {
                const cellShifts = emp.shifts.filter(s => s.date === day.date);
                return (
                  <div key={`${emp.name}-${day.date}`} className="border-r border-b border-border p-1 min-h-[56px] flex flex-col gap-1 bg-muted/10">
                    {cellShifts.map((shift, idx) => (
                      <div key={idx} className={`${COLORS[(empIdx + idx) % COLORS.length]} rounded px-1.5 py-1 text-white`}>
                        <p className="font-semibold truncate">{shift.start_time?.slice(0, 5)}–{shift.end_time?.slice(0, 5)}</p>
                        {shift.position_name && <p className="opacity-75 truncate">{shift.position_name}</p>}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}