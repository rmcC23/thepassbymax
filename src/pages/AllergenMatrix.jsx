import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Plus, Pencil, Trash2, AlertTriangle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const ALLERGENS = [
  { key: "gluten", label: "Gluten" }, { key: "dairy", label: "Dairy" }, { key: "eggs", label: "Eggs" },
  { key: "peanuts", label: "Peanuts" }, { key: "tree_nuts", label: "Tree Nuts" }, { key: "soy", label: "Soy" },
  { key: "fish", label: "Fish" }, { key: "shellfish", label: "Shellfish" }, { key: "sesame", label: "Sesame" },
  { key: "sulfites", label: "Sulfites" }
];
const DIET_FLAGS = [
  { key: "is_vegan", label: "Vegan" }, { key: "is_vegetarian", label: "Vegetarian" },
  { key: "is_gluten_free", label: "GF" }
];
const BLANK = { dish_name: "", menu_section: "", gluten: false, dairy: false, eggs: false, peanuts: false, tree_nuts: false, soy: false, fish: false, shellfish: false, sesame: false, mustard: false, sulfites: false, is_vegan: false, is_vegetarian: false, is_gluten_free: false, can_modify: false, modification_notes: "", notes: "" };

export default function AllergenMatrixPage() {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [search, setSearch] = useState("");
  const qc = useQueryClient();

  const { data: items = [], isLoading } = useQuery({ queryKey: ["allergens"], queryFn: () => base44.entities.AllergenMatrix.list("menu_section", 500) });
  const save = useMutation({
    mutationFn: (d) => editing ? base44.entities.AllergenMatrix.update(editing.id, d) : base44.entities.AllergenMatrix.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["allergens"] }); setShowForm(false); setEditing(null); setForm(BLANK); toast.success("Saved!"); }
  });
  const remove = useMutation({ mutationFn: (id) => base44.entities.AllergenMatrix.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["allergens"] }) });

  const openEdit = (i) => { setEditing(i); setForm({ ...BLANK, ...i }); setShowForm(true); };
  const filtered = items.filter(i => i.dish_name?.toLowerCase().includes(search.toLowerCase()) || i.menu_section?.toLowerCase().includes(search.toLowerCase()));

  // Group by section
  const sections = filtered.reduce((acc, i) => {
    const s = i.menu_section || "Other";
    if (!acc[s]) acc[s] = [];
    acc[s].push(i);
    return acc;
  }, {});

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Allergen Matrix</h1>
          <p className="text-muted-foreground text-sm mt-1">Track allergens and dietary info for every dish</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => { setEditing(null); setForm(BLANK); setShowForm(true); }}><Plus className="w-4 h-4" /> Add Dish</Button>
      </div>

      <Input placeholder="Search dishes..." value={search} onChange={e => setSearch(e.target.value)} className="rounded-xl max-w-sm" />

      {isLoading ? <div className="h-32 bg-muted rounded-2xl animate-pulse" /> : items.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <AlertTriangle className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
          <p className="font-heading font-semibold">No dishes added yet</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(sections).map(([section, dishes]) => (
            <div key={section} className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 bg-muted/40 border-b border-border">
                <h3 className="font-semibold text-foreground">{section}</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/20">
                    <tr>
                      <th className="text-left px-4 py-2 font-medium text-muted-foreground sticky left-0 bg-muted/20">Dish</th>
                      {ALLERGENS.map(a => <th key={a.key} className="px-2 py-2 font-medium text-muted-foreground text-center">{a.label}</th>)}
                      <th className="px-2 py-2 font-medium text-muted-foreground text-center">VG</th>
                      <th className="px-2 py-2 font-medium text-muted-foreground text-center">V</th>
                      <th className="px-2 py-2 font-medium text-muted-foreground text-center">GF</th>
                      <th className="w-16" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {dishes.map(dish => (
                      <tr key={dish.id} className="hover:bg-muted/20">
                        <td className="px-4 py-2.5 font-medium text-foreground whitespace-nowrap sticky left-0 bg-card">{dish.dish_name}</td>
                        {ALLERGENS.map(a => (
                          <td key={a.key} className="px-2 py-2.5 text-center">
                            {dish[a.key] ? <span className="w-4 h-4 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto text-xs font-bold">!</span> : <span className="text-muted-foreground/30">—</span>}
                          </td>
                        ))}
                        <td className="px-2 py-2.5 text-center">{dish.is_vegan ? <Check className="w-3.5 h-3.5 text-green-500 mx-auto" /> : <span className="text-muted-foreground/30">—</span>}</td>
                        <td className="px-2 py-2.5 text-center">{dish.is_vegetarian ? <Check className="w-3.5 h-3.5 text-green-500 mx-auto" /> : <span className="text-muted-foreground/30">—</span>}</td>
                        <td className="px-2 py-2.5 text-center">{dish.is_gluten_free ? <Check className="w-3.5 h-3.5 text-green-500 mx-auto" /> : <span className="text-muted-foreground/30">—</span>}</td>
                        <td className="px-2 py-2.5">
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openEdit(dish)}><Pencil className="w-3 h-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => remove.mutate(dish.id)}><Trash2 className="w-3 h-3" /></Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-xl">{editing ? "Edit Dish" : "Add Dish"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Dish Name *</Label><Input value={form.dish_name} onChange={e => setForm(p => ({ ...p, dish_name: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Menu Section</Label><Input placeholder="e.g. Appetizers" value={form.menu_section} onChange={e => setForm(p => ({ ...p, menu_section: e.target.value }))} className="rounded-xl mt-1" /></div>
            </div>
            <div>
              <Label className="text-xs mb-2 block">Allergens Present</Label>
              <div className="grid grid-cols-3 gap-2">
                {ALLERGENS.map(a => (
                  <label key={a.key} className={`flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer transition-colors ${form[a.key] ? "border-red-300 bg-red-50" : "border-border hover:bg-muted/50"}`}>
                    <input type="checkbox" checked={!!form[a.key]} onChange={e => setForm(p => ({ ...p, [a.key]: e.target.checked }))} className="rounded" />
                    <span className="text-xs font-medium">{a.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <Label className="text-xs mb-2 block">Dietary Flags</Label>
              <div className="flex gap-2">
                {DIET_FLAGS.map(f => (
                  <label key={f.key} className={`flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer transition-colors ${form[f.key] ? "border-green-300 bg-green-50" : "border-border hover:bg-muted/50"}`}>
                    <input type="checkbox" checked={!!form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.checked }))} className="rounded" />
                    <span className="text-xs font-medium">{f.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="can_modify" checked={!!form.can_modify} onChange={e => setForm(p => ({ ...p, can_modify: e.target.checked }))} className="rounded" />
              <Label htmlFor="can_modify" className="text-xs">Can be modified for allergies</Label>
            </div>
            {form.can_modify && <Input placeholder="Modification notes..." value={form.modification_notes} onChange={e => setForm(p => ({ ...p, modification_notes: e.target.value }))} className="rounded-xl" />}
            <Input placeholder="Notes" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} className="rounded-xl" />
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button className="rounded-xl" onClick={() => save.mutate(form)} disabled={!form.dish_name || save.isPending}>Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}