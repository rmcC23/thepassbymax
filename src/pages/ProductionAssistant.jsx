import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Plus, Sparkles, Loader2, ClipboardList, Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

const MEAL_TYPES = ["Breakfast", "Lunch", "Dinner", "Banquet", "Buffet", "A La Carte"];
const STATUS_COLORS = { Draft: "secondary", Active: "default", Completed: "outline" };

export default function ProductionAssistant() {
  const [showCreate, setShowCreate] = useState(false);
  const [showView, setShowView] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [form, setForm] = useState({ name: "", guest_count: "50", meal_type: "Dinner", event_date: "", menu_description: "", dietary_notes: "" });
  const [generatedItems, setGeneratedItems] = useState("");
  const queryClient = useQueryClient();

  const { data: lists = [], isLoading } = useQuery({
    queryKey: ["prep-lists"],
    queryFn: () => base44.entities.PrepList.list("-created_date", 50),
  });

  const { data: recipes = [] } = useQuery({
    queryKey: ["recipes"],
    queryFn: () => base44.entities.Recipe.list("-created_date", 100),
  });

  const createList = useMutation({
    mutationFn: (data) => base44.entities.PrepList.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["prep-lists"] }); setShowCreate(false); },
  });

  const updateList = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PrepList.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["prep-lists"] }),
  });

  const deleteList = useMutation({
    mutationFn: (id) => base44.entities.PrepList.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["prep-lists"] }),
  });

  const generatePrepList = async () => {
    setGenerating(true);
    const recipeContext = recipes.slice(0, 20).map(r => `${r.title} (${r.servings} servings, ingredients: ${r.ingredients_list?.split("\n").slice(0, 5).join(", ")})`).join("\n");

    const prompt = `You are a professional sous chef building a detailed prep list.

Event: ${form.name || "Service"}
Guest Count: ${form.guest_count}
Meal Type: ${form.meal_type}
Menu/Dishes: ${form.menu_description || "Standard service menu"}
Dietary Notes: ${form.dietary_notes || "None"}
Available recipes: ${recipeContext}

Create a detailed, professional prep list scaled for ${form.guest_count} guests. Include:
- Each prep task with exact scaled quantities
- Time estimates for each task
- Priority order (what to do first)
- Station assignments (cold prep, hot line, pastry, etc.)
- Batch cooking instructions
- Temperature and timing notes

Format as a clear, organized prep list a cook can follow during their prep shift.`;

    const result = await base44.integrations.Core.InvokeLLM({ prompt });
    setGeneratedItems(result);
    setGenerating(false);
  };

  const handleSave = (e) => {
    e.preventDefault();
    createList.mutate({ name: form.name, guest_count: Number(form.guest_count), meal_type: form.meal_type, event_date: form.event_date, items: generatedItems, notes: form.dietary_notes, status: "Active" });
  };

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Production Assistant</h1>
          <p className="text-muted-foreground text-sm mt-1">AI-powered prep lists scaled to your guest count</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4" /> New Prep List
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
      ) : lists.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-16 text-center">
          <ClipboardList className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="font-heading font-semibold text-foreground mb-2">No prep lists yet</p>
          <Button className="rounded-xl gap-2 mt-3" onClick={() => setShowCreate(true)}><Plus className="w-4 h-4" /> Generate First Prep List</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {lists.map((list) => (
            <div key={list.id} className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-3 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display font-bold text-foreground">{list.name}</h3>
                  <div className="flex gap-2 mt-1.5">
                    <Badge variant="secondary" className="text-xs">{list.guest_count} guests</Badge>
                    {list.meal_type && <Badge variant="outline" className="text-xs">{list.meal_type}</Badge>}
                  </div>
                </div>
                <Badge variant={STATUS_COLORS[list.status] || "secondary"} className="text-xs">{list.status}</Badge>
              </div>
              {list.event_date && <p className="text-xs text-muted-foreground">📅 {list.event_date}</p>}
              <div className="flex gap-2 mt-auto pt-2">
                <Button variant="outline" size="sm" className="rounded-xl flex-1" onClick={() => setShowView(list)}>View List</Button>
                <Button variant="outline" size="sm" className="rounded-xl" onClick={() => updateList.mutate({ id: list.id, data: { status: "Completed" } })}>
                  <Check className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:text-destructive" onClick={() => deleteList.mutate(list.id)}><Trash2 className="w-4 h-4" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-xl">Generate Prep List</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Event/Service Name *</Label><Input required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className="rounded-xl mt-1" placeholder="Saturday Dinner Service" /></div>
              <div><Label>Guest Count</Label><Input type="number" value={form.guest_count} onChange={(e) => setForm({...form, guest_count: e.target.value})} className="rounded-xl mt-1" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Meal Type</Label>
                <Select value={form.meal_type} onValueChange={(v) => setForm({...form, meal_type: v})}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{MEAL_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Event Date</Label><Input type="date" value={form.event_date} onChange={(e) => setForm({...form, event_date: e.target.value})} className="rounded-xl mt-1" /></div>
            </div>
            <div><Label>Menu / Dishes Being Served</Label><Textarea value={form.menu_description} onChange={(e) => setForm({...form, menu_description: e.target.value})} className="rounded-xl mt-1" rows={3} placeholder="List the dishes you're serving..." /></div>
            <div><Label>Dietary / Special Notes</Label><Input value={form.dietary_notes} onChange={(e) => setForm({...form, dietary_notes: e.target.value})} className="rounded-xl mt-1" placeholder="Allergens, dietary restrictions..." /></div>
            <Button type="button" className="w-full rounded-xl gap-2 h-11" onClick={generatePrepList} disabled={generating}>
              {generating ? <><Loader2 className="w-4 h-4 animate-spin" /> Building prep list...</> : <><Sparkles className="w-4 h-4" /> Generate Prep List with AI</>}
            </Button>
            {generatedItems && (
              <div>
                <Label>Generated Prep List (editable)</Label>
                <Textarea value={generatedItems} onChange={(e) => setGeneratedItems(e.target.value)} className="rounded-xl mt-1 font-mono text-sm" rows={14} />
              </div>
            )}
            {generatedItems && (
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" className="rounded-xl" onClick={() => setShowCreate(false)}>Cancel</Button>
                <Button type="submit" className="rounded-xl" disabled={createList.isPending}>Save Prep List</Button>
              </div>
            )}
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!showView} onOpenChange={() => setShowView(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{showView?.name}</DialogTitle>
            <div className="flex gap-2 mt-1"><Badge variant="secondary">{showView?.guest_count} guests</Badge><Badge variant="outline">{showView?.meal_type}</Badge></div>
          </DialogHeader>
          <pre className="whitespace-pre-wrap text-sm text-foreground font-body leading-relaxed">{showView?.items}</pre>
        </DialogContent>
      </Dialog>
    </div>
  );
}