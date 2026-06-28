import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ChevronLeft, ChevronRight, Send, Sparkles, CheckCircle2, Circle,
  Plus, Loader2, Star, Check, X, ClipboardList, Users, AlertTriangle,
  DollarSign, FileText, ArrowLeft
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { toast } from "sonner";
import SRStepHeader from "../components/shiftreport/SRStepHeader";
import RatingPicker from "../components/shiftreport/RatingPicker";
import IncidentRow from "../components/shiftreport/IncidentRow";

const TOTAL_STEPS = 6;

const COMMON_TASKS = [
  "Opening checklist", "Closing checklist", "Line check AM", "Line check PM",
  "Walk-in temp check", "Trash removal", "Floor sweep and mop", "Sanitize surfaces",
  "Restock condiments", "Cash drawer reconciled", "POS end of night", "Safe count",
  "Prep list complete", "86 list communicated", "Shift meeting held",
];

function TextArea({ label, value, onChange, placeholder, rows = 3 }) {
  return (
    <div>
      {label && <p className="text-sm font-medium text-foreground mb-1.5">{label}</p>}
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground"
      />
    </div>
  );
}

function NumberInput({ label, value, onChange, prefix, placeholder }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <div className="relative">
        {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">{prefix}</span>}
        <Input
          type="number"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder || "0"}
          className={prefix ? "pl-7" : ""}
        />
      </div>
    </div>
  );
}

function TaskChecklist({ label, selected, onToggle, onAddCustom, customItems }) {
  const [custom, setCustom] = useState("");
  const display = [...COMMON_TASKS, ...(customItems || [])];

  return (
    <div>
      <p className="text-sm font-medium text-foreground mb-3">{label}</p>
      <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
        {display.map(t => {
          const checked = selected.includes(t);
          return (
            <button
              key={t}
              type="button"
              onClick={() => onToggle(t)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-sm transition-all text-left ${
                checked ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300" : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground"
              }`}
            >
              {checked ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <Circle className="w-4 h-4 shrink-0" />}
              {t}
            </button>
          );
        })}
      </div>
      <div className="flex gap-2 mt-2">
        <Input
          placeholder="Add custom task..."
          value={custom}
          onChange={e => setCustom(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && custom.trim()) { onAddCustom(custom.trim()); setCustom(""); } }}
          className="text-sm"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => { if (custom.trim()) { onAddCustom(custom.trim()); setCustom(""); } }}
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

const BLANK = {
  date: format(new Date(), "yyyy-MM-dd"),
  shift: "PM",
  location_name: "",
  manager_name: "",
  shift_start: "",
  shift_end: "",
  total_sales: "",
  food_sales: "",
  beverage_sales: "",
  liquor_sales: "",
  covers: "",
  vs_budget: "",
  labor_cost: "",
  staff_scheduled: "",
  staff_actual: "",
  no_shows: 0,
  call_outs: 0,
  tasks_completed: [],
  tasks_missed: [],
  custom_tasks: [],
  checklists_completed: 0,
  checklists_total: 0,
  guest_incidents: [],
  complaints: 0,
  compliments: 0,
  equipment_issues: "",
  maintenance_items: "",
  inventory_notes: "",
  staff_performance_notes: "",
  staffing_issues: "",
  manager_notes: "",
  handoff_notes: "",
  followup_items: "",
  priority_for_next_shift: "normal",
  overall_rating: 0,
  status: "draft",
};

export default function EndOfShift() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(BLANK);
  const [aiSummary, setAiSummary] = useState("");
  const [generatingAI, setGeneratingAI] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [sending, setSending] = useState(false);
  const [savedId, setSavedId] = useState(null);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: user } = useQuery({ queryKey: ["me"], queryFn: () => base44.auth.me() });

  useEffect(() => {
    if (user?.full_name && !form.manager_name) {
      setForm(f => ({ ...f, manager_name: user.full_name }));
    }
  }, [user]);

  const { data: checklistRuns = [] } = useQuery({
    queryKey: ["checklist-runs-today"],
    queryFn: () => base44.entities.ChecklistRun.filter({ date: form.date }),
  });

  useEffect(() => {
    if (checklistRuns.length > 0) {
      const completed = checklistRuns.filter(r => r.status === "completed").length;
      setForm(f => ({ ...f, checklists_completed: completed, checklists_total: checklistRuns.length }));
    }
  }, [checklistRuns]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const saveDraft = useMutation({
    mutationFn: async () => {
      const data = {
        ...form,
        total_sales: parseFloat(form.total_sales) || undefined,
        food_sales: parseFloat(form.food_sales) || undefined,
        beverage_sales: parseFloat(form.beverage_sales) || undefined,
        liquor_sales: parseFloat(form.liquor_sales) || undefined,
        covers: parseInt(form.covers) || undefined,
        labor_cost: parseFloat(form.labor_cost) || undefined,
        staff_scheduled: parseInt(form.staff_scheduled) || undefined,
        staff_actual: parseInt(form.staff_actual) || undefined,
        ai_summary: aiSummary || undefined,
      };
      if (savedId) return base44.entities.ShiftReport.update(savedId, data);
      return base44.entities.ShiftReport.create(data);
    },
    onSuccess: (res) => {
      if (!savedId && res?.id) setSavedId(res.id);
      qc.invalidateQueries({ queryKey: ["shift-reports"] });
    },
  });

  const pct = (cost, sales) => {
    const c = parseFloat(cost), s = parseFloat(sales);
    if (!c || !s) return null;
    return ((c / s) * 100).toFixed(1) + "%";
  };

  const laborPct = pct(form.labor_cost, form.total_sales);

  const generateAISummary = async () => {
    setGeneratingAI(true);
    const prompt = `You are Max, an expert restaurant operations AI. Generate a concise, professional end-of-shift summary for the next manager.

Shift: ${form.shift} on ${form.date}
Manager on Duty: ${form.manager_name}
Location: ${form.location_name || "Main"}
Time: ${form.shift_start || "?"} to ${form.shift_end || "?"}

SALES: Total $${form.total_sales || 0} | Covers: ${form.covers || 0}

LABOR: Scheduled ${form.staff_scheduled || "?"} | Actual ${form.staff_actual || "?"} | No-shows: ${form.no_shows} | Call-outs: ${form.call_outs}

CHECKLISTS: ${form.checklists_completed}/${form.checklists_total} completed
Tasks missed: ${form.tasks_missed.join(", ") || "None"}

GUEST INCIDENTS: ${form.guest_incidents.length} | Complaints: ${form.complaints} | Compliments: ${form.compliments}
${form.guest_incidents.map(i => "- " + i.type + ": " + i.description + " (" + (i.resolved ? "resolved" : "open") + ")").join("\n") || "None"}

EQUIPMENT: ${form.equipment_issues || "None"}
MAINTENANCE: ${form.maintenance_items || "None"}
STAFFING NOTES: ${form.staffing_issues || "None"}
MANAGER NOTES: ${form.manager_notes || "None"}
HANDOFF PRIORITY: ${form.priority_for_next_shift.toUpperCase()}
HANDOFF NOTES: ${form.handoff_notes || "None"}
FOLLOW-UPS: ${form.followup_items || "None"}
OVERALL RATING: ${form.overall_rating}/5

Write a 4-6 sentence professional handoff summary. Lead with priority items. Be direct and specific.`;

    const result = await base44.integrations.Core.InvokeLLM({ prompt });
    setAiSummary(typeof result === "string" ? result : "");
    setGeneratingAI(false);
    toast.success("AI summary generated");
  };

  const sendReport = async () => {
    if (!emailTo.trim()) return toast.error("Enter an email address");
    setSending(true);
    let reportId = savedId;
    if (!reportId) {
      const res = await saveDraft.mutateAsync();
      reportId = res?.id;
    }

    const body = [
      "END OF SHIFT REPORT",
      "===================",
      `${form.shift} Shift — ${form.date}`,
      `Location: ${form.location_name || "—"}`,
      `Manager: ${form.manager_name}`,
      `Time: ${form.shift_start || "?"} to ${form.shift_end || "?"}`,
      `Overall Rating: ${form.overall_rating || "—"}/5`,
      "",
      "SALES",
      "-----",
      `Total Sales: $${form.total_sales || "—"}`,
      `Covers: ${form.covers || "—"}`,
      `vs Budget: ${form.vs_budget ? "$" + form.vs_budget : "—"}`,
      "",
      "LABOR",
      "-----",
      `Scheduled: ${form.staff_scheduled || "—"} | Actual: ${form.staff_actual || "—"}`,
      `No-shows: ${form.no_shows} | Call-outs: ${form.call_outs}`,
      `Labor Cost: $${form.labor_cost || "—"} (${laborPct || "—"} of sales)`,
      "",
      "CHECKLISTS",
      "----------",
      `${form.checklists_completed}/${form.checklists_total} completed`,
      `Tasks missed: ${form.tasks_missed.join(", ") || "None"}`,
      "",
      `GUEST INCIDENTS (${form.guest_incidents.length})`,
      ...(form.guest_incidents.length > 0
        ? form.guest_incidents.map(i => `- ${i.type}: ${i.description} — ${i.resolved ? "RESOLVED" : "OPEN"}`)
        : ["None"]),
      `Complaints: ${form.complaints} | Compliments: ${form.compliments}`,
      "",
      "EQUIPMENT / MAINTENANCE",
      "-----------------------",
      form.equipment_issues || "None",
      form.maintenance_items || "None",
      "",
      "STAFFING NOTES",
      "--------------",
      form.staffing_issues || "None",
      form.staff_performance_notes || "None",
      "",
      "MANAGER NOTES",
      "-------------",
      form.manager_notes || "None",
      "",
      `HANDOFF FOR NEXT MANAGER — PRIORITY: ${form.priority_for_next_shift.toUpperCase()}`,
      form.handoff_notes || "None",
      "",
      "FOLLOW-UP ITEMS",
      "---------------",
      form.followup_items || "None",
      ...(aiSummary ? ["", "AI SUMMARY (by Max)", "-------------------", aiSummary] : []),
    ].join("\n");

    await base44.integrations.Core.SendEmail({
      to: emailTo,
      subject: `End of Shift Report — ${form.shift} Shift — ${form.date}${form.location_name ? " — " + form.location_name : ""}`,
      body,
    });

    if (reportId) {
      await base44.entities.ShiftReport.update(reportId, {
        status: "sent",
        sent_to_emails: [emailTo],
        sent_at: new Date().toISOString(),
      });
      qc.invalidateQueries({ queryKey: ["shift-reports"] });
    }

    setSending(false);
    toast.success(`Report sent to ${emailTo}`);
  };

  const canNext = step < TOTAL_STEPS;
  const canBack = step > 1;

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-2xl mx-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-card/95 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
        <Link to="/shift-reports">
          <Button variant="ghost" size="icon" className="rounded-xl"><ArrowLeft className="w-4 h-4" /></Button>
        </Link>
        <div className="flex-1">
          <p className="font-bold text-foreground text-sm">End of Shift Report</p>
          <p className="text-xs text-muted-foreground">{form.shift} Shift · {form.date}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => saveDraft.mutate()} disabled={saveDraft.isPending}>
          {saveDraft.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save Draft"}
        </Button>
      </div>

      {/* Step content */}
      <div className="flex-1 px-4 py-6">

        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-5">
            <SRStepHeader step={1} total={TOTAL_STEPS} title="Shift Information" subtitle="Basic details about this shift" />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Date</p>
                <Input type="date" value={form.date} onChange={e => set("date", e.target.value)} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Shift</p>
                <select value={form.shift} onChange={e => set("shift", e.target.value)}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background text-foreground">
                  {["AM", "PM", "overnight", "full_day"].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Start Time</p>
                <Input type="time" value={form.shift_start} onChange={e => set("shift_start", e.target.value)} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">End Time</p>
                <Input type="time" value={form.shift_end} onChange={e => set("shift_end", e.target.value)} />
              </div>
              <div className="col-span-2">
                <p className="text-xs text-muted-foreground mb-1">Location</p>
                <Input placeholder="e.g. Main Kitchen, Downtown" value={form.location_name} onChange={e => set("location_name", e.target.value)} />
              </div>
              <div className="col-span-2">
                <p className="text-xs text-muted-foreground mb-1">Manager on Duty</p>
                <Input value={form.manager_name} onChange={e => set("manager_name", e.target.value)} placeholder="Your name" />
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground mb-2">Overall Shift Rating</p>
              <RatingPicker value={form.overall_rating} onChange={v => set("overall_rating", v)} />
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-5">
            <SRStepHeader step={2} total={TOTAL_STEPS} title="Sales and Labor" subtitle="How did we perform financially?" />
            <div className="space-y-3">
              <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-primary" /> Sales
              </p>
              <div className="grid grid-cols-2 gap-3">
                <NumberInput label="Total Sales" prefix="$" value={form.total_sales} onChange={v => set("total_sales", v)} />
                <NumberInput label="Covers" value={form.covers} onChange={v => set("covers", v)} />
                <NumberInput label="Food Sales" prefix="$" value={form.food_sales} onChange={v => set("food_sales", v)} />
                <NumberInput label="Beverage Sales" prefix="$" value={form.beverage_sales} onChange={v => set("beverage_sales", v)} />
                <NumberInput label="Liquor Sales" prefix="$" value={form.liquor_sales} onChange={v => set("liquor_sales", v)} />
                <NumberInput label="vs Budget" prefix="$" value={form.vs_budget} onChange={v => set("vs_budget", v)} placeholder="+/-" />
              </div>
            </div>

            {form.total_sales && form.covers && parseInt(form.covers) > 0 && (
              <div className="bg-muted/40 border border-border rounded-xl px-4 py-3">
                <p className="text-xs text-muted-foreground">Avg Check</p>
                <p className="font-bold text-foreground">${(parseFloat(form.total_sales) / parseInt(form.covers)).toFixed(2)}</p>
              </div>
            )}

            <div className="space-y-3">
              <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" /> Labor and Staffing
              </p>
              <div className="grid grid-cols-2 gap-3">
                <NumberInput label="Staff Scheduled" value={form.staff_scheduled} onChange={v => set("staff_scheduled", v)} />
                <NumberInput label="Staff Actual" value={form.staff_actual} onChange={v => set("staff_actual", v)} />
                <NumberInput label="No-Shows" value={form.no_shows} onChange={v => set("no_shows", parseInt(v) || 0)} />
                <NumberInput label="Call-Outs" value={form.call_outs} onChange={v => set("call_outs", parseInt(v) || 0)} />
                <NumberInput label="Labor Cost" prefix="$" value={form.labor_cost} onChange={v => set("labor_cost", v)} />
                <div className="flex items-end pb-1">
                  {laborPct && (
                    <p className="text-sm text-muted-foreground">
                      Labor %: <span className={`font-bold ${parseFloat(laborPct) > 35 ? "text-red-400" : "text-emerald-400"}`}>{laborPct}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
            <TextArea label="Staffing Issues" value={form.staffing_issues} onChange={v => set("staffing_issues", v)}
              placeholder="Any call-outs, no-shows, understaffing, or performance notes..." rows={2} />
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-6">
            <SRStepHeader step={3} total={TOTAL_STEPS} title="Tasks and Checklists" subtitle="What got done — and what did not?" />

            {form.checklists_total > 0 && (
              <div className={`border rounded-xl px-4 py-3 flex items-center gap-3 ${
                form.checklists_completed === form.checklists_total ? "bg-emerald-500/10 border-emerald-500/30" : "bg-amber-500/10 border-amber-500/30"
              }`}>
                <ClipboardList className="w-5 h-5 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-sm font-semibold">{form.checklists_completed}/{form.checklists_total} checklists completed today</p>
                  <p className="text-xs text-muted-foreground">Auto-filled from your checklist runs</p>
                </div>
              </div>
            )}

            <TaskChecklist
              label="Tasks Completed"
              selected={form.tasks_completed}
              customItems={form.custom_tasks}
              onToggle={t => {
                const next = form.tasks_completed.includes(t)
                  ? form.tasks_completed.filter(x => x !== t)
                  : [...form.tasks_completed, t];
                set("tasks_completed", next);
                if (form.tasks_missed.includes(t)) set("tasks_missed", form.tasks_missed.filter(x => x !== t));
              }}
              onAddCustom={t => {
                set("custom_tasks", [...(form.custom_tasks || []), t]);
                set("tasks_completed", [...form.tasks_completed, t]);
              }}
            />

            <div>
              <p className="text-sm font-medium text-foreground mb-3">Tasks Missed / Incomplete</p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {[...COMMON_TASKS, ...(form.custom_tasks || [])].filter(t => !form.tasks_completed.includes(t)).map(t => {
                  const missed = form.tasks_missed.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        const next = missed ? form.tasks_missed.filter(x => x !== t) : [...form.tasks_missed, t];
                        set("tasks_missed", next);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-sm transition-all text-left ${
                        missed ? "bg-red-500/10 border-red-500/30 text-red-300" : "border-border text-muted-foreground hover:border-red-500/20 hover:text-foreground"
                      }`}
                    >
                      {missed ? <X className="w-4 h-4 shrink-0" /> : <Circle className="w-4 h-4 shrink-0" />}
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div className="space-y-5">
            <SRStepHeader step={4} total={TOTAL_STEPS} title="Guest Experience" subtitle="Any incidents, complaints, or wins?" />
            <div className="grid grid-cols-2 gap-3">
              <NumberInput label="Guest Complaints" value={form.complaints} onChange={v => set("complaints", parseInt(v) || 0)} />
              <NumberInput label="Compliments / Praise" value={form.compliments} onChange={v => set("compliments", parseInt(v) || 0)} />
            </div>
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-foreground flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" /> Guest Incidents
                </p>
                <Button variant="outline" size="sm" className="gap-1.5 text-xs"
                  onClick={() => set("guest_incidents", [...form.guest_incidents, { type: "", description: "", resolved: false }])}>
                  <Plus className="w-3.5 h-3.5" /> Add Incident
                </Button>
              </div>
              {form.guest_incidents.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-border rounded-xl text-muted-foreground text-sm">
                  No incidents logged — great shift!
                </div>
              ) : (
                <div className="space-y-3">
                  {form.guest_incidents.map((inc, i) => (
                    <IncidentRow
                      key={i}
                      incident={inc}
                      onChange={updated => {
                        const next = [...form.guest_incidents];
                        next[i] = updated;
                        set("guest_incidents", next);
                      }}
                      onRemove={() => set("guest_incidents", form.guest_incidents.filter((_, j) => j !== i))}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 5 */}
        {step === 5 && (
          <div className="space-y-5">
            <SRStepHeader step={5} total={TOTAL_STEPS} title="Operations Notes" subtitle="Equipment, inventory, staff, and manager notes" />
            <TextArea label="Equipment Issues" value={form.equipment_issues} onChange={v => set("equipment_issues", v)} placeholder="Any equipment that failed or needs repair..." rows={2} />
            <TextArea label="Maintenance Items" value={form.maintenance_items} onChange={v => set("maintenance_items", v)} placeholder="Items to schedule with maintenance..." rows={2} />
            <TextArea label="Inventory Notes" value={form.inventory_notes} onChange={v => set("inventory_notes", v)} placeholder="Low stock, 86 items, waste..." rows={2} />
            <TextArea label="Staff Performance Notes" value={form.staff_performance_notes} onChange={v => set("staff_performance_notes", v)} placeholder="Recognition, coaching moments, issues to escalate..." rows={2} />
            <TextArea label="Manager Notes" value={form.manager_notes} onChange={v => set("manager_notes", v)} placeholder="Anything else worth capturing for the record..." rows={3} />
          </div>
        )}

        {/* STEP 6 */}
        {step === 6 && (
          <div className="space-y-5">
            <SRStepHeader step={6} total={TOTAL_STEPS} title="Handoff and Send" subtitle="Write the handoff for the next manager and send the report" />

            <div>
              <p className="text-xs text-muted-foreground mb-2">Priority for Next Shift</p>
              <div className="flex gap-2">
                {["low", "normal", "high", "critical"].map(p => (
                  <button
                    key={p}
                    onClick={() => set("priority_for_next_shift", p)}
                    className={`flex-1 py-2 rounded-xl border text-xs font-semibold capitalize transition-all ${
                      form.priority_for_next_shift === p
                        ? p === "critical" ? "bg-red-500 text-white border-red-500"
                          : p === "high" ? "bg-orange-500 text-white border-orange-500"
                          : p === "normal" ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted text-foreground border-border"
                        : "border-border text-muted-foreground hover:border-primary/30"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <TextArea
              label="Handoff Notes for Next Manager"
              value={form.handoff_notes}
              onChange={v => set("handoff_notes", v)}
              placeholder="What does the next manager absolutely need to know? Open issues, VIP guests, key follow-ups..."
              rows={4}
            />

            <TextArea
              label="Follow-Up Items"
              value={form.followup_items}
              onChange={v => set("followup_items", v)}
              placeholder="Action items that need to happen next shift..."
              rows={2}
            />

            {/* AI Summary */}
            <div className="bg-card border border-primary/20 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <p className="text-sm font-semibold text-foreground">Max AI Summary</p>
                </div>
                <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={generateAISummary} disabled={generatingAI}>
                  {generatingAI ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-primary" />}
                  {generatingAI ? "Generating..." : "Generate"}
                </Button>
              </div>
              {aiSummary ? (
                <p className="text-sm text-foreground/80 leading-relaxed">{aiSummary}</p>
              ) : (
                <p className="text-sm text-muted-foreground italic">Click Generate to have Max write a professional handoff summary from your shift data.</p>
              )}
            </div>

            {/* Send email */}
            <div className="bg-card border border-border rounded-xl p-4 space-y-3">
              <p className="text-sm font-semibold flex items-center gap-2">
                <Send className="w-4 h-4 text-primary" /> Send to Next Manager
              </p>
              <div className="flex gap-2">
                <Input type="email" placeholder="manager@restaurant.com" value={emailTo} onChange={e => setEmailTo(e.target.value)} />
                <Button onClick={sendReport} disabled={sending || !emailTo.trim()} className="gap-2 shrink-0">
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {sending ? "Sending..." : "Send"}
                </Button>
              </div>
            </div>

            <Button
              className="w-full gap-2"
              onClick={async () => {
                await saveDraft.mutateAsync();
                toast.success("Report submitted!");
                navigate("/shift-reports");
              }}
              disabled={saveDraft.isPending}
            >
              {saveDraft.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Submit and Finish
            </Button>
          </div>
        )}
      </div>

      {/* Nav footer */}
      <div className="sticky bottom-0 bg-card/95 backdrop-blur border-t border-border px-4 py-3 flex gap-3">
        <Button variant="outline" onClick={() => setStep(s => s - 1)} disabled={!canBack} className="gap-2">
          <ChevronLeft className="w-4 h-4" /> Back
        </Button>
        {canNext && (
          <Button onClick={() => setStep(s => s + 1)} className="flex-1 gap-2">
            Next <ChevronRight className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );
}