import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const CUISINES = ["Italian","French","Mexican","Japanese","Indian","Thai","American","Mediterranean","Chinese","Korean","Other"];
const CATEGORIES = ["Appetizer","Main Course","Dessert","Soup","Salad","Side Dish","Breakfast","Beverage","Snack"];
const DIFFICULTIES = ["Easy","Medium","Hard","Expert"];

const emptyForm = {
  title: "", description: "", cuisine: "", category: "", difficulty: "",
  prep_time_minutes: "", cook_time_minutes: "", servings: "", estimated_cost: "",
  ingredients_list: "", instructions: "", notes: "", image_url: "", tags: [],
};

export default function RecipeFormDialog({ open, onClose, onSave, saving, initialData }) {
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (initialData) {
      setForm({
        ...emptyForm,
        ...initialData,
        prep_time_minutes: initialData.prep_time_minutes ?? "",
        cook_time_minutes: initialData.cook_time_minutes ?? "",
        servings: initialData.servings ?? "",
        estimated_cost: initialData.estimated_cost ?? "",
      });
    } else {
      setForm(emptyForm);
    }
  }, [initialData, open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...form,
      prep_time_minutes: form.prep_time_minutes ? Number(form.prep_time_minutes) : undefined,
      cook_time_minutes: form.cook_time_minutes ? Number(form.cook_time_minutes) : undefined,
      servings: form.servings ? Number(form.servings) : undefined,
      estimated_cost: form.estimated_cost ? Number(form.estimated_cost) : undefined,
    };
    onSave(data);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{initialData ? "Edit Recipe" : "Add New Recipe"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Label>Title *</Label>
              <Input required value={form.title} onChange={(e) => setForm({...form, title: e.target.value})} className="rounded-xl" />
            </div>
            <div className="sm:col-span-2">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} className="rounded-xl" rows={2} />
            </div>
            <div>
              <Label>Cuisine</Label>
              <Select value={form.cuisine} onValueChange={(v) => setForm({...form, cuisine: v})}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{CUISINES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(v) => setForm({...form, category: v})}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Difficulty</Label>
              <Select value={form.difficulty} onValueChange={(v) => setForm({...form, difficulty: v})}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{DIFFICULTIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Servings</Label>
              <Input type="number" value={form.servings} onChange={(e) => setForm({...form, servings: e.target.value})} className="rounded-xl" />
            </div>
            <div>
              <Label>Prep Time (min)</Label>
              <Input type="number" value={form.prep_time_minutes} onChange={(e) => setForm({...form, prep_time_minutes: e.target.value})} className="rounded-xl" />
            </div>
            <div>
              <Label>Cook Time (min)</Label>
              <Input type="number" value={form.cook_time_minutes} onChange={(e) => setForm({...form, cook_time_minutes: e.target.value})} className="rounded-xl" />
            </div>
            <div>
              <Label>Est. Cost ($)</Label>
              <Input type="number" step="0.01" value={form.estimated_cost} onChange={(e) => setForm({...form, estimated_cost: e.target.value})} className="rounded-xl" />
            </div>
            <div>
              <Label>Image URL</Label>
              <Input value={form.image_url} onChange={(e) => setForm({...form, image_url: e.target.value})} className="rounded-xl" placeholder="https://..." />
            </div>
            <div className="sm:col-span-2">
              <Label>Ingredients</Label>
              <Textarea value={form.ingredients_list} onChange={(e) => setForm({...form, ingredients_list: e.target.value})} className="rounded-xl" rows={4} placeholder="One ingredient per line..." />
            </div>
            <div className="sm:col-span-2">
              <Label>Instructions</Label>
              <Textarea value={form.instructions} onChange={(e) => setForm({...form, instructions: e.target.value})} className="rounded-xl" rows={5} placeholder="Step-by-step instructions..." />
            </div>
            <div className="sm:col-span-2">
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({...form, notes: e.target.value})} className="rounded-xl" rows={2} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" className="rounded-xl" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="rounded-xl" disabled={saving}>{saving ? "Saving..." : initialData ? "Update Recipe" : "Add Recipe"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}