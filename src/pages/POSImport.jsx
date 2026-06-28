import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Upload, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const POS_SYSTEMS = ["Speedline", "ASI (Liquor)", "Lightspeed", "Manual Entry"];

const FIELD_HINTS = {
  Speedline: "Export from Speedline: Reports → Daily Sales Summary → Export CSV",
  "ASI (Liquor)": "Export from ASI: End of Day → Sales Report → Export",
  Lightspeed: "Export from Lightspeed: Reports → Sales → Export CSV",
  "Manual Entry": "Enter sales figures manually below",
};

export default function POSImport() {
  const today = format(new Date(), "yyyy-MM-dd");
  const [posSystem, setPosSystem] = useState("Speedline");
  const [date, setDate] = useState(today);
  const [venue, setVenue] = useState("");
  const [file, setFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [manualForm, setManualForm] = useState({ food_sales: "", beverage_sales: "", liquor_sales: "", other_sales: "", covers: "", notes: "" });
  const qc = useQueryClient();

  const { data: venues = [] } = useQuery({ queryKey: ["venues"], queryFn: () => base44.entities.Venue.list() });
  const { data: recentImports = [] } = useQuery({ queryKey: ["daily-sales-recent"], queryFn: () => base44.entities.DailySales.list("-date", 30) });

  const saveSales = useMutation({
    mutationFn: (data) => base44.entities.DailySales.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["daily-sales-recent"] }); toast.success("Sales data saved!"); },
  });

  const handleFileImport = async () => {
    if (!file) return;
    setIsProcessing(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a POS data extractor. This is a ${posSystem} sales report export. Extract the daily sales totals.
      Return ONLY this JSON:
      { "food_sales": number, "beverage_sales": number, "liquor_sales": number, "other_sales": number, "total_sales": number, "covers": number }
      If a field is not present, use 0. All values must be numbers (no $ signs).`,
      file_urls: [file_url],
      response_json_schema: {
        type: "object",
        properties: {
          food_sales: { type: "number" },
          beverage_sales: { type: "number" },
          liquor_sales: { type: "number" },
          other_sales: { type: "number" },
          total_sales: { type: "number" },
          covers: { type: "number" },
        }
      }
    });
    const extracted = result;
    const total = extracted.total_sales || (extracted.food_sales + extracted.beverage_sales + extracted.liquor_sales + extracted.other_sales);
    await saveSales.mutateAsync({ date, venue_name: venue, food_sales: extracted.food_sales, beverage_sales: extracted.beverage_sales, liquor_sales: extracted.liquor_sales, other_sales: extracted.other_sales, total_sales: total, covers: extracted.covers, notes: `Imported from ${posSystem}` });
    setIsProcessing(false);
    setFile(null);
  };

  const handleManualSave = async () => {
    const food = parseFloat(manualForm.food_sales) || 0;
    const bev = parseFloat(manualForm.beverage_sales) || 0;
    const liq = parseFloat(manualForm.liquor_sales) || 0;
    const other = parseFloat(manualForm.other_sales) || 0;
    await saveSales.mutateAsync({ date, venue_name: venue, food_sales: food, beverage_sales: bev, liquor_sales: liq, other_sales: other, total_sales: food + bev + liq + other, covers: parseFloat(manualForm.covers) || 0, notes: manualForm.notes });
    setManualForm({ food_sales: "", beverage_sales: "", liquor_sales: "", other_sales: "", covers: "", notes: "" });
  };

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">POS Sales Import</h1>
        <p className="text-muted-foreground text-sm mt-1">Import daily sales from Speedline, ASI, or Lightspeed</p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <Label className="text-xs">Date</Label>
            <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="rounded-xl mt-1" />
          </div>
          <div>
            <Label className="text-xs">POS System</Label>
            <Select value={posSystem} onValueChange={setPosSystem}>
              <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>{POS_SYSTEMS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Venue</Label>
            <Select value={venue} onValueChange={setVenue}>
              <SelectTrigger className="rounded-xl mt-1"><SelectValue placeholder="Select venue..." /></SelectTrigger>
              <SelectContent>
                {venues.map(v => <SelectItem key={v.id} value={v.name}>{v.name}</SelectItem>)}
                <SelectItem value="Main">Main</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-start gap-2 bg-muted/40 rounded-xl p-3">
          <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground">{FIELD_HINTS[posSystem]}</p>
        </div>

        {posSystem !== "Manual Entry" ? (
          <div className="space-y-3">
            <Label className="text-xs">Upload Export File (CSV, PDF, or image)</Label>
            <div className="border-2 border-dashed border-border rounded-xl p-6 text-center space-y-2">
              <Upload className="w-8 h-8 mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Drop your {posSystem} export here or click to browse</p>
              <input type="file" accept=".csv,.pdf,.png,.jpg,.jpeg" onChange={e => setFile(e.target.files[0])} className="hidden" id="pos-file" />
              <label htmlFor="pos-file">
                <Button variant="outline" className="rounded-xl" asChild><span>{file ? file.name : "Choose File"}</span></Button>
              </label>
            </div>
            <Button className="rounded-xl w-full" onClick={handleFileImport} disabled={!file || isProcessing || !date}>
              {isProcessing ? "Extracting..." : `Import from ${posSystem}`}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Food Sales $</Label><Input type="number" step="0.01" value={manualForm.food_sales} onChange={e => setManualForm(p => ({ ...p, food_sales: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Beverage Sales $</Label><Input type="number" step="0.01" value={manualForm.beverage_sales} onChange={e => setManualForm(p => ({ ...p, beverage_sales: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Liquor Sales $</Label><Input type="number" step="0.01" value={manualForm.liquor_sales} onChange={e => setManualForm(p => ({ ...p, liquor_sales: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Other Sales $</Label><Input type="number" step="0.01" value={manualForm.other_sales} onChange={e => setManualForm(p => ({ ...p, other_sales: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Covers (Guests)</Label><Input type="number" value={manualForm.covers} onChange={e => setManualForm(p => ({ ...p, covers: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Notes</Label><Input value={manualForm.notes} onChange={e => setManualForm(p => ({ ...p, notes: e.target.value }))} className="rounded-xl mt-1" /></div>
            </div>
            <Button className="rounded-xl w-full" onClick={handleManualSave} disabled={saveSales.isPending}>Save Sales Entry</Button>
          </div>
        )}
      </div>

      {/* Recent Imports */}
      {recentImports.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-semibold text-foreground">Recent Imports</h2>
          <div className="rounded-xl border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Date</th>
                  <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Venue</th>
                  <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">Food</th>
                  <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">Liquor</th>
                  <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">Total</th>
                  <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">Covers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentImports.map(s => (
                  <tr key={s.id} className="hover:bg-muted/30">
                    <td className="px-3 py-2 font-medium">{s.date}</td>
                    <td className="px-3 py-2 text-muted-foreground text-xs">{s.venue_name || "—"}</td>
                    <td className="px-3 py-2 text-right">${(s.food_sales || 0).toLocaleString()}</td>
                    <td className="px-3 py-2 text-right">${(s.liquor_sales || 0).toLocaleString()}</td>
                    <td className="px-3 py-2 text-right font-bold">${(s.total_sales || 0).toLocaleString()}</td>
                    <td className="px-3 py-2 text-right text-muted-foreground">{s.covers || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}