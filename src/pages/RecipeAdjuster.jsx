import { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, Sparkles, FileText, X, ChevronDown, ChevronUp, Copy, Check, Save } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

const MAX_BOT = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/4d736148c_IMG_1315.jpeg";

const ADJUSTMENT_OPTIONS = [
  { value: "scale_up", label: "Scale Up (2x, 4x, etc.)" },
  { value: "scale_down", label: "Scale Down (half, etc.)" },
  { value: "dietary", label: "Dietary Modification (vegan, gluten-free, etc.)" },
  { value: "cost_reduce", label: "Reduce Food Cost" },
  { value: "simplify", label: "Simplify for Line Cooks" },
  { value: "enhance", label: "Elevate / Fine Dining" },
  { value: "substitute", label: "Ingredient Substitution" },
  { value: "allergen", label: "Remove Allergen" },
  { value: "seasonal", label: "Make Seasonal" },
  { value: "custom", label: "Custom Instruction" },
];

export default function RecipeAdjuster() {
  const [recipeText, setRecipeText] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState(null);
  const [adjustmentType, setAdjustmentType] = useState("");
  const [customInstruction, setCustomInstruction] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const extracted = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: {
          type: "object",
          properties: {
            recipe_text: { type: "string", description: "Full recipe text including title, ingredients, and instructions" }
          }
        }
      });
      if (extracted.status === "success" && extracted.output?.recipe_text) {
        setRecipeText(extracted.output.recipe_text);
        setUploadedFileName(file.name);
        toast.success("Recipe extracted from file!");
      } else {
        toast.error("Couldn't extract recipe. Try pasting the text directly.");
      }
    } catch (err) {
      toast.error("Upload failed. Try pasting the recipe text instead.");
    } finally {
      setUploading(false);
    }
  };

  const handleAdjust = async () => {
    if (!recipeText.trim()) {
      toast.error("Please enter or upload a recipe first.");
      return;
    }
    if (!adjustmentType) {
      toast.error("Please select how you'd like to adjust the recipe.");
      return;
    }

    const instruction = adjustmentType === "custom"
      ? customInstruction
      : ADJUSTMENT_OPTIONS.find(o => o.value === adjustmentType)?.label;

    setLoading(true);
    setResult(null);

    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `You are Max, a professional AI chef and culinary expert for restaurant kitchens.

A chef has uploaded a recipe and wants you to adjust it. Here is the original recipe:

---
${recipeText}
---

The requested adjustment is: **${instruction}**${adjustmentType === "custom" ? `: ${customInstruction}` : ""}

Please provide:
1. The fully adjusted recipe (title, yield, ingredients with exact quantities, step-by-step instructions)
2. A brief "Max's Notes" section explaining the key changes you made and why
3. Any important tips for the kitchen team

Format it clearly with markdown headers. Be practical and specific — this is for a professional kitchen.`,
        model: "claude_sonnet_4_6"
      });

      setResult(response);
      toast.success("Max has adjusted your recipe!");
    } catch (err) {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied to clipboard!");
  };

  const handleSaveToRecipes = async () => {
    try {
      await base44.entities.Recipe.create({
        title: "Adjusted Recipe (from Max)",
        description: result,
        notes: `Original: ${recipeText.substring(0, 200)}...`,
      });
      toast.success("Saved to Recipe Library!");
    } catch {
      toast.error("Couldn't save. Try again.");
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <img src={MAX_BOT} alt="Max" className="w-14 h-14 rounded-full object-cover border-2 border-primary/40 shadow-lg" />
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Recipe Adjuster</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Upload or paste a recipe — Max will adjust it for you</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Left: Input */}
        <div className="space-y-5">
          {/* Upload Zone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-border hover:border-primary/50 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-card group"
          >
            <input ref={fileInputRef} type="file" accept=".pdf,.txt,.docx,.jpg,.jpeg,.png" className="hidden" onChange={handleFileUpload} />
            {uploading ? (
              <div className="flex flex-col items-center gap-2">
                <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
                <p className="text-sm text-muted-foreground">Extracting recipe...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Upload className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors" />
                <p className="text-sm font-medium text-foreground">Upload Recipe File</p>
                <p className="text-xs text-muted-foreground">PDF, TXT, DOCX, or image — Max will extract it</p>
                {uploadedFileName && (
                  <div className="flex items-center gap-1.5 mt-1 bg-primary/10 px-3 py-1 rounded-full">
                    <FileText className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs text-primary font-medium">{uploadedFileName}</span>
                    <button onClick={(e) => { e.stopPropagation(); setUploadedFileName(null); setRecipeText(""); }} className="ml-1">
                      <X className="w-3 h-3 text-primary/60 hover:text-primary" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="relative flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground uppercase tracking-wider">or paste below</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Paste Area */}
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Recipe Text</Label>
            <Textarea
              placeholder="Paste your recipe here — ingredients, quantities, instructions..."
              value={recipeText}
              onChange={(e) => setRecipeText(e.target.value)}
              className="min-h-[200px] rounded-xl resize-none font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">{recipeText.length} characters</p>
          </div>

          {/* Adjustment Type */}
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">How should Max adjust it?</Label>
            <Select value={adjustmentType} onValueChange={setAdjustmentType}>
              <SelectTrigger className="rounded-xl">
                <SelectValue placeholder="Select adjustment type..." />
              </SelectTrigger>
              <SelectContent>
                {ADJUSTMENT_OPTIONS.map(o => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Custom Instruction */}
          {adjustmentType === "custom" && (
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Custom Instructions for Max</Label>
              <Textarea
                placeholder="e.g. 'Scale to 50 portions, substitute beef with mushrooms, and make it gluten-free...'"
                value={customInstruction}
                onChange={(e) => setCustomInstruction(e.target.value)}
                className="min-h-[100px] rounded-xl resize-none text-sm"
              />
            </div>
          )}

          <Button
            onClick={handleAdjust}
            disabled={loading || !recipeText.trim() || !adjustmentType}
            className="w-full rounded-xl gap-2 h-12 text-base"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Max is adjusting...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Adjust with Max
              </>
            )}
          </Button>
        </div>

        {/* Right: Result */}
        <div className="space-y-4">
          {loading && (
            <div className="bg-card border border-border rounded-2xl p-8 flex flex-col items-center justify-center gap-4 min-h-[400px]">
              <div className="relative">
                <img src={MAX_BOT} alt="Max" className="w-20 h-20 rounded-full object-cover border-2 border-primary/40" />
                <div className="absolute inset-0 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
              </div>
              <p className="text-foreground font-medium">Max is reviewing your recipe...</p>
              <p className="text-muted-foreground text-sm text-center">Analyzing ingredients, adjusting quantities,<br />and optimizing for your kitchen</p>
            </div>
          )}

          {result && !loading && (
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              {/* Result Header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-muted/30">
                <div className="flex items-center gap-2">
                  <img src={MAX_BOT} alt="Max" className="w-6 h-6 rounded-full object-cover" />
                  <span className="text-sm font-medium text-foreground">Max's Adjusted Recipe</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="ghost" onClick={handleCopy} className="gap-1.5 h-7 text-xs rounded-lg">
                    {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "Copied!" : "Copy"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={handleSaveToRecipes} className="gap-1.5 h-7 text-xs rounded-lg">
                    <Save className="w-3.5 h-3.5" />
                    Save
                  </Button>
                </div>
              </div>

              {/* Result Content */}
              <div className="p-5 max-h-[600px] overflow-y-auto">
                <ReactMarkdown
                  className="prose prose-sm prose-invert max-w-none [&_h1]:font-display [&_h2]:font-display [&_h3]:font-semibold [&_h2]:text-primary [&_h3]:text-primary/80 [&_strong]:text-foreground [&_ul]:space-y-1 [&_li]:text-sm"
                >
                  {result}
                </ReactMarkdown>
              </div>

              {/* Toggle Original */}
              <div className="border-t border-border">
                <button
                  onClick={() => setShowOriginal(!showOriginal)}
                  className="w-full flex items-center justify-between px-5 py-3 text-xs text-muted-foreground hover:bg-muted/30 transition-colors"
                >
                  <span>View original recipe</span>
                  {showOriginal ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
                {showOriginal && (
                  <div className="px-5 pb-4">
                    <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-mono bg-muted/30 rounded-xl p-4 max-h-48 overflow-y-auto">
                      {recipeText}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {!result && !loading && (
            <div className="bg-card border border-border rounded-2xl p-10 flex flex-col items-center justify-center gap-4 min-h-[400px] text-center">
              <img src={MAX_BOT} alt="Max" className="w-16 h-16 rounded-full object-cover border-2 border-border opacity-60" />
              <p className="text-muted-foreground text-sm">
                Upload or paste a recipe, choose how to adjust it,<br />and Max will get to work.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}