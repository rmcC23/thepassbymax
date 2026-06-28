import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Building2, Plus, Pencil, Trash2, MapPin, Phone, Mail, User, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const EMPTY = { name: "", address: "", city: "", state: "", zip: "", phone: "", email: "", venue_type: "Restaurant", manager_name: "", is_active: true, allowed_wifi_ip: "", notes: "" };

export default function Venues() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);

  const { data: venues = [], isLoading } = useQuery({
    queryKey: ["venues"],
    queryFn: () => base44.entities.Venue.list("-created_date"),
  });

  const save = useMutation({
    mutationFn: (d) => editing ? base44.entities.Venue.update(editing, d) : base44.entities.Venue.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["venues"] }); setOpen(false); setEditing(null); setForm(EMPTY); },
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.Venue.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["venues"] }),
  });

  const openEdit = (v) => { setForm(v); setEditing(v.id); setOpen(true); };
  const openNew = () => { setForm(EMPTY); setEditing(null); setOpen(true); };

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Venues</h1>
          <p className="text-muted-foreground mt-1">Manage all your business locations</p>
        </div>
        <Button onClick={openNew} className="gap-2"><Plus className="w-4 h-4" /> Add Venue</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
      ) : venues.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <Building2 className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
          <p className="font-medium text-muted-foreground">No venues yet — add your first location.</p>
          <Button onClick={openNew} className="mt-4 gap-2"><Plus className="w-4 h-4" /> Add Venue</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {venues.map(v => (
            <div key={v.id} className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-heading font-semibold text-foreground">{v.name}</h3>
                  <Badge variant="secondary" className="text-xs mt-1">{v.venue_type}</Badge>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(v)}><Pencil className="w-4 h-4" /></Button>
                  <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => remove.mutate(v.id)}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </div>
              <div className="space-y-1.5 text-sm text-muted-foreground">
                {v.address && <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 shrink-0" />{v.address}{v.city ? `, ${v.city}` : ""}{v.state ? `, ${v.state}` : ""}</div>}
                {v.phone && <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 shrink-0" />{v.phone}</div>}
                {v.email && <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 shrink-0" />{v.email}</div>}
                {v.manager_name && <div className="flex items-center gap-2"><User className="w-3.5 h-3.5 shrink-0" />{v.manager_name}</div>}
                {v.allowed_wifi_ip && <div className="flex items-center gap-2"><Wifi className="w-3.5 h-3.5 shrink-0 text-green-400" />WiFi IP: {v.allowed_wifi_ip}</div>}
              </div>
              <div className={`text-xs font-medium px-2 py-0.5 rounded-full inline-block ${v.is_active ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>
                {v.is_active ? "Active" : "Inactive"}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Venue" : "Add Venue"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Venue name*" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            <Select value={form.venue_type} onValueChange={v => setForm(f => ({ ...f, venue_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["Restaurant","Bar","Cafe","Food Truck","Catering","Hotel","Event Venue","Other"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input placeholder="Address" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder="City" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
              <Input placeholder="State" value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} />
              <Input placeholder="ZIP" value={form.zip} onChange={e => setForm(f => ({ ...f, zip: e.target.value }))} />
            </div>
            <Input placeholder="Phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            <Input placeholder="Email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            <Input placeholder="Manager name" value={form.manager_name} onChange={e => setForm(f => ({ ...f, manager_name: e.target.value }))} />
            <div>
              <Input placeholder="Business WiFi IP (for clock-in)" value={form.allowed_wifi_ip || ""} onChange={e => setForm(f => ({ ...f, allowed_wifi_ip: e.target.value }))} />
              <p className="text-xs text-muted-foreground mt-1">Employees must be on this IP to clock in. Leave blank to disable the restriction.</p>
            </div>
            <Button onClick={() => save.mutate(form)} disabled={!form.name || save.isPending} className="w-full">
              {save.isPending ? "Saving..." : editing ? "Save Changes" : "Add Venue"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}