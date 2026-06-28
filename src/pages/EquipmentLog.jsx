import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, parseISO, differenceInDays } from "date-fns";
import { Plus, Pencil, Trash2, Wrench, AlertTriangle, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const CATEGORIES = ["Cooking", "Refrigeration", "Prep", "Dishwashing", "HVAC", "POS", "Bar", "Other"];
const STATUSES = ["Operational", "Needs Service", "Out of Order", "Retired"];
const STATUS_STYLES = { Operational: "bg-green-100 text-green-700", "Needs Service": "bg-yellow-100 text-yellow-700", "Out of Order": "bg-red-100 text-red-700", Retired: "bg-gray-100 text-gray-600" };

const BLANK = { name: "", category: "Cooking", make: "", model: "", serial_number: "", purchase_date: "", warranty_expiry: "", last_service_date: "", next_service_date: "", status: "Operational", service_contact: "", service_phone: "", notes: "" };

export default function EquipmentLog() {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const qc = useQueryClient();

  const { data: equipment = [], isLoading } = useQuery({ queryKey: ["equipment"], queryFn: () => base44.entities.Equipment.list("name", 500) });
  const save = useMutation({
    mutationFn: (d) => editing ? base44.entities.Equipment.update(editing.id, d) : base44.entities.Equipment.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["equipment"] }); setShowForm(false); setEditing(null); setForm(BLANK); toast.success("Saved!"); }
  });
  const remove = useMutation({ mutationFn: (id) => base44.entities.Equipment.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["equipment"] }) });

  const openEdit = (e) => { setEditing(e); setForm({ ...BLANK, ...e }); setShowForm(true); };

  const needsAttention = equipment.filter(e => e.status !== "Operational" && e.status !== "Retired");
  const servicesSoon = equipment.filter(e => {
    if (!e.next_service_date) return false;
    const days = differenceInDays(parseISO(e.next_service_date), new Date());
    return days <= 30 && days >= 0;
  });

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Equipment Log</h1>
          <p className="text-muted-foreground text-sm mt-1">Track kitchen equipment, maintenance & repairs</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => { setEditing(null); setForm(BLANK); setShowForm(true); }}><Plus className="w-4 h-4" /> Add Equipment</Button>
      </div>

      {(needsAttention.length > 0 || servicesSoon.length > 0) && (
        <div className="space-y-2">
          {needsAttention.map(e => (
            <div key={e.id} className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
              <p className="text-sm text-red-700"><strong>{e.name}</strong> — {e.status} {e.service_contact ? `· Contact: ${e.service_contact}` : ""}</p>
            </div>
          ))}
          {servicesSoon.map(e => (
            <div key={e.id} className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
              <Wrench className="w-4 h-4 text-amber-500 shrink-0" />
              <p className="text-sm text-amber-700"><strong>{e.name}</strong> — Service due {e.next_service_date}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {isLoading ? [1, 2, 3, 4].map(i => <div key={i} className="h-28 bg-muted rounded-2xl animate-pulse" />) :
          equipment.length === 0 ? (
            <div className="col-span-2 bg-card border border-border rounded-2xl p-12 text-center">
              <Wrench className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
              <p className="font-heading font-semibold text-foreground">No equipment logged yet</p>
            </div>
          ) : equipment.map(eq => (
            <div key={eq.id} className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-foreground">{eq.name}</h3>
                    <Badge className={`text-xs ${STATUS_STYLES[eq.status] || "bg-muted"}`}>{eq.status}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{eq.category}{eq.make ? ` · ${eq.make}` : ""}{eq.model ? ` ${eq.model}` : ""}</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(eq)}><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove.mutate(eq.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
                {eq.last_service_date && <div>Last service: {eq.last_service_date}</div>}
                {eq.next_service_date && <div className={differenceInDays(parseISO(eq.next_service_date), new Date()) <= 14 ? "text-amber-600 font-medium" : ""}>Next service: {eq.next_service_date}</div>}
                {eq.service_contact && <div>Contact: {eq.service_contact}</div>}
                {eq.service_phone && <div>{eq.service_phone}</div>}
              </div>
            </div>
          ))
        }
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-xl">{editing ? "Edit Equipment" : "Add Equipment"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2"><Label className="text-xs">Equipment Name *</Label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Category</Label>
              <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Status</Label>
              <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
                <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Make</Label><Input value={form.make} onChange={e => setForm(p => ({ ...p, make: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Model</Label><Input value={form.model} onChange={e => setForm(p => ({ ...p, model: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Serial #</Label><Input value={form.serial_number} onChange={e => setForm(p => ({ ...p, serial_number: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Purchase Date</Label><Input type="date" value={form.purchase_date} onChange={e => setForm(p => ({ ...p, purchase_date: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Last Service</Label><Input type="date" value={form.last_service_date} onChange={e => setForm(p => ({ ...p, last_service_date: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Next Service</Label><Input type="date" value={form.next_service_date} onChange={e => setForm(p => ({ ...p, next_service_date: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Service Contact</Label><Input value={form.service_contact} onChange={e => setForm(p => ({ ...p, service_contact: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Service Phone</Label><Input value={form.service_phone} onChange={e => setForm(p => ({ ...p, service_phone: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div className="col-span-2"><Label className="text-xs">Notes</Label><Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} className="rounded-xl mt-1" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button className="rounded-xl" onClick={() => save.mutate(form)} disabled={!form.name || save.isPending}>Save</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}