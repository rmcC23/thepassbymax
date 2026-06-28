import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, Plus, Calendar, Trash2 } from "lucide-react";
import { format, addDays, startOfWeek } from "date-fns";
import StepShell from "../StepShell";
import { STEPS } from "../OnboardingProgress";

const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

export default function StepSchedule({ onComplete }) {
  const step = STEPS.find(s => s.id === "schedule");
  const qc = useQueryClient();

  const weekStart = startOfWeek(new Date());
  const [shifts, setShifts] = useState([
    { employee_name: "", role: "", date: format(addDays(weekStart, 1), "yyyy-MM-dd"), start_time: "09:00", end_time: "17:00" },
  ]);

  const { data: employees = [] } = useQuery({ queryKey: ["employees"], queryFn: () => base44.entities.Employee.list() });
  const { data: existingShifts = [] } = useQuery({
    queryKey: ["schedule-shifts-onboarding"],
    queryFn: () => base44.entities.ScheduleShift.list("-created_date", 5),
  });

  const saveShifts = useMutation({
    mutationFn: async () => {
      const valid = shifts.filter(s => s.employee_name && s.date);
      if (!valid.length) throw new Error("Add at least one shift");
      await Promise.all(valid.map(s => base44.entities.ScheduleShift.create({
        ...s,
        week_start: format(weekStart, "yyyy-MM-dd"),
      })));
      return valid;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["schedule-shifts-onboarding"] });
      onComplete(data);
    },
  });

  const updateShift = (idx, key, val) =>
    setShifts(prev => prev.map((s, i) => i === idx ? { ...s, [key]: val } : s));

  const addRow = () => setShifts(prev => [
    ...prev,
    { employee_name: "", role: "", date: format(addDays(weekStart, 1), "yyyy-MM-dd"), start_time: "09:00", end_time: "17:00" }
  ]);

  const removeRow = (idx) => setShifts(prev => prev.filter((_, i) => i !== idx));

  const alreadyHasShifts = existingShifts.length > 0;
  const hasValid = shifts.some(s => s.employee_name && s.date);

  return (
    <StepShell
      step={step}
      title="Create your first schedule"
      subtitle="Add a few shifts for this week to unlock labor cost tracking."
      maxTip={`Click "+ Add Shift" for each employee. You can build the full week from the Scheduling page later.`}
      onNext={alreadyHasShifts ? () => onComplete(existingShifts) : () => saveShifts.mutate()}
      nextDisabled={!alreadyHasShifts && !hasValid}
      nextLoading={saveShifts.isPending}
      nextLabel={alreadyHasShifts ? "Continue — shifts already exist" : "Save Shifts"}
    >
      {alreadyHasShifts ? (
        <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-400">You already have shifts!</p>
            <p className="text-xs text-muted-foreground">Found {existingShifts.length} shift{existingShifts.length !== 1 ? "s" : ""} in the system. Click continue.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {shifts.map((shift, idx) => (
            <div key={idx} className="border border-border rounded-xl p-3 space-y-2 bg-muted/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">Shift {idx + 1}</span>
                {shifts.length > 1 && (
                  <Button variant="ghost" size="icon" className="w-6 h-6 text-muted-foreground hover:text-destructive" onClick={() => removeRow(idx)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {employees.length > 0 ? (
                  <Select value={shift.employee_name} onValueChange={v => updateShift(idx, "employee_name", v)}>
                    <SelectTrigger className="col-span-2 text-sm">
                      <SelectValue placeholder="Select employee…" />
                    </SelectTrigger>
                    <SelectContent>
                      {employees.map(e => (
                        <SelectItem key={e.id} value={`${e.first_name} ${e.last_name}`.trim()}>
                          {e.first_name} {e.last_name} {e.role ? `— ${e.role}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input className="col-span-2 text-sm" placeholder="Employee name"
                    value={shift.employee_name} onChange={e => updateShift(idx, "employee_name", e.target.value)} />
                )}
                <div>
                  <Label className="text-xs">Date</Label>
                  <Input type="date" value={shift.date} onChange={e => updateShift(idx, "date", e.target.value)} className="mt-0.5 text-sm" />
                </div>
                <div>
                  <Label className="text-xs">Role</Label>
                  <Input placeholder="e.g. Server" value={shift.role} onChange={e => updateShift(idx, "role", e.target.value)} className="mt-0.5 text-sm" />
                </div>
                <div>
                  <Label className="text-xs">Start</Label>
                  <Input type="time" value={shift.start_time} onChange={e => updateShift(idx, "start_time", e.target.value)} className="mt-0.5 text-sm" />
                </div>
                <div>
                  <Label className="text-xs">End</Label>
                  <Input type="time" value={shift.end_time} onChange={e => updateShift(idx, "end_time", e.target.value)} className="mt-0.5 text-sm" />
                </div>
              </div>
            </div>
          ))}
          <Button variant="outline" className="w-full gap-2 border-dashed" onClick={addRow}>
            <Plus className="w-4 h-4" /> Add Another Shift
          </Button>
        </div>
      )}
    </StepShell>
  );
}