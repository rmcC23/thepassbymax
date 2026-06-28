import React, { useState, useRef, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { format, addDays, startOfWeek } from "date-fns";

export default function ScheduleSheet({ open, onOpenChange }) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [formData, setFormData] = useState({ employee_name: "", role: "", start_time: "08:00", end_time: "17:00" });
  const touchStartX = useRef(null);

  const { data: venues = [] } = useQuery({
    queryKey: ["venues"],
    queryFn: () => base44.entities.Venue.list(),
    enabled: open
  });
  const venueName = venues[0]?.name || "Schedule";
  
  const weekStart = startOfWeek(selectedDate);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const { data: schedules = [] } = useQuery({
    queryKey: ["schedules", format(selectedDate, "yyyy-MM-dd")],
    queryFn: () => base44.entities.Schedule.filter({ date: format(selectedDate, "yyyy-MM-dd") }),
    enabled: open
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: () => base44.entities.Employee.list(),
    enabled: open
  });

  const daySchedules = schedules.sort((a, b) => a.start_time?.localeCompare(b.start_time));

  const handleCreateSchedule = async () => {
    if (formData.employee_name && formData.role) {
      await base44.entities.Schedule.create({
        date: format(selectedDate, "yyyy-MM-dd"),
        employee_name: formData.employee_name,
        role: formData.role,
        start_time: formData.start_time,
        end_time: formData.end_time
      });
      setFormData({ employee_name: "", role: "", start_time: "08:00", end_time: "17:00" });
      setShowCreateDialog(false);
    }
  };

  const handleTouchStart = (e) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) setSelectedDate(d => addDays(d, diff > 0 ? 1 : -1));
    touchStartX.current = null;
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="left" className="w-full sm:w-[500px] overflow-y-auto p-0 flex flex-col"
          onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
          {/* Header */}
          <div className="bg-card border-b border-border p-4 sticky top-0 z-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{format(selectedDate, "MMMM")}</h2>
              <div className="flex gap-2">
                <Button size="icon" variant="ghost" onClick={() => setSelectedDate(addDays(selectedDate, -7))}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => setSelectedDate(addDays(selectedDate, 7))}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => setShowCreateDialog(true)}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Day selector - horizontal scroll */}
            <div className="flex gap-2 overflow-x-auto pb-2">
              {days.map((day) => {
                const isSelected = format(day, "yyyy-MM-dd") === format(selectedDate, "yyyy-MM-dd");
                return (
                  <button
                    key={format(day, "yyyy-MM-dd")}
                    onClick={() => setSelectedDate(day)}
                    className={`flex flex-col items-center justify-center rounded-xl px-3 py-2 min-w-fit transition-all ${
                      isSelected
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground hover:bg-muted/80"
                    }`}
                  >
                    <div className="text-xs font-medium">{format(day, "EEE").slice(0, 3)}</div>
                    <div className="text-sm font-semibold">{format(day, "d")}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Venue info */}
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">{venueName}</span>
            <div className="flex items-center gap-1">
              <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => setSelectedDate(d => addDays(d, -1))}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => setSelectedDate(d => addDays(d, 1))}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Day info and shifts */}
          <div className="flex-1 px-4 py-4 space-y-4">
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-base font-semibold">{format(selectedDate, "EEEE, MMM d")}</h3>
                <span className="text-sm text-muted-foreground">{schedules.length} staff</span>
              </div>

              {daySchedules.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-muted-foreground mb-3">No shifts scheduled</p>
                  <Button size="sm" onClick={() => setShowCreateDialog(true)}>
                    <Plus className="w-3 h-3 mr-1" /> Add Shift
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {daySchedules.map((schedule) => (
                    <div key={schedule.id} className="flex items-start gap-3 pb-3 border-b border-border last:border-0">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-300 to-amber-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-foreground">{schedule.employee_name}</p>
                        <p className="text-xs text-muted-foreground">{schedule.start_time} – {schedule.end_time}</p>
                        <p className="text-xs text-muted-foreground mt-1">• {schedule.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Create schedule dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create Shift - {format(selectedDate, "MMM d, yyyy")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Employee</label>
              <select
                value={formData.employee_name}
                onChange={(e) => setFormData({ ...formData, employee_name: e.target.value })}
                className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
              >
                <option value="">Select employee</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.name}>{emp.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Role</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
              >
                <option value="">Select role</option>
                <option value="Server">Server</option>
                <option value="Bartender">Bartender</option>
                <option value="Chef">Chef</option>
                <option value="Sous Chef">Sous Chef</option>
                <option value="Host">Host</option>
                <option value="Busser">Busser</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium mb-2 block">Start Time</label>
                <input
                  type="time"
                  value={formData.start_time}
                  onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  className="w-full border border-input rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">End Time</label>
                <input
                  type="time"
                  value={formData.end_time}
                  onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                  className="w-full border border-input rounded-md px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setShowCreateDialog(false)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleCreateSchedule} className="flex-1">
                Create Shift
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}