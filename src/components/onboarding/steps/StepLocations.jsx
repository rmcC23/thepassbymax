import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Plus, MapPin, Trash2, CheckCircle2 } from "lucide-react";
import StepShell from "../StepShell";
const STEPS = [{ id: "locations", title: "Locations", description: "Add your restaurant locations" }];

const EMPTY = { name: "", address: "", city: "", state: "", phone: "" };

export default function StepLocations({ onComplete }) {
  const step = STEPS.find(s => s.id === "locations");
  const qc = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [adding, setAdding] = useState(false);

  const { data: venues = [] } = useQuery({
    queryKey: ["venues"],
    queryFn: () => base44.entities.Venue.list(),
  });

  const createVenue = useMutation({
    mutationFn: (d) => base44.entities.Venue.create(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["venues"] });
      setForm(EMPTY);
      setAdding(false);
    },
  });

  const deleteVenue = useMutation({
    mutationFn: (id) => base44.entities.Venue.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["venues"] }),
  });

  const f = (key) => (e) => setForm(p => ({ ...p, [key]: e.target.value }));

  const canSave = form.name.trim().length > 0;

  return (
    <StepShell
      step={step}
      title="Add your locations"
      subtitle="Each location gets its own schedules, checklists, and team."
      maxTip="Start with one. You can add more locations any time from Settings."
      onNext={() => onComplete(venues)}
      nextDisabled={venues.length === 0}
      nextLabel={venues.length > 0 ? `Continue with ${venues.length} location${venues.length > 1 ? "s" : ""}` : "Add a location first"}
    >
      <div className="space-y-4">
        {/* Existing venues */}
        {venues.length > 0 && (
          <div className="space-y-2">
            {venues.map(v => (
              <div key={v.id} className="flex items-center gap-3 bg-card border border-emerald-500/30 rounded-xl px-4 py-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{v.name}</p>
                  {v.address && <p className="text-xs text-muted-foreground truncate">{v.address}{v.city ? `, ${v.city}` : ""}</p>}
                </div>
                <Button variant="ghost" size="icon" className="w-7 h-7 text-muted-foreground hover:text-destructive"
                  onClick={() => deleteVenue.mutate(v.id)}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Add form */}
        {adding ? (
          <div className="border border-border rounded-xl p-4 space-y-3 bg-muted/20">
            <Label className="text-sm font-semibold flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />New Location</Label>
            <Input placeholder="Location name *" value={form.name} onChange={f("name")} autoFocus className="text-base" />
            <Input placeholder="Street address" value={form.address} onChange={f("address")} />
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder="City" value={form.city} onChange={f("city")} />
              <Input placeholder="State" value={form.state} onChange={f("state")} />
            </div>
            <Input placeholder="Phone (optional)" value={form.phone} onChange={f("phone")} />
            <div className="flex gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={() => setAdding(false)} className="flex-1">Cancel</Button>
              <Button size="sm" className="flex-1" disabled={!canSave || createVenue.isPending}
                onClick={() => createVenue.mutate(form)}>
                {createVenue.isPending ? "Saving…" : "Add Location"}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="outline" className="w-full gap-2 border-dashed" onClick={() => setAdding(true)}>
            <Plus className="w-4 h-4" /> Add {venues.length > 0 ? "Another" : "a"} Location
          </Button>
        )}
      </div>
    </StepShell>
  );
}