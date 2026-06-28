import { useMemo } from "react";
import { Trash2, Plus, Users, Sun, Cloud, CloudRain, Pencil, GripVertical, AlertTriangle } from "lucide-react";
import { format, addDays } from "date-fns";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { useAvailabilityConflicts, AvailabilityBadge } from "./AvailabilityWarning";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SHIFT_CARD_BG = "bg-[#8bc34a]";
const SHIFT_CARD_HOVER = "hover:bg-[#7cb342]";

export default function DesktopCalendarGrid({ shifts, weekStart, onDeleteShift, onSwapShift, onCellClick, onEditShift, onMoveShift, isManager, employees = [] }) {
  const availabilityConflicts = useAvailabilityConflicts(shifts);

  const weekDays = useMemo(() =>
    DAYS.map((d, i) => ({
      label: d,
      date: format(addDays(weekStart, i), "yyyy-MM-dd"),
      display: format(addDays(weekStart, i), "MMM d"),
    })),
    [weekStart]
  );

  const employeeRows = useMemo(() => {
    const map = {};
    employees.forEach(emp => {
      const name = emp.display_name || `${emp.first_name} ${emp.last_name}`;
      map[name] = { name, role: emp.position_ids?.[0] || "", shifts: [], avatar: emp.avatar_url, totalHours: 0 };
    });
    shifts.forEach(shift => {
      const key = shift.employee_name;
      if (!map[key]) map[key] = { name: key, role: shift.role || "", shifts: [], avatar: null, totalHours: 0 };
      map[key].shifts.push(shift);
    });
    Object.values(map).forEach(emp => {
      emp.totalHours = emp.shifts.reduce((acc, s) => {
        const [sh, sm] = (s.start_time || "0:0").split(":").map(Number);
        const [eh, em] = (s.end_time || "0:0").split(":").map(Number);
        return acc + Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
      }, 0);
    });
    return Object.values(map);
  }, [shifts, employees]);

  function getShiftsForCell(empName, date) {
    return shifts.filter(s => s.employee_name === empName && s.date === date);
  }

  // Detect overlapping shifts for an employee on a given day
  function hasConflict(empName, date) {
    const empDayShifts = shifts.filter(s => s.employee_name === empName && s.date === date);
    if (empDayShifts.length < 2) return false;
    const toMins = t => { const [h, m] = (t || "0:0").split(":").map(Number); return h * 60 + m; };
    for (let i = 0; i < empDayShifts.length; i++) {
      for (let j = i + 1; j < empDayShifts.length; j++) {
        const a = empDayShifts[i], b = empDayShifts[j];
        if (toMins(a.start_time) < toMins(b.end_time) && toMins(a.end_time) > toMins(b.start_time)) return true;
      }
    }
    return false;
  }

  function getWeatherIcon(idx) {
    const icons = [<Sun className="w-3 h-3" />, <Cloud className="w-3 h-3" />, <Sun className="w-3 h-3" />, <CloudRain className="w-3 h-3" />, <Sun className="w-3 h-3" />, <Cloud className="w-3 h-3" />, <Sun className="w-3 h-3" />];
    return icons[idx % icons.length];
  }

  function handleDragEnd(result) {
    if (!result.destination || !isManager) return;
    const { draggableId, destination } = result;
    const [empName, date] = destination.droppableId.replace("cell-", "").split("|||");
    const shift = shifts.find(s => s.id === draggableId);
    if (!shift) return;
    if (shift.employee_name === empName && shift.date === date) return;
    onMoveShift?.(shift, empName, date);
  }

  if (employees.length === 0) {
    return (
      <div className="hidden md:flex flex-col items-center justify-center py-20 bg-white border border-gray-200 rounded-lg">
        <Users className="w-10 h-10 text-gray-300 mb-3" />
        <p className="text-gray-500 font-medium mb-1">No employees yet</p>
        <p className="text-sm text-gray-400">Add team members under the Team tab before scheduling shifts.</p>
      </div>
    );
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="hidden md:block bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
        {isManager && (
          <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 border-b border-blue-100 text-xs text-blue-700">
            <Plus className="w-3.5 h-3.5" />
            <span>Click any empty cell to add a shift · <strong>Drag shifts</strong> to move them between employees or days.</span>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="bg-gray-50 border-r border-gray-200 p-3 text-left sticky left-0 z-20 min-w-[200px]">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-gray-400" />
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Employee</span>
                  </div>
                </th>
                {weekDays.map((day, idx) => (
                  <th key={day.date} className="border-r border-gray-200 p-3 text-center min-w-[120px]">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold text-gray-500 uppercase">{day.label}</span>
                      <span className="text-sm font-bold text-gray-900">{day.display}</span>
                      <div className="flex items-center gap-1 text-gray-400 mt-0.5">
                        {getWeatherIcon(idx)}
                        <span className="text-[10px]">{75 + idx}°</span>
                      </div>
                      <div className="text-[10px] text-gray-400 mt-0.5">
                        {shifts.filter(s => s.date === day.date).length} scheduled
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {employeeRows.map(emp => (
                <tr key={emp.name} className="border-b border-gray-200 hover:bg-gray-50/50 transition-colors">
                  {/* Employee Info */}
                  <td className="border-r border-gray-200 p-3 sticky left-0 bg-white z-10">
                    <div className="flex items-center gap-3">
                      {emp.avatar ? (
                        <img src={emp.avatar} alt={emp.name} className="w-8 h-8 rounded-full object-cover" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-semibold">
                          {emp.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{emp.name}</p>
                        <p className="text-xs text-gray-500">{emp.role || "Team Member"}</p>
                        <p className="text-xs text-gray-400 font-mono mt-0.5">{emp.totalHours.toFixed(1)} hrs</p>
                      </div>
                    </div>
                  </td>

                  {/* Day Cells */}
                  {weekDays.map(day => {
                    const cellShifts = getShiftsForCell(emp.name, day.date);
                    const conflict = hasConflict(emp.name, day.date);
                    const droppableId = `cell-${emp.name}|||${day.date}`;
                    return (
                      <td
                        key={`${emp.name}-${day.date}`}
                        className={`border-r border-gray-200 p-1.5 min-h-[90px] align-top ${conflict ? "bg-red-50" : ""}`}
                        onClick={(e) => {
                          if (e.target === e.currentTarget && isManager && cellShifts.length === 0) {
                            onCellClick?.(emp.name, day.date);
                          }
                        }}
                      >
                        <Droppable droppableId={droppableId}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.droppableProps}
                              className={`min-h-[80px] rounded-md transition-colors p-0.5 ${
                                snapshot.isDraggingOver
                                  ? "bg-blue-50 ring-2 ring-blue-300 ring-inset"
                                  : "group/cell"
                              }`}
                              onClick={() => {
                                if (isManager && cellShifts.length === 0 && !snapshot.isDraggingOver) {
                                  onCellClick?.(emp.name, day.date);
                                }
                              }}
                            >
                              {/* Conflict badge */}
                              {conflict && (
                                <div className="flex items-center gap-1 text-[10px] text-red-600 font-semibold bg-red-100 px-1.5 py-0.5 rounded mb-1">
                                  <AlertTriangle className="w-3 h-3" /> Conflict
                                </div>
                              )}

                              {/* Shift Cards */}
                              {cellShifts.map((shift, index) => (
                                <Draggable key={shift.id} draggableId={shift.id} index={index} isDragDisabled={!isManager}>
                                  {(dragProvided, dragSnapshot) => (
                                    <div
                                      ref={dragProvided.innerRef}
                                      {...dragProvided.draggableProps}
                                      className={`${conflict ? "bg-red-400" : SHIFT_CARD_BG} rounded-md px-2 py-1.5 text-white mb-1 shadow-sm transition-all group/shift relative ${
                                        dragSnapshot.isDragging ? "shadow-xl scale-105 rotate-1 opacity-90" : (conflict ? "hover:bg-red-500" : SHIFT_CARD_HOVER)
                                      }`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (!dragSnapshot.isDragging) {
                                          isManager ? onEditShift?.(shift) : onSwapShift?.(shift);
                                        }
                                      }}
                                    >
                                      <div className="flex items-start gap-1">
                                        {isManager && (
                                          <div {...dragProvided.dragHandleProps} className="mt-0.5 cursor-grab active:cursor-grabbing opacity-50 hover:opacity-100 shrink-0">
                                            <GripVertical className="w-3 h-3 text-white" />
                                          </div>
                                        )}
                                        {!isManager && <div {...dragProvided.dragHandleProps} />}
                                        <div className="flex-1 min-w-0">
                                          <p className="text-xs font-bold text-white truncate leading-tight">
                                            {shift.start_time?.slice(0, 5)} – {shift.end_time?.slice(0, 5)}
                                          </p>
                                          {shift.role && (
                                            <p className="text-[10px] text-white/90 truncate">{shift.role}</p>
                                          )}
                                          <AvailabilityBadge shiftId={shift.id} conflictIds={availabilityConflicts} />
                                        </div>
                                        {isManager && (
                                          <div className="flex gap-0.5 opacity-0 group-hover/shift:opacity-100 transition-opacity shrink-0">
                                            <button
                                              onClick={(e) => { e.stopPropagation(); onEditShift?.(shift); }}
                                              className="text-white/80 hover:text-white p-0.5"
                                              title="Edit"
                                            >
                                              <Pencil className="w-3 h-3" />
                                            </button>
                                            <button
                                              onClick={(e) => { e.stopPropagation(); onDeleteShift(shift.id); }}
                                              className="text-white/80 hover:text-white p-0.5"
                                              title="Delete"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </Draggable>
                              ))}
                              {provided.placeholder}

                              {/* Empty cell CTA */}
                              {cellShifts.length === 0 && isManager && !snapshot.isDraggingOver && (
                                <div className="flex items-center justify-center h-full min-h-[72px] cursor-pointer group-hover/cell:bg-blue-50/60 rounded transition-colors">
                                  <div className="w-7 h-7 rounded-full border-2 border-dashed border-gray-300 group-hover/cell:border-blue-400 flex items-center justify-center transition-colors">
                                    <Plus className="w-3.5 h-3.5 text-gray-300 group-hover/cell:text-blue-500 transition-colors" />
                                  </div>
                                </div>
                              )}

                              {/* Drop target hint */}
                              {snapshot.isDraggingOver && cellShifts.length === 0 && (
                                <div className="flex items-center justify-center h-full min-h-[72px]">
                                  <p className="text-xs text-blue-500 font-medium">Drop here</p>
                                </div>
                              )}
                            </div>
                          )}
                        </Droppable>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>

            {/* Footer */}
            <tfoot>
              <tr className="bg-gray-50 border-t border-gray-200">
                <td className="border-r border-gray-200 p-3 sticky left-0 bg-gray-50 z-10">
                  <span className="text-xs font-semibold text-gray-600">Total Hours</span>
                </td>
                {weekDays.map(day => {
                  const dayShifts = shifts.filter(s => s.date === day.date);
                  const dayHours = dayShifts.reduce((acc, s) => {
                    const [sh, sm] = (s.start_time || "0:0").split(":").map(Number);
                    const [eh, em] = (s.end_time || "0:0").split(":").map(Number);
                    return acc + Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
                  }, 0);
                  return (
                    <td key={`footer-${day.date}`} className="border-r border-gray-200 p-3 text-center">
                      <p className="text-xs font-semibold text-gray-700">{dayHours.toFixed(1)} hrs</p>
                      <p className="text-[10px] text-gray-400">{dayShifts.length} shifts</p>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </DragDropContext>
  );
}