import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Plus, AlertTriangle, CheckCircle, Clock, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const TYPES = ["Employee Injury", "Guest Injury", "Property Damage", "Health Code Violation", "Near Miss", "Theft", "Altercation", "Food Safety", "Other"];
const SEVERITIES = ["Minor", "Moderate", "Serious", "Critical"];
const STATUSES = ["Open", "Under Review", "Resolved", "Closed"];
const SEV_COLORS = { Minor: "bg-yellow-100 text-yellow-700", Moderate: "bg-orange-100 text-orange-700", Serious: "bg-red-100 text-red-700", Critical: "bg-red-200 text-red-900" };
const STATUS_ICONS = { Open: AlertTriangle, "Under Review": Clock, Resolved: CheckCircle, Closed: CheckCircle };

const BLANK = { date: format(new Date(), "yyyy-MM-dd"), time: format(new Date(), "HH:mm"), type: "Near Miss", severity: "Minor", location: "", involved_parties: "", description: "", immediate_action: "", reported_by: "", witnesses: "", follow_up_required: false, follow_up_notes: "", status: "Open" };

export default function IncidentReports() {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [viewing, setViewing] = useState(null);
  const qc = useQueryClient();

  const { data: reports = [], isLoading } = useQuery({ queryKey: ["incidents"], queryFn: () => base44.entities.IncidentReport.list("-date", 200) });
  const save = useMutation({
    mutationFn: (d) => editing ? base44.entities.IncidentReport.update(editing.id, d) : base44.entities.IncidentReport.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["incidents"] }); setShowForm(false); setEditing(null); setForm(BLANK); toast.success("Report saved!"); }
  });
  const remove = useMutation({ mutationFn: (id) => base44.entities.IncidentReport.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["incidents"] }) });

  const openEdit = (r) => { setEditing(r); setForm({ ...BLANK, ...r }); setShowForm(true); };
  const openReports = reports.filter(r => r.status === "Open" || r.status === "Under Review");

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Incident Reports</h1>
          <p className="text-muted-foreground text-sm mt-1">Log accidents, injuries, violations & near-misses</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => { setEditing(null); setForm(BLANK); setShowForm(true); }}><Plus className="w-4 h-4" /> New Report</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[{ label: "Open", value: reports.filter(r => r.status === "Open").length, color: "text-red-600" },
          { label: "Under Review", value: reports.filter(r => r.status === "Under Review").length, color: "text-amber-600" },
          { label: "Resolved", value: reports.filter(r => r.status === "Resolved").length, color: "text-green-600" },
          { label: "Total", value: reports.length, color: "text-foreground" }
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-card border border-border rounded-2xl p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-2xl font-bold font-display mt-1 ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {isLoading ? <div className="h-32 bg-muted rounded-2xl animate-pulse" /> : reports.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <AlertTriangle className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
          <p className="font-heading font-semibold">No incident reports</p>
          <p className="text-muted-foreground text-sm mt-1">That's a good sign! Log one if needed.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map(r => {
            const StatusIcon = STATUS_ICONS[r.status] || Clock;
            return (
              <div key={r.id} className="bg-card border border-border rounded-2xl p-4 cursor-pointer hover:bg-muted/20 transition-colors" onClick={() => setViewing(r)}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 p-1.5 rounded-lg ${r.severity === "Critical" || r.severity === "Serious" ? "bg-red-100" : "bg-amber-100"}`}>
                      <AlertTriangle className={`w-4 h-4 ${r.severity === "Critical" || r.severity === "Serious" ? "text-red-500" : "text-amber-500"}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm text-foreground">{r.type}</p>
                        <Badge className={`text-xs ${SEV_COLORS[r.severity]}`}>{r.severity}</Badge>
                        <Badge variant="outline" className="text-xs">{r.status}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{r.date} {r.time} {r.location ? `· ${r.location}` : ""} {r.reported_by ? `· Reported by ${r.reported_by}` : ""}</p>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{r.description}</p>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove.mutate(r.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* View dialog */}
      <Dialog open={!!viewing} onOpenChange={() => setViewing(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{viewing?.type}</DialogTitle>
            <div className="flex gap-2 mt-1">
              <Badge className={`text-xs ${SEV_COLORS[viewing?.severity]}`}>{viewing?.severity}</Badge>
              <Badge variant="outline" className="text-xs">{viewing?.status}</Badge>
            </div>
          </DialogHeader>
          {viewing && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-muted rounded-xl p-3"><p className="text-xs text-muted-foreground">Date & Time</p><p className="font-medium">{viewing.date} {viewing.time}</p></div>
                <div className="bg-muted rounded-xl p-3"><p className="text-xs text-muted-foreground">Location</p><p className="font-medium">{viewing.location || "—"}</p></div>
              </div>
              {viewing.description && <div><p className="text-xs font-medium text-muted-foreground mb-1">Description</p><p className="bg-muted rounded-xl p-3">{viewing.description}</p></div>}
              {viewing.immediate_action && <div><p className="text-xs font-medium text-muted-foreground mb-1">Immediate Action Taken</p><p className="bg-muted rounded-xl p-3">{viewing.immediate_action}</p></div>}
              {viewing.involved_parties && <p className="text-xs text-muted-foreground">Involved: {viewing.involved_parties}</p>}
              {viewing.witnesses && <p className="text-xs text-muted-foreground">Witnesses: {viewing.witnesses}</p>}
              {viewing.follow_up_notes && <div><p className="text-xs font-medium text-muted-foreground mb-1">Follow-up Notes</p><p className="bg-muted rounded-xl p-3">{viewing.follow_up_notes}</p></div>}
              <Button className="w-full rounded-xl" onClick={() => { setViewing(null); openEdit(viewing); }}>Edit Report</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-xl">{editing ? "Edit Report" : "New Incident Report"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Date</Label><Input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Time</Label><Input type="time" value={form.time} onChange={e => setForm(p => ({ ...p, time: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Type *</Label>
                <Select value={form.type} onValueChange={v => setForm(p => ({ ...p, type: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Severity</Label>
                <Select value={form.severity} onValueChange={v => setForm(p => ({ ...p, severity: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{SEVERITIES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Location</Label><Input value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Reported By *</Label><Input value={form.reported_by} onChange={e => setForm(p => ({ ...p, reported_by: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div className="col-span-2"><Label className="text-xs">Involved Parties</Label><Input value={form.involved_parties} onChange={e => setForm(p => ({ ...p, involved_parties: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div className="col-span-2"><Label className="text-xs">Description *</Label>
                <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} className="w-full mt-1 rounded-xl border border-input bg-transparent px-3 py-2 text-sm resize-none h-20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" />
              </div>
              <div className="col-span-2"><Label className="text-xs">Immediate Action Taken</Label>
                <textarea value={form.immediate_action} onChange={e => setForm(p => ({ ...p, immediate_action: e.target.value }))} className="w-full mt-1 rounded-xl border border-input bg-transparent px-3 py-2 text-sm resize-none h-16 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" />
              </div>
              <div><Label className="text-xs">Status</Label>
                <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Witnesses</Label><Input value={form.witnesses} onChange={e => setForm(p => ({ ...p, witnesses: e.target.value }))} className="rounded-xl mt-1" /></div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button className="rounded-xl" onClick={() => save.mutate(form)} disabled={!form.description || !form.reported_by || save.isPending}>Save Report</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}