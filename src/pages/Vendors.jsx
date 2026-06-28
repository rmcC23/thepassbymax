import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Plus, Pencil, Trash2, Phone, Mail, Globe, Building } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const CATEGORIES = ["Food", "Beverage", "Liquor", "Supplies", "Equipment", "Linen", "Cleaning", "Technology", "Other"];
const PAYMENT_TERMS = ["Net 7", "Net 14", "Net 30", "Net 60", "COD", "Credit Card", "Other"];
const CAT_COLORS = { Food: "bg-green-100 text-green-700", Beverage: "bg-blue-100 text-blue-700", Liquor: "bg-purple-100 text-purple-700", Supplies: "bg-amber-100 text-amber-700", Equipment: "bg-gray-100 text-gray-700" };

const BLANK = { name: "", category: "Food", contact_name: "", phone: "", email: "", website: "", address: "", payment_terms: "Net 30", lead_time_days: "", order_days: "", account_number: "", notes: "", is_active: true };

export default function Vendors() {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [search, setSearch] = useState("");
  const qc = useQueryClient();

  const { data: vendors = [], isLoading } = useQuery({ queryKey: ["vendors"], queryFn: () => base44.entities.Vendor.list("name", 500) });
  const save = useMutation({
    mutationFn: (d) => editing ? base44.entities.Vendor.update(editing.id, d) : base44.entities.Vendor.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vendors"] }); setShowForm(false); setEditing(null); setForm(BLANK); toast.success(editing ? "Vendor updated!" : "Vendor added!"); }
  });
  const remove = useMutation({ mutationFn: (id) => base44.entities.Vendor.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["vendors"] }) });

  const openEdit = (v) => { setEditing(v); setForm({ ...BLANK, ...v }); setShowForm(true); };
  const filtered = vendors.filter(v => v.name?.toLowerCase().includes(search.toLowerCase()) || v.contact_name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Vendor Directory</h1>
          <p className="text-muted-foreground text-sm mt-1">All suppliers, contacts & payment terms in one place</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => { setEditing(null); setForm(BLANK); setShowForm(true); }}><Plus className="w-4 h-4" /> Add Vendor</Button>
      </div>

      <Input placeholder="Search vendors..." value={search} onChange={e => setSearch(e.target.value)} className="rounded-xl max-w-sm" />

      {isLoading ? <div className="h-32 bg-muted rounded-2xl animate-pulse" /> : filtered.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <Building className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
          <p className="font-heading font-semibold text-foreground">{vendors.length === 0 ? "No vendors yet" : "No results"}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(v => (
            <div key={v.id} className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-foreground">{v.name}</h3>
                    <Badge className={`text-xs ${CAT_COLORS[v.category] || "bg-muted text-muted-foreground"}`}>{v.category}</Badge>
                    {!v.is_active && <Badge className="bg-red-100 text-red-600 text-xs">Inactive</Badge>}
                  </div>
                  {v.contact_name && <p className="text-sm text-muted-foreground">{v.contact_name}</p>}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(v)}><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove.mutate(v.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
                {v.phone && <div className="flex items-center gap-1"><Phone className="w-3 h-3" />{v.phone}</div>}
                {v.email && <div className="flex items-center gap-1"><Mail className="w-3 h-3" />{v.email}</div>}
                {v.website && <div className="flex items-center gap-1"><Globe className="w-3 h-3" />{v.website}</div>}
                {v.payment_terms && <div className="text-foreground font-medium">{v.payment_terms}</div>}
                {v.lead_time_days && <div>Lead time: {v.lead_time_days}d</div>}
                {v.order_days && <div>Order days: {v.order_days}</div>}
              </div>
              {v.notes && <p className="text-xs text-muted-foreground border-t border-border pt-2">{v.notes}</p>}
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-xl">{editing ? "Edit Vendor" : "Add Vendor"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Label className="text-xs">Vendor Name *</Label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Category</Label>
                <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Payment Terms</Label>
                <Select value={form.payment_terms} onValueChange={v => setForm(p => ({ ...p, payment_terms: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{PAYMENT_TERMS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Contact Name</Label><Input value={form.contact_name} onChange={e => setForm(p => ({ ...p, contact_name: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Phone</Label><Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Email</Label><Input value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Website</Label><Input value={form.website} onChange={e => setForm(p => ({ ...p, website: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Lead Time (days)</Label><Input type="number" value={form.lead_time_days} onChange={e => setForm(p => ({ ...p, lead_time_days: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Order Days</Label><Input placeholder="Mon, Wed, Fri" value={form.order_days} onChange={e => setForm(p => ({ ...p, order_days: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div className="col-span-2"><Label className="text-xs">Account #</Label><Input value={form.account_number} onChange={e => setForm(p => ({ ...p, account_number: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div className="col-span-2"><Label className="text-xs">Notes</Label><Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} className="rounded-xl mt-1" /></div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button className="rounded-xl" onClick={() => save.mutate(form)} disabled={!form.name || save.isPending}>Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}