import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { FileText, Plus, CheckCircle2, Clock, AlertCircle, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const STATUS_STYLES = {
  "Pending": "bg-yellow-100 text-yellow-700",
  "Submitted": "bg-blue-100 text-blue-700",
  "Approved": "bg-green-100 text-green-700",
  "Needs Revision": "bg-red-100 text-red-700",
};

const FORM_TYPES = ["W-4 Federal", "State Income Tax", "Local Tax", "I-9", "Direct Deposit", "Other"];
const FILING_STATUSES = ["Single", "Married Filing Jointly", "Married Filing Separately", "Head of Household", "Qualifying Widow(er)"];
const EMPTY = { employee_name: "", venue_name: "", form_type: "W-4 Federal", status: "Pending", filing_status: "Single", allowances: 0, additional_withholding: 0, exempt: false, state: "", locality: "", notes: "" };

export default function TaxForms() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("All");

  const { data: taxForms = [], isLoading } = useQuery({
    queryKey: ["tax-forms"],
    queryFn: () => base44.entities.TaxForm.list("-created_date"),
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: () => base44.entities.Employee.list(),
  });

  const { data: venues = [] } = useQuery({
    queryKey: ["venues"],
    queryFn: () => base44.entities.Venue.list(),
  });

  const save = useMutation({
    mutationFn: (d) => editing ? base44.entities.TaxForm.update(editing, d) : base44.entities.TaxForm.create({ ...d, submitted_date: new Date().toISOString().split("T")[0] }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["tax-forms"] }); setOpen(false); setEditing(null); setForm(EMPTY); },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => base44.entities.TaxForm.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tax-forms"] }),
  });

  const openEdit = (tf) => { setForm(tf); setEditing(tf.id); setOpen(true); };

  const filtered = filter === "All" ? taxForms : taxForms.filter(f => f.status === filter);

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Tax Forms</h1>
          <p className="text-muted-foreground mt-1">W-4, state, and local tax form management</p>
        </div>
        <Button onClick={() => { setForm(EMPTY); setEditing(null); setOpen(true); }} className="gap-2">
          <Plus className="w-4 h-4" /> New Form
        </Button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 bg-muted rounded-xl p-1 w-fit">
        {["All", "Pending", "Submitted", "Approved", "Needs Revision"].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${filter === s ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}>{s}</button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
          <p className="font-medium text-muted-foreground">No tax forms found.</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Employee</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Form Type</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Filing Status</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Venue</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(tf => (
                <tr key={tf.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium text-foreground">{tf.employee_name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{tf.form_type}</td>
                  <td className="px-4 py-3 text-muted-foreground">{tf.filing_status || "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{tf.venue_name || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_STYLES[tf.status] || "bg-muted text-muted-foreground"}`}>{tf.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(tf)}>Edit</Button>
                      {tf.status === "Pending" && (
                        <Button variant="outline" size="sm" onClick={() => updateStatus.mutate({ id: tf.id, status: "Submitted" })}>Submit</Button>
                      )}
                      {tf.status === "Submitted" && (
                        <Button variant="outline" size="sm" onClick={() => updateStatus.mutate({ id: tf.id, status: "Approved" })}>Approve</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Tax Form" : "New Tax Form"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Select value={form.employee_name} onValueChange={v => setForm(f => ({ ...f, employee_name: v }))}>
              <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
              <SelectContent>
                {employees.map(e => <SelectItem key={e.id} value={e.full_name}>{e.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
            {!form.employee_name && <Input placeholder="Or type employee name" value={form.employee_name} onChange={e => setForm(f => ({ ...f, employee_name: e.target.value }))} />}
            <Select value={form.form_type} onValueChange={v => setForm(f => ({ ...f, form_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{FORM_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={form.filing_status} onValueChange={v => setForm(f => ({ ...f, filing_status: v }))}>
              <SelectTrigger><SelectValue placeholder="Filing status" /></SelectTrigger>
              <SelectContent>{FILING_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
            <div className="grid grid-cols-2 gap-2">
              <Input type="number" placeholder="Allowances" value={form.allowances} onChange={e => setForm(f => ({ ...f, allowances: Number(e.target.value) }))} />
              <Input type="number" placeholder="Additional withholding $" value={form.additional_withholding} onChange={e => setForm(f => ({ ...f, additional_withholding: Number(e.target.value) }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder="State" value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} />
              <Input placeholder="Locality (if applicable)" value={form.locality} onChange={e => setForm(f => ({ ...f, locality: e.target.value }))} />
            </div>
            <Select value={form.venue_name} onValueChange={v => setForm(f => ({ ...f, venue_name: v }))}>
              <SelectTrigger><SelectValue placeholder="Venue" /></SelectTrigger>
              <SelectContent>{venues.map(v => <SelectItem key={v.id} value={v.name}>{v.name}</SelectItem>)}</SelectContent>
            </Select>
            <Textarea placeholder="Notes" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
            <Button onClick={() => save.mutate(form)} disabled={!form.employee_name || save.isPending} className="w-full">
              {save.isPending ? "Saving..." : editing ? "Save Changes" : "Create Form"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}