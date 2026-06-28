/**
 * AvailabilityWarning
 * Shows a warning badge when an employee is scheduled on a day
 * they've marked as unavailable in EmployeeAvailability records.
 */
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { AlertTriangle } from "lucide-react";

const DAY_MAP = { 0: "sunday", 1: "monday", 2: "tuesday", 3: "wednesday", 4: "thursday", 5: "friday", 6: "saturday" };

export function useAvailabilityConflicts(shifts) {
  const { data: availabilities = [] } = useQuery({
    queryKey: ["employee-availability"],
    queryFn: () => base44.entities.EmployeeAvailability.list(),
    staleTime: 60000,
  });

  // Build a map: employeeId/name → set of unavailable day-of-week indices
  const unavailMap = {};
  availabilities.forEach(a => {
    const key = a.employee_id || a.employee_name;
    if (!key) return;
    if (!unavailMap[key]) unavailMap[key] = new Set();
    // EmployeeAvailability stores day_of_week as 0-6 and is_available boolean
    if (a.is_available === false) {
      unavailMap[key].add(parseInt(a.day_of_week));
    }
    // Also check time-off requests stored as date ranges
    if (a.unavailable_dates) {
      try {
        const dates = JSON.parse(a.unavailable_dates);
        dates.forEach(d => unavailMap[key].add(`date:${d}`));
      } catch {}
    }
  });

  // Return set of shift IDs that have an availability conflict
  const conflictShiftIds = new Set();
  shifts.forEach(shift => {
    const key = shift.employee_id || shift.employee_name;
    if (!key || !unavailMap[key]) return;
    const shiftDate = new Date(shift.date + "T12:00:00");
    const dow = shiftDate.getDay();
    if (unavailMap[key].has(dow)) conflictShiftIds.add(shift.id);
    if (unavailMap[key].has(`date:${shift.date}`)) conflictShiftIds.add(shift.id);
  });

  return conflictShiftIds;
}

export function AvailabilityBadge({ shiftId, conflictIds }) {
  if (!conflictIds.has(shiftId)) return null;
  return (
    <div
      className="flex items-center gap-0.5 px-1 py-0.5 rounded text-[9px] font-bold mt-0.5"
      style={{ background: "rgba(251,191,36,0.2)", color: "#FBBF24" }}
      title="Employee marked unavailable for this day"
    >
      <AlertTriangle className="w-2.5 h-2.5" />
      Unavailable
    </div>
  );
}