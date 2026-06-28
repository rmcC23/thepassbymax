import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StepShell from "../StepShell";

const STEPS = [{ id: "company", title: "Company", description: "Tell us about your restaurant" }];

const CUISINE_TYPES = ["American","Italian","Mexican","Asian Fusion","Japanese","French","Mediterranean","BBQ","Seafood","Farm-to-Table","Fast Casual","Coffee & Cafe","Bar & Grill","Other"];
const SIZES = ["1 location","2–5 locations","6–15 locations","16+ locations"];

export default function StepCompany({ saved, onComplete, onSkip }) {
  const step = STEPS.find(s => s.id === "company");
  const [form, setForm] = useState({
    name: saved?.name || "",
    cuisine_type: saved?.cuisine_type || "",
    size: saved?.size || "1 location",
    owner_name: saved?.owner_name || "",
    phone: saved?.phone || "",
    website: saved?.website || "",
  });

  const f = (key) => (e) => setForm(p => ({ ...p, [key]: typeof e === "string" ? e : e.target.value }));

  const save = useMutation({
    mutationFn: async () => {
      // Persist to localStorage as "company profile" — no dedicated entity needed
      localStorage.setItem("the_pass_company", JSON.stringify(form));
      return form;
    },
    onSuccess: (data) => onComplete(data),
  });

  return (
    <StepShell
      step={step}
      title="Tell us about your restaurant"
      subtitle="This helps Max personalize every recommendation."
      maxTip="You can always update this later. Just fill in the name and move on."
      onNext={() => save.mutate()}
      nextDisabled={!form.name.trim()}
      nextLoading={save.isPending}
    >
      <div className="space-y-4">
        <div>
          <Label>Restaurant Name *</Label>
          <Input className="mt-1 text-base" placeholder="e.g. The Oak Room" value={form.name} onChange={f("name")} autoFocus />
        </div>
        <div>
          <Label>Cuisine Type</Label>
          <Select value={form.cuisine_type} onValueChange={f("cuisine_type")}>
            <SelectTrigger className="mt-1"><SelectValue placeholder="Select…" /></SelectTrigger>
            <SelectContent>
              {CUISINE_TYPES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="bg-muted/40 rounded-xl px-4 py-3 mt-1">
          <p className="text-xs font-semibold text-muted-foreground mb-2">Optional Details</p>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Number of Locations</Label>
                <Select value={form.size} onValueChange={f("size")}>
                  <SelectTrigger className="mt-1 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SIZES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Phone</Label>
                <Input className="mt-1 h-8 text-xs" placeholder="+1 555 000 0000" value={form.phone} onChange={f("phone")} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Website</Label>
              <Input className="mt-1 h-8 text-xs" placeholder="https://yourrestaurant.com" value={form.website} onChange={f("website")} />
            </div>
          </div>
        </div>
      </div>
    </StepShell>
  );
}