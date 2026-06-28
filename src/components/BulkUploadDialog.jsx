import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Upload, Camera, FileSpreadsheet, CheckCircle, AlertCircle, X, Loader2, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";

const INGREDIENT_SCHEMA = {
  type: "object",
  properties: {
    ingredients: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          category: { type: "string" },
          quantity: { type: "number" },
          unit: { type: "string" },
          cost_per_unit: { type: "number" },
          supplier: { type: "string" },
          low_stock_threshold: { type: "number" },
          in_stock: { type: "boolean" }
        },
        required: ["name"]
      }
    }
  },
  required: ["ingredients"]
};

export default function BulkUploadDialog({ open, onClose }) {
  const [mode, setMode] = useState(null); // "file" | "photo"
  const [file, setFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [extractedItems, setExtractedItems] = useState(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  const resetAll = () => {
    setMode(null);
    setFile(null);
    setPhotoPreview(null);
    setExtractedItems(null);
    setLoading(false);
    setImporting(false);
  };

  const handleClose = () => { resetAll(); onClose(); };

  // ── FILE (CSV/Excel) ──
  const handleFileSelect = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setExtractedItems(null);
  };

  const extractFromFile = async () => {
    if (!file) return;
    setLoading(true);
    const uploadRes = await base44.integrations.Core.UploadFile({ file });
    const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
      file_url: uploadRes.file_url,
      json_schema: INGREDIENT_SCHEMA
    });
    setLoading(false);
    if (result.status === "error") { toast.error(result.details || "Failed to read file"); return; }
    setExtractedItems(result.output?.ingredients || []);
  };

  // ── PHOTO ──
  const handlePhotoSelect = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setPhotoPreview(URL.createObjectURL(f));
    setExtractedItems(null);
  };

  const extractFromPhoto = async () => {
    if (!file) return;
    setLoading(true);
    const uploadRes = await base44.integrations.Core.UploadFile({ file });
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are looking at a photo of an inventory list, delivery receipt, order guide, whiteboard, or handwritten list. Extract every ingredient/item you can see and return it as structured JSON. For each item try to determine: name, category (Produce/Meat & Poultry/Seafood/Dairy/Grains & Pasta/Spices & Herbs/Oils & Vinegars/Canned Goods/Baking/Condiments/Other), quantity (number only), unit (kg/g/lb/oz/L/ml/cups/pieces/bunches/cans/bottles), cost_per_unit (number, if visible), supplier (if visible). Return ONLY valid JSON.`,
      file_urls: [uploadRes.file_url],
      response_json_schema: INGREDIENT_SCHEMA,
    });
    setLoading(false);
    const items = typeof result === "object" ? result?.ingredients : null;
    if (!items || items.length === 0) { toast.error("Couldn't read items from photo. Try a clearer image."); return; }
    setExtractedItems(items);
  };

  // ── IMPORT ──
  const handleImport = async () => {
    if (!extractedItems?.length) return;
    setImporting(true);
    const results = await Promise.allSettled(
      extractedItems.map(ing =>
        base44.entities.Ingredient.create({
          ...ing,
          in_stock: ing.in_stock !== undefined ? ing.in_stock : true,
          category: ing.category || "Other",
          unit: ing.unit || "pieces",
        })
      )
    );
    const ok = results.filter(r => r.status === "fulfilled").length;
    const fail = results.filter(r => r.status === "rejected").length;
    setImporting(false);
    if (ok > 0) toast.success(`Imported ${ok} ingredient${ok > 1 ? "s" : ""}`);
    if (fail > 0) toast.error(`${fail} failed to import`);
    handleClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Bulk Upload Ingredients</DialogTitle>
          <DialogDescription>
            Upload a spreadsheet or take/upload a photo of your inventory list
          </DialogDescription>
        </DialogHeader>

        {/* ── MODE PICKER ── */}
        {!mode && (
          <div className="grid grid-cols-2 gap-4 mt-2">
            <button
              onClick={() => setMode("file")}
              className="flex flex-col items-center gap-3 p-8 rounded-2xl border-2 border-dashed border-border hover:border-primary/60 hover:bg-muted/30 transition-all"
            >
              <FileSpreadsheet className="w-10 h-10 text-primary" />
              <div className="text-center">
                <p className="font-semibold text-foreground">CSV / Excel</p>
                <p className="text-xs text-muted-foreground mt-1">Upload a spreadsheet file</p>
              </div>
            </button>
            <button
              onClick={() => setMode("photo")}
              className="flex flex-col items-center gap-3 p-8 rounded-2xl border-2 border-dashed border-border hover:border-primary/60 hover:bg-muted/30 transition-all"
            >
              <Camera className="w-10 h-10 text-primary" />
              <div className="text-center">
                <p className="font-semibold text-foreground">Photo / Image</p>
                <p className="text-xs text-muted-foreground mt-1">Scan a list, receipt, or whiteboard</p>
              </div>
            </button>
          </div>
        )}

        {/* ── FILE MODE ── */}
        {mode === "file" && (
          <div className="space-y-4 mt-2">
            <button onClick={() => setMode(null)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
              ← Back
            </button>

            <div className="border-2 border-dashed border-border rounded-xl p-8 text-center hover:border-primary/50 transition-colors">
              <input type="file" id="file-upload" accept=".csv,.xlsx,.xls" onChange={handleFileSelect} className="hidden" />
              <label htmlFor="file-upload" className="cursor-pointer block">
                <FileSpreadsheet className="w-10 h-10 mx-auto mb-3 text-muted-foreground/50" />
                <p className="font-medium text-foreground mb-1">{file ? file.name : "Click to browse"}</p>
                <p className="text-xs text-muted-foreground">CSV or Excel — columns: name, quantity, unit, cost_per_unit</p>
              </label>
            </div>

            {file && !extractedItems && (
              <Button onClick={extractFromFile} disabled={loading} className="w-full gap-2">
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Reading file...</> : <><Upload className="w-4 h-4" /> Read File</>}
              </Button>
            )}

            {/* Example */}
            {!file && (
              <div className="bg-muted/40 rounded-xl p-4 text-xs text-muted-foreground">
                <p className="font-medium text-foreground mb-1">Example CSV format:</p>
                <code className="block bg-background rounded p-2 font-mono text-xs leading-relaxed">
                  name,category,quantity,unit,cost_per_unit,supplier<br />
                  Chicken Thighs,Meat &amp; Poultry,5,kg,8.00,Farm Direct<br />
                  Olive Oil,Oils &amp; Vinegars,2,L,12.50,Sysco
                </code>
              </div>
            )}
          </div>
        )}

        {/* ── PHOTO MODE ── */}
        {mode === "photo" && (
          <div className="space-y-4 mt-2">
            <button onClick={() => setMode(null)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
              ← Back
            </button>

            <div className="border-2 border-dashed border-border rounded-xl overflow-hidden text-center hover:border-primary/50 transition-colors">
              <input type="file" id="photo-upload" accept="image/*" capture="environment" onChange={handlePhotoSelect} className="hidden" />
              {photoPreview ? (
                <div className="relative">
                  <img src={photoPreview} alt="Preview" className="w-full max-h-64 object-contain bg-black/20" />
                  <button
                    onClick={() => { setFile(null); setPhotoPreview(null); setExtractedItems(null); }}
                    className="absolute top-2 right-2 bg-background/80 rounded-full p-1 hover:bg-background"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label htmlFor="photo-upload" className="cursor-pointer block p-10">
                  <ImageIcon className="w-10 h-10 mx-auto mb-3 text-muted-foreground/50" />
                  <p className="font-medium text-foreground mb-1">Upload a photo</p>
                  <p className="text-xs text-muted-foreground">Delivery receipt, order guide, whiteboard, or handwritten list</p>
                </label>
              )}
            </div>

            {file && !extractedItems && (
              <Button onClick={extractFromPhoto} disabled={loading} className="w-full gap-2">
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Scanning photo with AI...</> : <><Camera className="w-4 h-4" /> Scan &amp; Extract Items</>}
              </Button>
            )}
          </div>
        )}

        {/* ── EXTRACTED PREVIEW ── */}
        {extractedItems && (
          <div className="space-y-4 mt-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="font-medium text-sm text-foreground">{extractedItems.length} items found</span>
              </div>
              <button onClick={resetAll} className="text-xs text-muted-foreground hover:text-foreground">Start over</button>
            </div>

            <div className="bg-muted/40 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-muted">
                  <tr>
                    {["Name", "Category", "Qty", "Unit", "Cost/Unit", "Supplier"].map(h => (
                      <th key={h} className="text-left p-2 font-medium text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {extractedItems.map((item, i) => (
                    <tr key={i} className="border-t border-border/40">
                      <td className="p-2 font-medium text-foreground">{item.name}</td>
                      <td className="p-2 text-muted-foreground">{item.category || "—"}</td>
                      <td className="p-2 text-muted-foreground">{item.quantity ?? "—"}</td>
                      <td className="p-2 text-muted-foreground">{item.unit || "—"}</td>
                      <td className="p-2 text-muted-foreground">{item.cost_per_unit ? `$${item.cost_per_unit}` : "—"}</td>
                      <td className="p-2 text-muted-foreground">{item.supplier || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={handleClose}>Cancel</Button>
              <Button onClick={handleImport} disabled={importing} className="gap-2">
                {importing
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Importing...</>
                  : <><Upload className="w-4 h-4" /> Import {extractedItems.length} Ingredients</>
                }
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}