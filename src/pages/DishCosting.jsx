import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Sparkles, Plus, Trash2, ChevronDown, ChevronUp, ClipboardList, DollarSign, X } from "lucide-react";
import ReactMarkdown from "react-markdown";

const EMPTY_INGREDIENT = { name: "", quantity: "", unit: "", unit_cost: "" };

function CostBreakdown({ dish, onDelete }) {
  const [open, setOpen] = useState(false);
  const [showPrep, setShowPrep] = useState(false);
  const costPct = dish.food_cost_pct || 0;
  const pctColor = costPct > 35 ? "text-red-500" : costPct > 28 ? "text-amber-500" : "text-green-600";

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors" onClick={() => setOpen(o => !o)}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-foreground">{dish.dish_name}</p>
            <p className="text-xs text-muted-foreground">{dish.category} &middot; {dish.servings || 1} serving{dish.servings !== 1 ? "s" : ""}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-foreground">${(dish.cost_per_serving || 0).toFixed(2)}<span className="text-xs font-normal text-muted-foreground"> /serving</span></p>
            <p className={`text-xs font-semibold ${pctColor}`}>Food cost: {costPct.toFixed(1)}%</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={(e) => { e.stopPropagation(); onDelete(dish.id); }} className="text-muted-foreground hover:text-destructive p-1">
              <Trash2 className="w-4 h-4" />
            </button>
            {open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </div>
        </div>
      </div>

      {open && (
        <div className="border-t border-border p-5 space-y-4">
          {/* Quick stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Total Cost", value: `$${(dish.total_cost || 0).toFixed(2)}` },
              { label: "Cost / Serving", value: `$${(dish.cost_per_serving || 0).toFixed(2)}` },
              { label: "Suggested Price", value: `$${(dish.suggested_price || 0).toFixed(2)}` },
              { label: "Food Cost %", value: `${(dish.food_cost_pct || 0).toFixed(1)}%`, color: pctColor },
            ].map(s => (
              <div key={s.label} className="bg-muted/50 rounded-xl p-3">
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className={`text-lg font-bold ${s.color || "text-foreground"}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* AI Breakdown */}
          {dish.ai_breakdown && (
            <div className="space-y-2">
              <p className="text-sm font-semibold flex items-center gap-2"><Sparkles className="w-4 h-4 text-primary" />AI Cost Analysis</p>
              <div className="bg-muted/40 rounded-xl p-4 prose prose-sm prose-slate max-w-none text-sm">
                <ReactMarkdown>{dish.ai_breakdown}</ReactMarkdown>
              </div>
            </div>
          )}

          {/* Prep List toggle */}
          {dish.ai_prep_list && (
            <div className="space-y-2">
              <button className="text-sm font-semibold flex items-center gap-2 text-primary hover:underline" onClick={() => setShowPrep(p => !p)}>
                <ClipboardList className="w-4 h-4" />{showPrep ? "Hide" : "Show"} AI Prep List
              </button>
              {showPrep && (
                <div className="bg-muted/40 rounded-xl p-4 prose prose-sm prose-slate max-w-none text-sm">
                  <ReactMarkdown>{dish.ai_prep_list}</ReactMarkdown>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function DishCosting() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [form, setForm] = useState({ dish_name: "", category: "Main Course", servings: 1, notes: "" });
  const [ingredients, setIngredients] = useState([{ ...EMPTY_INGREDIENT }]);

  const { data: dishes = [], isLoading } = useQuery({
    queryKey: ["dish-costings"],
    queryFn: () => base44.entities.DishCosting.list("-created_date"),
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.DishCosting.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["dish-costings"] }),
  });

  const addIngredient = () => setIngredients(i => [...i, { ...EMPTY_INGREDIENT }]);
  const removeIngredient = (idx) => setIngredients(i => i.filter((_, j) => j !== idx));
  const updateIngredient = (idx, field, val) => setIngredients(i => i.map((ing, j) => j === idx ? { ...ing, [field]: val } : ing));

  const totalCost = ingredients.reduce((a, i) => {
    const qty = parseFloat(i.quantity) || 0;
    const cost = parseFloat(i.unit_cost) || 0;
    return a + qty * cost;
  }, 0);
  const servings = parseInt(form.servings) || 1;
  const costPerServing = totalCost / servings;
  const suggestedPrice = costPerServing / 0.3;
  const foodCostPct = suggestedPrice > 0 ? (costPerServing / suggestedPrice) * 100 : 0;

  const handleGenerate = async () => {
    if (!form.dish_name || ingredients.filter(i => i.name).length === 0) return;
    setGenerating(true);
    const ingredientList = ingredients.filter(i => i.name).map(i => `${i.quantity} ${i.unit} ${i.name} @ $${i.unit_cost}/unit`).join(", ");

    const [breakdown, prepList] = await Promise.all([
      base44.integrations.Core.InvokeLLM({
        prompt: `You are a professional chef and food cost analyst. Analyze this dish cost breakdown:
Dish: ${form.dish_name} (${form.category}), serves ${servings}
Ingredients: ${ingredientList}
Total cost: $${totalCost.toFixed(2)}, Cost per serving: $${costPerServing.toFixed(2)}, Suggested menu price (at 30% food cost): $${suggestedPrice.toFixed(2)}

Provide:
1. A line-by-line ingredient cost breakdown table (ingredient | qty | unit cost | total)
2. Analysis of the food cost percentage and profitability
3. Tips to reduce cost while maintaining quality
4. Notes on any high-cost ingredients and possible substitutions`,
      }),
      base44.integrations.Core.InvokeLLM({
        prompt: `Create a professional kitchen prep list for "${form.dish_name}" (${form.category}, ${servings} servings).
Ingredients used: ${ingredientList}
${form.notes ? `Chef notes: ${form.notes}` : ""}

Format as a detailed prep list with:
1. Mise en place (prep tasks with estimated times)
2. Step-by-step cooking instructions
3. Plating and presentation guidelines
4. Storage and shelf life notes`,
      }),
    ]);

    await base44.entities.DishCosting.create({
      ...form,
      servings,
      ingredients: ingredientList,
      total_cost: totalCost,
      cost_per_serving: costPerServing,
      suggested_price: suggestedPrice,
      food_cost_pct: 30,
      ai_breakdown: breakdown,
      ai_prep_list: prepList,
    });

    qc.invalidateQueries({ queryKey: ["dish-costings"] });
    setGenerating(false);
    setShowForm(false);
    setForm({ dish_name: "", category: "Main Course", servings: 1, notes: "" });
    setIngredients([{ ...EMPTY_INGREDIENT }]);
  };

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Dish Costing</h1>
          <p className="text-muted-foreground mt-1">Cost out dishes and get AI-powered prep lists</p>
        </div>
        <Button className="gap-2 rounded-xl" onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4" /> Cost a Dish
        </Button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-semibold text-lg">New Dish</h2>
            <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring col-span-1 sm:col-span-1" placeholder="Dish Name" value={form.dish_name} onChange={e => setForm(f => ({ ...f, dish_name: e.target.value }))} />
            <select className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              {["Appetizer","Main Course","Dessert","Soup","Salad","Side Dish","Beverage","Other"].map(c => <option key={c}>{c}</option>)}
            </select>
            <input type="number" min="1" className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Servings" value={form.servings} onChange={e => setForm(f => ({ ...f, servings: e.target.value }))} />
          </div>

          {/* Ingredients */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">Ingredients</p>
            <div className="space-y-2">
              {ingredients.map((ing, idx) => (
                <div key={idx} className="flex gap-2 flex-wrap">
                  <input className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring flex-1 min-w-[140px]" placeholder="Ingredient name" value={ing.name} onChange={e => updateIngredient(idx, "name", e.target.value)} />
                  <input type="number" className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring w-24" placeholder="Qty" value={ing.quantity} onChange={e => updateIngredient(idx, "quantity", e.target.value)} />
                  <input className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring w-20" placeholder="Unit" value={ing.unit} onChange={e => updateIngredient(idx, "unit", e.target.value)} />
                  <input type="number" className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring w-28" placeholder="$ / unit" value={ing.unit_cost} onChange={e => updateIngredient(idx, "unit_cost", e.target.value)} />
                  <button onClick={() => removeIngredient(idx)} className="text-muted-foreground hover:text-destructive p-2"><X className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={addIngredient}>
              <Plus className="w-3.5 h-3.5" /> Add Ingredient
            </Button>
          </div>

          {/* Live cost preview */}
          <div className="grid grid-cols-3 gap-3 bg-muted/40 rounded-xl p-4">
            <div><p className="text-xs text-muted-foreground">Total Cost</p><p className="font-bold">${totalCost.toFixed(2)}</p></div>
            <div><p className="text-xs text-muted-foreground">Per Serving</p><p className="font-bold">${costPerServing.toFixed(2)}</p></div>
            <div><p className="text-xs text-muted-foreground">Suggested Price (30%)</p><p className="font-bold">${suggestedPrice.toFixed(2)}</p></div>
          </div>

          <textarea className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring resize-none" placeholder="Chef notes (optional)" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />

          <div className="flex justify-end gap-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button className="gap-2 rounded-xl" onClick={handleGenerate} disabled={!form.dish_name || generating}>
              <Sparkles className="w-4 h-4" />{generating ? "Generating..." : "Generate AI Breakdown + Prep List"}
            </Button>
          </div>
        </div>
      )}

      {/* Saved dishes */}
      {isLoading ? (
        <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
      ) : dishes.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <DollarSign className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
          <p className="text-muted-foreground">No dishes costed yet. Click "Cost a Dish" to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {dishes.map(d => <CostBreakdown key={d.id} dish={d} onDelete={(id) => remove.mutate(id)} />)}
        </div>
      )}
    </div>
  );
}