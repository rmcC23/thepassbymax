import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const CATEGORIES = ["Produce","Meat & Poultry","Seafood","Dairy","Grains & Pasta","Spices & Herbs","Oils & Vinegars","Canned Goods","Baking","Condiments","Other"];
const UNITS = ["kg","g","lb","oz","L","ml","cups","pieces","bunches","cans","bottles"];

const emptyForm = { name: "", category: "", quantity: "", unit: "", cost_per_unit: "", supplier: "", low_stock_threshold: "", in_stock: true };

export default function IngredientFormDialog({ open, onClose, onSave, saving, initialData }) {
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (initialData) {
      setForm({
        ...emptyForm,
        ...initialData,
        quantity: initialData.quantity ?? "",
        cost_per_unit: initialData.cost_per_unit ?? "",
        low_stock_threshold: initialData.low_stock_threshold ?? "",
      });
    } else {
      setForm(emptyForm);
    }
  }, [initialData, open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      quantity: form.quantity ? Number(form.quantity) : undefined,
      cost_per_unit: form.cost_per_unit ? Number(form.cost_per_unit) : undefined,
      low_stock_threshold: form.low_stock_threshold ? Number(form.low_stock_threshold) : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{initialData ? "Edit Ingredient" : "Add Ingredient"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Name *</Label>
            <Input required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className="rounded-xl" />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={form.category} onValueChange={(v) => setForm({...form, category: v})}>
              <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Quantity</Label>
              <Input type="number" step="0.01" value={form.quantity} onChange={(e) => setForm({...form, quantity: e.target.value})} className="rounded-xl" />
            </div>
            <div>
              <Label>Unit</Label>
              <Select value={form.unit} onValueChange={(v) => setForm({...form, unit: v})}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Cost per Unit ($)</Label>
              <Input type="number" step="0.01" value={form.cost_per_unit} onChange={(e) => setForm({...form, cost_per_unit: e.target.value})} className="rounded-xl" />
            </div>
            <div>
              <Label>Low Stock Alert</Label>
              <Input type="number" value={form.low_stock_threshold} onChange={(e) => setForm({...form, low_stock_threshold: e.target.value})} className="rounded-xl" placeholder="Minimum qty" />
            </div>
          </div>
          <div>
            <Label>Supplier</Label>
            <Input value={form.supplier} onChange={(e) => setForm({...form, supplier: e.target.value})} className="rounded-xl" />
          </div>
          <div className="flex items-center justify-between">
            <Label>In Stock</Label>
            <Switch checked={form.in_stock} onCheckedChange={(v) => setForm({...form, in_stock: v})} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" className="rounded-xl" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="rounded-xl" disabled={saving}>{saving ? "Saving..." : initialData ? "Update" : "Add Ingredient"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}