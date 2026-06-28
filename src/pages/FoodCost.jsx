import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { DollarSign, TrendingUp, Loader2, Sparkles, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import jsPDF from "jspdf";
import { toast } from "sonner";

export default function FoodCost() {
  const [selectedRecipeId, setSelectedRecipeId] = useState("");
  const [guestCount, setGuestCount] = useState("1");
  const [laborPct, setLaborPct] = useState("30");
  const [targetFoodCostPct, setTargetFoodCostPct] = useState("28");
  const [customIngredients, setCustomIngredients] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const { data: recipes = [] } = useQuery({
    queryKey: ["recipes"],
    queryFn: () => base44.entities.Recipe.list("-created_date", 100),
  });

  const selectedRecipe = recipes.find(r => r.id === selectedRecipeId);

  const analyze = async () => {
    setLoading(true);
    setResult(null);
    const ingredientsText = selectedRecipe?.ingredients_list || customIngredients;
    const prompt = `You are a professional restaurant cost analyst. Analyze the food cost for this recipe:

Recipe: ${selectedRecipe?.title || "Custom Recipe"}
Servings: ${selectedRecipe?.servings || 1}
Guests/Portions needed: ${guestCount}
Ingredients: ${ingredientsText}
${selectedRecipe?.estimated_cost ? `Known total recipe cost: $${selectedRecipe.estimated_cost}` : ""}

Target food cost percentage: ${targetFoodCostPct}%
Labor cost percentage: ${laborPct}%

Provide a detailed cost breakdown including:
1. Estimated ingredient cost per portion
2. Total food cost for ${guestCount} guests
3. Suggested menu price to hit the ${targetFoodCostPct}% food cost target
4. All-in price including labor at ${laborPct}%
5. Recommended menu price with a reasonable profit margin
6. Cost-saving tips specific to this recipe`;

    const res = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          ingredient_cost_per_portion: { type: "number" },
          total_food_cost: { type: "number" },
          suggested_menu_price: { type: "number" },
          all_in_price_with_labor: { type: "number" },
          recommended_menu_price: { type: "number" },
          food_cost_percentage: { type: "number" },
          profit_margin: { type: "number" },
          cost_saving_tips: { type: "array", items: { type: "string" } },
          analysis_notes: { type: "string" },
        }
      }
    });
    setResult(res);
    setLoading(false);
  };

  const exportPDF = () => {
    if (!result || !selectedRecipe) return;
    
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("Food Cost Analysis Report", 20, 20);
    
    doc.setFontSize(14);
    doc.text(selectedRecipe?.title || "Custom Recipe", 20, 30);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${format(new Date(), "MMMM d, yyyy")}`, 20, 38);
    doc.text(`Servings: ${selectedRecipe?.servings || 1} | Guests: ${guestCount}`, 20, 44);
    
    let y = 54;
    doc.setFont("helvetica", "bold");
    doc.text("Cost Analysis Summary", 20, y);
    y += 10;
    
    doc.setFont("helvetica", "normal");
    const summary = [
      [`Ingredient Cost Per Portion:`, `$${result.ingredient_cost_per_portion?.toFixed(2)}`],
      [`Total Food Cost:`, `$${result.total_food_cost?.toFixed(2)} (${guestCount} guests)`],
      [`Suggested Menu Price:`, `$${result.suggested_menu_price?.toFixed(2)}`],
      [`All-In Price (with Labor):`, `$${result.all_in_price_with_labor?.toFixed(2)}`],
      [`Recommended Menu Price:`, `$${result.recommended_menu_price?.toFixed(2)}`],
      [`Food Cost %:`, `${result.food_cost_percentage?.toFixed(1)}%`],
      [`Profit Margin:`, `${result.profit_margin?.toFixed(1)}%`],
    ];
    
    summary.forEach(([label, value]) => {
      doc.text(label, 20, y);
      doc.text(value, 130, y);
      y += 8;
    });
    
    y += 10;
    doc.setFont("helvetica", "bold");
    doc.text("Cost-Saving Tips", 20, y);
    y += 10;
    
    doc.setFont("helvetica", "normal");
    if (result.cost_saving_tips?.length > 0) {
      result.cost_saving_tips.forEach((tip, i) => {
        const splitTip = doc.splitTextToSize(`${i + 1}. ${tip}`, 170);
        doc.text(splitTip, 20, y);
        y += 8 * splitTip.length + 2;
        if (y > 270) { doc.addPage(); y = 20; }
      });
    }
    
    if (result.analysis_notes) {
      y += 5;
      doc.setFont("helvetica", "bold");
      doc.text("Analysis Notes", 20, y);
      y += 10;
      doc.setFont("helvetica", "normal");
      const splitNotes = doc.splitTextToSize(result.analysis_notes, 170);
      doc.text(splitNotes, 20, y);
    }
    
    doc.save(`food-cost-${selectedRecipe?.title?.replace(/\s+/g, '-').toLowerCase() || 'analysis'}.pdf`);
    toast.success("PDF downloaded!");
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Food Cost Calculator</h1>
          <p className="text-muted-foreground text-sm mt-1">Cost out recipes, calculate menu pricing, and maximize profitability</p>
        </div>
        <Button variant="outline" className="rounded-xl gap-2" onClick={exportPDF} disabled={!result}>
          <Download className="w-4 h-4" /> Export PDF
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
          <h2 className="font-heading font-semibold text-foreground">Recipe to Analyze</h2>
          <div>
            <Label>Select a Recipe (optional)</Label>
            <Select value={selectedRecipeId} onValueChange={setSelectedRecipeId}>
              <SelectTrigger className="rounded-xl mt-1"><SelectValue placeholder="Choose from your collection..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="custom">Custom Recipe</SelectItem>
                {recipes.map(r => <SelectItem key={r.id} value={r.id}>{r.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {!selectedRecipeId || selectedRecipeId === "custom" ? (
            <div>
              <Label>Paste Ingredients and Quantities</Label>
              <Textarea value={customIngredients} onChange={(e) => setCustomIngredients(e.target.value)} className="rounded-xl mt-1" rows={5} placeholder="e.g. 2 lbs chicken breast $6.00, 1 cup cream $0.75..." />
            </div>
          ) : (
            <div className="bg-muted rounded-xl p-3 text-sm text-muted-foreground">
              <p className="font-medium text-foreground mb-1">{selectedRecipe?.title}</p>
              <p>{selectedRecipe?.ingredients_list?.split("\n").slice(0, 3).join(", ")}...</p>
              {selectedRecipe?.estimated_cost && <p className="mt-1 text-primary font-medium">Known cost: ${selectedRecipe.estimated_cost}</p>}
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div><Label>Guests</Label><Input type="number" value={guestCount} onChange={(e) => setGuestCount(e.target.value)} className="rounded-xl mt-1" min={1} /></div>
            <div><Label>Food Cost %</Label><Input type="number" value={targetFoodCostPct} onChange={(e) => setTargetFoodCostPct(e.target.value)} className="rounded-xl mt-1" /></div>
            <div><Label>Labor %</Label><Input type="number" value={laborPct} onChange={(e) => setLaborPct(e.target.value)} className="rounded-xl mt-1" /></div>
          </div>
          <Button className="w-full rounded-xl gap-2 h-11" onClick={analyze} disabled={loading || (!selectedRecipeId && !customIngredients)}>
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</> : <><Sparkles className="w-4 h-4" /> Analyze Food Cost</>}
          </Button>
        </div>

        {result ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Cost Per Portion", value: `$${result.ingredient_cost_per_portion?.toFixed(2)}`, sub: "ingredient cost" },
                { label: "Total Food Cost", value: `$${result.total_food_cost?.toFixed(2)}`, sub: `for ${guestCount} guests` },
                { label: "Suggested Menu Price", value: `$${result.suggested_menu_price?.toFixed(2)}`, sub: `at ${targetFoodCostPct}% food cost`, highlight: true },
                { label: "Recommended Price", value: `$${result.recommended_menu_price?.toFixed(2)}`, sub: `${result.profit_margin?.toFixed(0)}% profit margin`, highlight: true },
              ].map(({ label, value, sub, highlight }) => (
                <div key={label} className={`rounded-2xl border p-4 ${highlight ? "bg-primary/5 border-primary/20" : "bg-card border-border"}`}>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className={`text-2xl font-display font-bold mt-1 ${highlight ? "text-primary" : "text-foreground"}`}>{value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
                </div>
              ))}
            </div>
            {result.cost_saving_tips?.length > 0 && (
              <div className="bg-card rounded-2xl border border-border p-4">
                <h3 className="font-heading font-semibold text-foreground mb-3 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-primary" /> Cost-Saving Tips</h3>
                <ul className="space-y-2">
                  {result.cost_saving_tips.map((tip, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex gap-2"><span className="text-primary font-bold shrink-0">{i + 1}.</span>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
            {result.analysis_notes && (
              <div className="bg-muted rounded-xl p-4 text-sm text-muted-foreground">{result.analysis_notes}</div>
            )}
          </div>
        ) : (
          <div className="bg-card rounded-2xl border border-dashed border-border p-12 flex flex-col items-center justify-center text-center">
            <DollarSign className="w-12 h-12 text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground font-medium">Results will appear here</p>
            <p className="text-sm text-muted-foreground/70 mt-1">Select a recipe and run the analysis</p>
          </div>
        )}
      </div>
    </div>
  );
}