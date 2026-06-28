import { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import {
  Upload, FileSpreadsheet, Camera, Image, CheckCircle, AlertCircle,
  X, Loader2, FileText, Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const ORDER_GUIDE_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          item_name: { type: "string" },
          category: { type: "string" },
          supplier: { type: "string" },
          unit: { type: "string" },
          par_level: { type: "number" },
          on_hand: { type: "number" },
          order_quantity: { type: "number" },
          unit_cost: { type: "number" },
          notes: { type: "string" }
        },
        required: ["item_name"]
      }
    }
  },
  required: ["items"]
};

const CSV_TEMPLATE = `item_name,category,supplier,unit,par_level,on_hand,order_quantity,unit_cost,notes
Chicken Thighs,Meat & Poultry,Sysco,lb,20,8,12,3.50,
Romaine Lettuce,Produce,Farm Direct,case,4,1,3,18.00,
Olive Oil,Dry Goods,Sysco,bottle,6,2,4,12.00,`;

function downloadTemplate() {
  const blob = new Blob([CSV_TEMPLATE], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "order_guide_template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function PreviewTable({ items }) {
  if (!items?.length) return null;
  return (
    <div className="bg-muted/40 rounded-xl overflow-hidden border border-border">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border">
        <CheckCircle className="w-4 h-4 text-green-500" />
        <span className="text-sm font-medium text-foreground">{items.length} items ready to import</span>
      </div>
      <div className="overflow-x-auto max-h-56 overflow-y-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-card">
            <tr>
              {["Item", "Category", "Supplier", "Unit", "Par", "On Hand", "Order Qty", "Cost"].map(h => (
                <th key={h} className="text-left px-3 py-2 text-muted-foreground font-medium border-b border-border whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.slice(0, 20).map((item, i) => (
              <tr key={i} className="hover:bg-muted/30">
                <td className="px-3 py-2 font-medium text-foreground">{item.item_name}</td>
                <td className="px-3 py-2 text-muted-foreground">{item.category || "—"}</td>
                <td className="px-3 py-2 text-muted-foreground">{item.supplier || "—"}</td>
                <td className="px-3 py-2 text-muted-foreground">{item.unit || "—"}</td>
                <td className="px-3 py-2 text-muted-foreground">{item.par_level ?? "—"}</td>
                <td className="px-3 py-2 text-muted-foreground">{item.on_hand ?? "—"}</td>
                <td className="px-3 py-2 text-muted-foreground">{item.order_quantity ?? "—"}</td>
                <td className="px-3 py-2 text-muted-foreground">{item.unit_cost ? `$${item.unit_cost}` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length > 20 && (
          <p className="text-xs text-muted-foreground text-center py-2">…and {items.length - 20} more</p>
        )}
      </div>
    </div>
  );
}

export default function OrderGuideImportDialog({ open, onClose }) {
  const [tab, setTab] = useState("file");
  const [file, setFile] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [extractedItems, setExtractedItems] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const queryClient = useQueryClient();

  const reset = () => {
    setFile(null);
    setImageFile(null);
    setImagePreviewUrl(null);
    setExtractedItems(null);
    setLoading(false);
  };

  const handleFileSelect = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setExtractedItems(null);
  };

  const handleImageSelect = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setImageFile(f);
    setImagePreviewUrl(URL.createObjectURL(f));
    setExtractedItems(null);
  };

  // Extract from CSV/Excel/Google Sheets export
  const extractFromFile = async () => {
    if (!file) return;
    setLoading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
      file_url,
      json_schema: ORDER_GUIDE_SCHEMA
    });
    if (result.status === "error") throw new Error(result.details || "Extraction failed");
    setExtractedItems(result.output?.items || []);
    setLoading(false);
  };

  // Extract from photo / image via AI vision
  const extractFromImage = async () => {
    if (!imageFile) return;
    setLoading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file: imageFile });
    const response = await base44.integrations.Core.InvokeLLM({
      prompt: `This is a photo of a restaurant order guide or inventory sheet. 
Extract all items you can see and return them in the specified JSON format. 
For each item extract: item name, category (if visible), supplier, unit, par level, on hand quantity, order quantity, unit cost. 
If a field is not visible, omit it.`,
      file_urls: [file_url],
      response_json_schema: ORDER_GUIDE_SCHEMA
    });
    setExtractedItems(response?.items || []);
    setLoading(false);
  };

  const importItems = async () => {
    if (!extractedItems?.length) return;
    setLoading(true);
    const results = await Promise.allSettled(
      extractedItems.map(item =>
        base44.entities.OrderGuide.create({ ...item, is_ordered: false })
      )
    );
    const ok = results.filter(r => r.status === "fulfilled").length;
    const fail = results.filter(r => r.status === "rejected").length;
    queryClient.invalidateQueries({ queryKey: ["order-guide"] });
    if (ok > 0) toast.success(`Imported ${ok} item${ok > 1 ? "s" : ""} into your Order Guide`);
    if (fail > 0) toast.error(`${fail} item${fail > 1 ? "s" : ""} failed to import`);
    setLoading(false);
    reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { reset(); onClose(); } }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Import Order Guide</DialogTitle>
          <DialogDescription>
            Upload a spreadsheet, export from Google Sheets / Excel, or snap a photo of your existing order guide
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => { setTab(v); setExtractedItems(null); }}>
          <TabsList className="w-full grid grid-cols-2 rounded-xl">
            <TabsTrigger value="file" className="rounded-xl gap-2">
              <FileSpreadsheet className="w-4 h-4" /> File / Spreadsheet
            </TabsTrigger>
            <TabsTrigger value="photo" className="rounded-xl gap-2">
              <Camera className="w-4 h-4" /> Photo / Snapshot
            </TabsTrigger>
          </TabsList>

          {/* ── FILE TAB ── */}
          <TabsContent value="file" className="space-y-4 pt-2">
            <div
              className="border-2 border-dashed border-border rounded-xl p-8 text-center hover:border-primary/50 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls,.tsv"
                onChange={handleFileSelect}
                className="hidden"
              />
              <FileSpreadsheet className="w-10 h-10 mx-auto mb-3 text-muted-foreground/50" />
              {file ? (
                <div className="flex items-center justify-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <p className="font-medium text-foreground">{file.name}</p>
                  <button onClick={(e) => { e.stopPropagation(); setFile(null); setExtractedItems(null); }} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <p className="font-medium text-foreground mb-1">Drop your file here or click to browse</p>
                  <p className="text-sm text-muted-foreground">Supports CSV, Excel (.xlsx), Google Sheets export, TSV</p>
                </>
              )}
            </div>

            {/* Supported sources info */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Microsoft Excel", icon: "📊", hint: "Save as .xlsx or .csv" },
                { label: "Google Sheets", icon: "📋", hint: "File → Download → CSV" },
                { label: "Apple Numbers", icon: "🔢", hint: "Export → CSV" },
              ].map(s => (
                <div key={s.label} className="bg-muted/40 rounded-xl p-3 text-center">
                  <p className="text-xl mb-1">{s.icon}</p>
                  <p className="text-xs font-medium text-foreground">{s.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{s.hint}</p>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-3 bg-card border border-border rounded-xl p-3">
              <AlertCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div className="flex-1 text-xs text-muted-foreground">
                <p className="font-medium text-foreground mb-0.5">Column names (flexible — AI will map them)</p>
                <p>item_name / item / name, category, supplier, unit, par_level, on_hand, order_quantity, unit_cost</p>
              </div>
              <Button size="sm" variant="outline" className="rounded-lg gap-1.5 text-xs shrink-0" onClick={downloadTemplate}>
                <Download className="w-3 h-3" /> Template
              </Button>
            </div>

            {extractedItems && <PreviewTable items={extractedItems} />}

            <div className="flex justify-end gap-3">
              <Button variant="outline" className="rounded-xl" onClick={() => { reset(); onClose(); }}>Cancel</Button>
              {!extractedItems ? (
                <Button className="rounded-xl gap-2" onClick={extractFromFile} disabled={!file || loading}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {loading ? "Reading file…" : "Read File"}
                </Button>
              ) : (
                <Button className="rounded-xl gap-2" onClick={importItems} disabled={loading}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                  {loading ? "Importing…" : `Import ${extractedItems.length} Items`}
                </Button>
              )}
            </div>
          </TabsContent>

          {/* ── PHOTO TAB ── */}
          <TabsContent value="photo" className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              Take a photo of a handwritten order guide, a printed sheet, or any document — AI will extract the items automatically.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => cameraInputRef.current?.click()}
                className="flex flex-col items-center gap-2 p-5 rounded-xl border-2 border-dashed border-border hover:border-primary/50 transition-colors"
              >
                <Camera className="w-8 h-8 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">Take Photo</p>
                <p className="text-xs text-muted-foreground">Use your camera</p>
              </button>
              <button
                onClick={() => imageInputRef.current?.click()}
                className="flex flex-col items-center gap-2 p-5 rounded-xl border-2 border-dashed border-border hover:border-primary/50 transition-colors"
              >
                <Image className="w-8 h-8 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">Upload Image</p>
                <p className="text-xs text-muted-foreground">JPG, PNG, PDF</p>
              </button>
            </div>

            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleImageSelect} className="hidden" />
            <input ref={imageInputRef} type="file" accept="image/*,.pdf" onChange={handleImageSelect} className="hidden" />

            {imagePreviewUrl && (
              <div className="relative rounded-xl overflow-hidden border border-border">
                <img src={imagePreviewUrl} alt="Preview" className="w-full max-h-64 object-contain bg-muted" />
                <button
                  onClick={() => { setImageFile(null); setImagePreviewUrl(null); setExtractedItems(null); }}
                  className="absolute top-2 right-2 bg-background/80 rounded-full p-1 hover:bg-background"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {extractedItems && <PreviewTable items={extractedItems} />}

            <div className="flex justify-end gap-3">
              <Button variant="outline" className="rounded-xl" onClick={() => { reset(); onClose(); }}>Cancel</Button>
              {!extractedItems ? (
                <Button className="rounded-xl gap-2" onClick={extractFromImage} disabled={!imageFile || loading}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                  {loading ? "Extracting with AI…" : "Extract Items"}
                </Button>
              ) : (
                <Button className="rounded-xl gap-2" onClick={importItems} disabled={loading}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                  {loading ? "Importing…" : `Import ${extractedItems.length} Items`}
                </Button>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}