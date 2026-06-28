import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Plus, Check, X, CalendarCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const AVAIL_OPTIONS = ["Available", "Unavailable", "Preferred", "Morning Only", "Evening Only"];
const AVAIL_COLORS = { Available: "bg-green-100 text-green-700", Unavailable: "bg-red-100 text-red-700", Preferred: "bg-blue-100 text-blue-700", "Morning Only": "bg-amber-100 text-amber-700", "Evening Only": "bg-purple-100 text-purple-700" };

const BLANK = { employee_name: "", effective_date: format(new Date(), "yyyy-MM-dd"), monday: "Available", tuesday: "Available", wednesday: "Available", thursday: "Available", friday: "Available", saturday: "Available", sunday: "Available", max_hours_per_week: "", notes: "", status: "Pending Approval" };

export default function StaffAvailabilityPage() {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const qc = useQueryClient();

  const { data: availability = [], isLoading } = useQuery({ queryKey: ["availability"], queryFn: () => base44.entities.StaffAvailability.list("employee_name", 200) });
  const { data: employees = [] } = useQuery({ queryKey: ["employees-avail"], queryFn: () => base44.entities.Employee.list("full_name", 200) });

  const save = useMutation({
    mutationFn: (d) => editing ? base44.entities.StaffAvailability.update(editing.id, d) : base44.entities.StaffAvailability.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["availability"] }); setShowForm(false); setEditing(null); setForm(BLANK); toast.success("Availability saved!"); }
  });
  const approve = useMutation({
    mutationFn: (id) => base44.entities.StaffAvailability.update(id, { status: "Approved" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["availability"] })
  });
  const remove = useMutation({ mutationFn: (id) => base44.entities.StaffAvailability.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["availability"] }) });

  const openEdit = (a) => { setEditing(a); setForm({ ...BLANK, ...a }); setShowForm(true); };

  const pending = availability.filter(a => a.status === "Pending Approval");
  const approved = availability.filter(a => a.status === "Approved");

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Staff Availability</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage weekly availability for smarter scheduling</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => { setEditing(null); setForm(BLANK); setShowForm(true); }}><Plus className="w-4 h-4" /> Add Availability</Button>
      </div>

      {pending.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-semibold text-sm text-amber-600">Pending Approval ({pending.length})</h2>
          {pending.map(a => (
            <div key={a.id} className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-sm text-foreground">{a.employee_name}</p>
                <p className="text-xs text-muted-foreground">Effective {a.effective_date} · {a.max_hours_per_week ? `Max ${a.max_hours_per_week}h/wk` : ""}</p>
              </div>
              <div className="flex gap-1">
                {DAYS.map((d, i) => <span key={d} className={`text-xs px-1.5 py-0.5 rounded ${AVAIL_COLORS[a[d]] || "bg-muted"}`}>{DAY_LABELS[i]}</span>)}
              </div>
              <div className="flex gap-2 shrink-0">
                <Button size="sm" className="rounded-lg h-7 gap-1 bg-green-600 hover:bg-green-700" onClick={() => approve.mutate(a.id)}><Check className="w-3 h-3" /> Approve</Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(a)}><CalendarCheck className="w-3.5 h-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div>
        <h2 className="font-semibold text-sm text-foreground mb-3">Current Availability</h2>
        {isLoading ? <div className="h-32 bg-muted rounded-2xl animate-pulse" /> :
          approved.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-10 text-center text-muted-foreground">
              <CalendarCheck className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p>No approved availability records yet.</p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted">
                  <tr>
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground">Employee</th>
                    {DAY_LABELS.map(d => <th key={d} className="text-center px-2 py-2.5 text-xs font-medium text-muted-foreground">{d}</th>)}
                    <th className="text-center px-2 py-2.5 text-xs font-medium text-muted-foreground">Max Hrs</th>
                    <th className="w-16" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {approved.map(a => (
                    <tr key={a.id} className="hover:bg-muted/20">
                      <td className="px-4 py-2.5 font-medium text-foreground">{a.employee_name}</td>
                      {DAYS.map(d => (
                        <td key={d} className="px-1 py-2.5 text-center">
                          <span className={`text-xs px-1.5 py-0.5 rounded ${AVAIL_COLORS[a[d]] || "bg-muted text-muted-foreground"}`}>{a[d]?.slice(0, 3) || "—"}</span>
                        </td>
                      ))}
                      <td className="px-2 py-2.5 text-center text-xs text-muted-foreground">{a.max_hours_per_week || "—"}</td>
                      <td className="px-2 py-2.5">
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openEdit(a)}><CalendarCheck className="w-3 h-3" /></Button>
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => remove.mutate(a.id)}><X className="w-3 h-3" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-xl">{editing ? "Edit Availability" : "Add Availability"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Employee *</Label>
              <Input list="emp-avail-list" value={form.employee_name} onChange={e => setForm(p => ({ ...p, employee_name: e.target.value }))} className="rounded-xl mt-1" />
              <datalist id="emp-avail-list">{employees.map(e => <option key={e.id} value={e.full_name} />)}</datalist>
            </div>
            <div><Label className="text-xs">Effective Date</Label><Input type="date" value={form.effective_date} onChange={e => setForm(p => ({ ...p, effective_date: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div className="space-y-2">
              <Label className="text-xs">Weekly Availability</Label>
              {DAYS.map((d, i) => (
                <div key={d} className="flex items-center gap-3">
                  <span className="text-sm font-medium text-foreground w-20">{DAY_LABELS[i]}</span>
                  <Select value={form[d]} onValueChange={v => setForm(p => ({ ...p, [d]: v }))}>
                    <SelectTrigger className="rounded-xl h-8 flex-1"><SelectValue /></SelectTrigger>
                    <SelectContent>{AVAIL_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              ))}
            </div>
            <div><Label className="text-xs">Max Hours/Week</Label><Input type="number" value={form.max_hours_per_week} onChange={e => setForm(p => ({ ...p, max_hours_per_week: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Notes</Label><Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button className="rounded-xl" onClick={() => save.mutate(form)} disabled={!form.employee_name || save.isPending}>Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}