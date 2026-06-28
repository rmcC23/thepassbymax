import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Upload, FileText, Loader2, Trash2, Eye, Mail, FolderOpen, ChevronDown, ChevronRight, Send, Wine, Utensils, BarChart2, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function InvoiceReader() {
  const [uploading, setUploading] = useState(false);
  const [reviewData, setReviewData] = useState(null); // holds extracted invoice for review
  const [showView, setShowView] = useState(null);
  const [expandedMonths, setExpandedMonths] = useState({});
  const [emailDialog, setEmailDialog] = useState(null);
  const [emailTo, setEmailTo] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [activeTab, setActiveTab] = useState("Food"); // "Food" | "Liquor"
  const [summaryReportDialog, setSummaryReportDialog] = useState(false);
  const [summaryEmailTo, setSummaryEmailTo] = useState("");
  const [sendingSummary, setSendingSummary] = useState(false);
  const [manualDialog, setManualDialog] = useState(false);
  const [manualForm, setManualForm] = useState({ vendor: "", invoice_number: "", invoice_date: "", due_date: "", total_amount: "", category: "Food", cost_type: "Food", status: "Pending", notes: "" });
  const [savingManual, setSavingManual] = useState(false);
  const queryClient = useQueryClient();

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices"],
    queryFn: () => base44.entities.Invoice.list("-created_date", 500),
  });

  const createInvoice = useMutation({
    mutationFn: (data) => base44.entities.Invoice.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["invoices"] }),
  });

  const updateInvoice = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Invoice.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["invoices"] }),
  });

  const deleteInvoice = useMutation({
    mutationFn: (id) => base44.entities.Invoice.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["invoices"] }),
  });

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    toast.info("Uploading and analyzing invoice...");

    let file_url;
    try {
      const uploaded = await base44.integrations.Core.UploadFile({ file });
      file_url = uploaded.file_url;
      console.log("Uploaded file URL:", file_url);
    } catch (err) {
      toast.error("Failed to upload file: " + err.message);
      setUploading(false);
      return;
    }

    let invoiceData;
    try {
      invoiceData = await base44.integrations.Core.InvokeLLM({
        prompt: `You are an expert invoice data extractor for a restaurant. Carefully read every part of this invoice image or document and extract ALL fields. Be exhaustive and do not skip any line items.

Extract:
- vendor: supplier/vendor name
- invoice_number: invoice number or ID
- invoice_date: invoice date in YYYY-MM-DD format
- due_date: payment due date in YYYY-MM-DD format
- total_amount: the total invoice amount as a number only (no $ sign)
- category: best category guess — "Food", "Beverage", "Supplies", "Equipment", or "Services"
- notes: any relevant notes from the invoice (optional)
- line_items: array of EVERY line item on the invoice. For EACH item extract item_name, quantity, unit, unit_price, and line_total.

CRITICAL: line_items MUST be an array of objects. Extract every single row from the invoice table.`,
        file_urls: [file_url],
        model: "claude_sonnet_4_6",
        response_json_schema: {
          type: "object",
          properties: {
            vendor: { type: "string" },
            invoice_number: { type: "string" },
            invoice_date: { type: "string" },
            due_date: { type: "string" },
            total_amount: { type: "number" },
            category: { type: "string" },
            notes: { type: "string" },
            line_items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  item_name: { type: "string" },
                  quantity: { type: "number" },
                  unit: { type: "string" },
                  unit_price: { type: "number" },
                  line_total: { type: "number" }
                },
                required: ["item_name", "unit_price"]
              }
            }
          },
          required: ["vendor", "total_amount", "line_items"]
        }
      });
    } catch (err) {
      console.error("InvokeLLM error:", err.message);
      toast.error("AI extraction failed: " + err.message);
      setUploading(false);
      e.target.value = "";
      return;
    }

    // Normalize — AI returns line_items as array per our schema
    const parsedLineItems = Array.isArray(invoiceData.line_items) ? invoiceData.line_items : [];
    console.log("Invoice AI response:", JSON.stringify(invoiceData));
    // Show review dialog instead of auto-saving
    setReviewData({
      vendor: invoiceData.vendor || "",
      invoice_number: invoiceData.invoice_number || "",
      invoice_date: invoiceData.invoice_date || "",
      due_date: invoiceData.due_date || "",
      total_amount: invoiceData.total_amount || "",
      category: invoiceData.category || "",
      notes: invoiceData.notes || "",
      file_url,
      status: "Pending",
      cost_type: activeTab,
      _parsed_line_items: parsedLineItems,
    });
    setUploading(false);
    e.target.value = "";
  };

  // Filter invoices by active tab
  const tabInvoices = invoices.filter(i => (i.cost_type || "Food") === activeTab);

  // Group by month
  const grouped = tabInvoices.reduce((acc, inv) => {
    const dateStr = inv.invoice_date || inv.created_date?.slice(0, 10);
    const date = dateStr ? new Date(dateStr) : new Date(inv.created_date);
    const key = isNaN(date) ? "Unknown" : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const label = isNaN(date) ? "Unknown" : date.toLocaleString("default", { month: "long", year: "numeric" });
    if (!acc[key]) acc[key] = { key, label, invoices: [] };
    acc[key].invoices.push(inv);
    return acc;
  }, {});

  const sortedMonths = Object.values(grouped).sort((a, b) => b.key.localeCompare(a.key));
  const toggleMonth = (key) => setExpandedMonths(prev => ({ ...prev, [key]: !prev[key] }));

  const handleEmailExport = async (e) => {
    e.preventDefault();
    if (!emailTo || !emailDialog) return;
    setSendingEmail(true);
    const { monthLabel, invoices: monthInvoices } = emailDialog;
    const total = monthInvoices.reduce((s, i) => s + (i.total_amount || 0), 0);
    const rows = monthInvoices.map(inv =>
      `• ${inv.vendor}${inv.invoice_number ? ` #${inv.invoice_number}` : ""} | ${inv.invoice_date || "—"} | ${inv.category || "—"} | $${inv.total_amount?.toFixed(2) || "0.00"} | ${inv.status}`
    ).join("\n");
    const body = `Invoice Archive — ${monthLabel}\n\n` +
      `Total: $${total.toFixed(2)} across ${monthInvoices.length} invoice(s)\n\n` +
      `─────────────────────────────\n${rows}\n─────────────────────────────\n\nExported from ChefMate Invoice Reader.`;
    await base44.integrations.Core.SendEmail({ to: emailTo, subject: `Invoice Archive — ${monthLabel}`, body });
    toast.success(`Invoice archive sent to ${emailTo}`);
    setSendingEmail(false);
    setEmailDialog(null);
    setEmailTo("");
  };

  const handleManualSave = async (e) => {
    e.preventDefault();
    setSavingManual(true);
    await createInvoice.mutateAsync({
      ...manualForm,
      total_amount: parseFloat(manualForm.total_amount) || 0,
      cost_type: manualForm.cost_type || activeTab,
    });
    toast.success("Invoice saved!");
    setManualDialog(false);
    setManualForm({ vendor: "", invoice_number: "", invoice_date: "", due_date: "", total_amount: "", category: "Food", cost_type: "Food", status: "Pending", notes: "" });
    setSavingManual(false);
  };

  const handleReviewSave = async () => {
    const { _parsed_line_items, ...invoiceSaveData } = reviewData;
    const saved = await createInvoice.mutateAsync(invoiceSaveData);
    // Save individual line items for price tracking
    if (_parsed_line_items && _parsed_line_items.length > 0) {
      const lineItemRecords = _parsed_line_items
        .filter(li => li.item_name && li.unit_price != null)
        .map(li => ({
          ...li,
          invoice_id: saved.id,
          invoice_date: invoiceSaveData.invoice_date,
          vendor: invoiceSaveData.vendor,
          cost_type: invoiceSaveData.cost_type,
          category: invoiceSaveData.category,
        }));
      if (lineItemRecords.length > 0) {
        await base44.entities.InvoiceLineItem.bulkCreate(lineItemRecords);
      }
    }
    toast.success("Invoice saved!");
    setReviewData(null);
  };

  const handleSendSummaryReport = async (e) => {
    e.preventDefault();
    if (!summaryEmailTo) return;
    setSendingSummary(true);

    // Build month-by-month breakdown for both Food and Liquor
    const monthMap = {};
    invoices.forEach((inv) => {
      const dateStr = inv.invoice_date || inv.created_date?.slice(0, 10);
      const date = dateStr ? new Date(dateStr) : null;
      if (!date || isNaN(date)) return;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const label = date.toLocaleString("default", { month: "long", year: "numeric" });
      if (!monthMap[key]) monthMap[key] = { label, food: 0, liquor: 0, foodCount: 0, liquorCount: 0 };
      const type = inv.cost_type || "Food";
      if (type === "Food") { monthMap[key].food += inv.total_amount || 0; monthMap[key].foodCount++; }
      if (type === "Liquor") { monthMap[key].liquor += inv.total_amount || 0; monthMap[key].liquorCount++; }
    });

    const sortedKeys = Object.keys(monthMap).sort((a, b) => b.localeCompare(a));
    const grandFoodTotal = invoices.filter(i => (i.cost_type || "Food") === "Food").reduce((s, i) => s + (i.total_amount || 0), 0);
    const grandLiquorTotal = invoices.filter(i => i.cost_type === "Liquor").reduce((s, i) => s + (i.total_amount || 0), 0);

    const rows = sortedKeys.map((k) => {
      const m = monthMap[k];
      const combined = m.food + m.liquor;
      const liquorPct = combined > 0 ? ((m.liquor / combined) * 100).toFixed(1) : "0.0";
      return `${m.label}\n  Food:   $${m.food.toFixed(2)} (${m.foodCount} invoice${m.foodCount !== 1 ? "s" : ""})\n  Liquor: $${m.liquor.toFixed(2)} (${m.liquorCount} invoice${m.liquorCount !== 1 ? "s" : ""})\n  Combined: $${combined.toFixed(2)}  |  Liquor Mix: ${liquorPct}%`;
    }).join("\n\n");

    const body = `MONTHLY COST SUMMARY REPORT\nGenerated: ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}\n\n` +
      `══════════════════════════════════════\nOVERALL TOTALS (All Time)\n══════════════════════════════════════\n` +
      `  Total Food Cost:    $${grandFoodTotal.toFixed(2)}\n  Total Liquor Cost:  $${grandLiquorTotal.toFixed(2)}\n  Grand Total:        $${(grandFoodTotal + grandLiquorTotal).toFixed(2)}\n\n` +
      `══════════════════════════════════════\nMONTH-BY-MONTH BREAKDOWN\n══════════════════════════════════════\n\n${rows}\n\n` +
      `──────────────────────────────────────\nExported from Yes, Chef! Invoice Reader.`;

    await base44.integrations.Core.SendEmail({
      to: summaryEmailTo,
      subject: `Monthly Cost Summary Report — ${new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}`,
      body,
    });

    toast.success(`Summary report sent to ${summaryEmailTo}`);
    setSendingSummary(false);
    setSummaryReportDialog(false);
    setSummaryEmailTo("");
  };

  const totalPending = tabInvoices.filter(i => i.status === "Pending").reduce((s, i) => s + (i.total_amount || 0), 0);
  const totalPaid = tabInvoices.filter(i => i.status === "Paid").reduce((s, i) => s + (i.total_amount || 0), 0);

  const tabs = [
    { key: "Food", label: "Food", icon: Utensils },
    { key: "Liquor", label: "Liquor", icon: Wine },
  ];

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Invoice Reader</h1>
          <p className="text-muted-foreground text-sm mt-1">Invoices organized by month — upload, track, and export</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-xl gap-2" onClick={() => setSummaryReportDialog(true)}>
            <BarChart2 className="w-4 h-4" /> Monthly Report
          </Button>
          <Button variant="outline" className="rounded-xl gap-2" onClick={() => { setManualForm(p => ({ ...p, cost_type: activeTab })); setManualDialog(true); }}>
            <PenLine className="w-4 h-4" /> Manual Entry
          </Button>
          <label className="cursor-pointer">
            <input type="file" className="hidden" accept=".pdf,.png,.jpg,.jpeg,.csv,.xlsx" onChange={handleFileUpload} disabled={uploading} />
            <Button className="rounded-xl gap-2" asChild disabled={uploading}>
              <span>{uploading ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</> : <><Upload className="w-4 h-4" /> Upload Invoice</>}</span>
            </Button>
          </label>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-muted p-1 rounded-xl w-fit">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === key
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Invoices", value: tabInvoices.length },
          { label: "Pending", value: tabInvoices.filter(i => i.status === "Pending").length },
          { label: "Pending Amount", value: `$${totalPending.toFixed(2)}` },
          { label: "Paid YTD", value: `$${totalPaid.toFixed(2)}` },
        ].map(({ label, value }) => (
          <div key={label} className="bg-card rounded-2xl border border-border p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-2xl font-display font-bold text-foreground mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* Upload Drop Zone */}
      <label className="cursor-pointer block">
        <input type="file" className="hidden" accept=".pdf,.png,.jpg,.jpeg,.csv,.xlsx" onChange={handleFileUpload} disabled={uploading} />
        <div className="border-2 border-dashed border-border rounded-2xl p-10 text-center hover:border-primary/50 hover:bg-primary/5 transition-colors">
          {uploading ? (
            <div className="space-y-2">
              <Loader2 className="w-10 h-10 text-primary animate-spin mx-auto" />
              <p className="text-sm font-medium text-foreground">AI is reading your invoice...</p>
              <p className="text-xs text-muted-foreground">Extracting vendor, items, and totals</p>
            </div>
          ) : (
            <div className="space-y-2">
              <Upload className="w-10 h-10 text-muted-foreground/40 mx-auto" />
              <p className="text-sm font-medium text-foreground">Drop {activeTab.toLowerCase()} invoice here or click to upload</p>
              <p className="text-xs text-muted-foreground">Supports PDF, PNG, JPG, CSV, Excel · Will be saved as <strong>{activeTab}</strong></p>
            </div>
          )}
        </div>
      </label>

      {/* Monthly Archive Folders */}
      {isLoading ? (
        <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
      ) : tabInvoices.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-12 text-center">
          <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="font-heading font-semibold text-foreground">No {activeTab.toLowerCase()} invoices yet</p>
          <p className="text-muted-foreground text-sm mt-1">Upload your first {activeTab.toLowerCase()} invoice above</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedMonths.map(({ key, label, invoices: monthInvoices }) => {
            const isOpen = expandedMonths[key] !== false;
            const monthTotal = monthInvoices.reduce((s, i) => s + (i.total_amount || 0), 0);
            return (
              <div key={key} className="bg-card rounded-2xl border border-border overflow-hidden">
                <div className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/30 transition-colors" onClick={() => toggleMonth(key)}>
                  <div className="text-primary">
                    {isOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                  <FolderOpen className="w-5 h-5 text-amber-500" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground">{label}</p>
                    <p className="text-xs text-muted-foreground">{monthInvoices.length} invoice{monthInvoices.length !== 1 ? "s" : ""} · Total ${monthTotal.toFixed(2)}</p>
                  </div>
                  <Button
                    variant="outline" size="sm" className="rounded-xl gap-2 shrink-0"
                    onClick={(e) => { e.stopPropagation(); setEmailDialog({ monthLabel: label, invoices: monthInvoices }); }}
                  >
                    <Mail className="w-3.5 h-3.5" /> Export via Email
                  </Button>
                </div>

                {isOpen && (
                  <div className="divide-y divide-border border-t border-border">
                    {monthInvoices.map((invoice) => (
                      <div key={invoice.id} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/20 transition-colors">
                        <FileText className="w-7 h-7 text-muted-foreground/30 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-sm text-foreground">{invoice.vendor}</p>
                            {invoice.invoice_number && <span className="text-xs text-muted-foreground">#{invoice.invoice_number}</span>}
                          </div>
                          <p className="text-xs text-muted-foreground">{invoice.invoice_date} · {invoice.category}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-sm text-foreground">${invoice.total_amount?.toFixed(2) || "—"}</p>
                          <p className="text-xs text-muted-foreground">Due {invoice.due_date || "—"}</p>
                        </div>
                        {/* Cost type toggle */}
                        <Select
                          value={invoice.cost_type || "Food"}
                          onValueChange={(v) => updateInvoice.mutate({ id: invoice.id, data: { cost_type: v } })}
                        >
                          <SelectTrigger className="w-24 h-7 text-xs rounded-xl">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Food">Food</SelectItem>
                            <SelectItem value="Liquor">Liquor</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={invoice.status} onValueChange={(v) => updateInvoice.mutate({ id: invoice.id, data: { status: v } })}>
                          <SelectTrigger className="w-28 h-7 text-xs rounded-xl">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {["Pending", "Approved", "Paid", "Disputed"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowView(invoice)}><Eye className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deleteInvoice.mutate(invoice.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Invoice Detail Dialog */}
      <Dialog open={!!showView} onOpenChange={() => setShowView(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{showView?.vendor}</DialogTitle>
            <p className="text-sm text-muted-foreground">Invoice #{showView?.invoice_number} · {showView?.invoice_date}</p>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-muted rounded-xl p-3"><p className="text-xs text-muted-foreground">Total</p><p className="text-xl font-bold text-foreground">${showView?.total_amount?.toFixed(2)}</p></div>
              <div className="bg-muted rounded-xl p-3"><p className="text-xs text-muted-foreground">Due Date</p><p className="font-bold text-foreground">{showView?.due_date || "N/A"}</p></div>
            </div>
            {showView?.line_items && (
              <div>
                <p className="text-sm font-medium text-foreground mb-2">Line Items</p>
                <pre className="bg-muted rounded-xl p-4 text-xs text-foreground whitespace-pre-wrap font-body leading-relaxed">{showView.line_items}</pre>
              </div>
            )}
            {showView?.notes && <div className="bg-muted rounded-xl p-3 text-sm text-muted-foreground">{showView.notes}</div>}
            {showView?.file_url && <a href={showView.file_url} target="_blank" rel="noreferrer" className="block"><Button variant="outline" className="w-full rounded-xl gap-2"><FileText className="w-4 h-4" /> View Original File</Button></a>}
          </div>
        </DialogContent>
      </Dialog>

      {/* Review & Confirm Dialog */}
      <Dialog open={!!reviewData} onOpenChange={() => setReviewData(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Review Extracted Invoice</DialogTitle>
            <p className="text-sm text-muted-foreground">AI has extracted the following. Please confirm or edit before saving.</p>
          </DialogHeader>
          {reviewData && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Vendor</Label>
                  <Input className="rounded-xl mt-1" value={reviewData.vendor || ""} onChange={(e) => setReviewData(p => ({ ...p, vendor: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Invoice #</Label>
                  <Input className="rounded-xl mt-1" value={reviewData.invoice_number || ""} onChange={(e) => setReviewData(p => ({ ...p, invoice_number: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Invoice Date</Label>
                  <Input type="date" className="rounded-xl mt-1" value={reviewData.invoice_date || ""} onChange={(e) => setReviewData(p => ({ ...p, invoice_date: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Due Date</Label>
                  <Input type="date" className="rounded-xl mt-1" value={reviewData.due_date || ""} onChange={(e) => setReviewData(p => ({ ...p, due_date: e.target.value }))} />
                </div>
              </div>
              <div>
                <Label className="text-xs">Total Amount ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  className="rounded-xl mt-1 text-lg font-bold"
                  value={reviewData.total_amount || ""}
                  onChange={(e) => setReviewData(p => ({ ...p, total_amount: parseFloat(e.target.value) || 0 }))}
                />
              </div>
              <div>
                <Label className="text-xs">Cost Type</Label>
                <Select value={reviewData.cost_type} onValueChange={(v) => setReviewData(p => ({ ...p, cost_type: v }))}>
                  <SelectTrigger className="rounded-xl mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Food">Food</SelectItem>
                    <SelectItem value="Liquor">Liquor</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Line items preview */}
              {reviewData._parsed_line_items?.length > 0 && (
                <div>
                  <Label className="text-xs">Extracted Line Items ({reviewData._parsed_line_items.length})</Label>
                  <div className="mt-1 rounded-xl border border-border overflow-hidden max-h-48 overflow-y-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-muted sticky top-0">
                        <tr>
                          <th className="text-left px-2 py-1.5 font-medium text-muted-foreground">Item</th>
                          <th className="text-right px-2 py-1.5 font-medium text-muted-foreground">Qty</th>
                          <th className="text-right px-2 py-1.5 font-medium text-muted-foreground">Unit Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {reviewData._parsed_line_items.map((li, i) => (
                          <tr key={i} className="hover:bg-muted/30">
                            <td className="px-2 py-1.5 text-foreground">{li.item_name}</td>
                            <td className="px-2 py-1.5 text-right text-muted-foreground">{li.quantity ?? "—"} {li.unit || ""}</td>
                            <td className="px-2 py-1.5 text-right font-medium text-foreground">${li.unit_price?.toFixed(2) ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">These will be saved for price trend tracking.</p>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <Button variant="outline" className="rounded-xl" onClick={() => setReviewData(null)}>Cancel</Button>
                <Button className="rounded-xl gap-2" onClick={handleReviewSave} disabled={createInvoice.isPending}>
                  {createInvoice.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : "Save Invoice"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Monthly Summary Report Dialog */}
      <Dialog open={summaryReportDialog} onOpenChange={(v) => { setSummaryReportDialog(v); setSummaryEmailTo(""); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Monthly Summary Report</DialogTitle>
            <p className="text-sm text-muted-foreground">Sends a full month-by-month breakdown of Food &amp; Liquor costs to your ownership group.</p>
          </DialogHeader>
          <form onSubmit={handleSendSummaryReport} className="space-y-4">
            <div className="bg-muted rounded-xl p-3 text-xs text-muted-foreground space-y-1">
              <p>✓ Combined Food + Liquor totals per month</p>
              <p>✓ Invoice counts per category</p>
              <p>✓ Liquor mix percentage</p>
              <p>✓ Grand total across all time</p>
            </div>
            <div>
              <Label>Send to Email Address</Label>
              <Input type="email" required value={summaryEmailTo} onChange={(e) => setSummaryEmailTo(e.target.value)} className="rounded-xl mt-1" placeholder="ownership@restaurant.com" />
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => { setSummaryReportDialog(false); setSummaryEmailTo(""); }}>Cancel</Button>
              <Button type="submit" className="rounded-xl gap-2" disabled={sendingSummary || invoices.length === 0}>
                {sendingSummary ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : <><Send className="w-4 h-4" /> Send Report</>}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manual Entry Dialog */}
      <Dialog open={manualDialog} onOpenChange={(v) => { setManualDialog(v); }}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Add Invoice Manually</DialogTitle>
            <p className="text-sm text-muted-foreground">Enter invoice details directly without uploading a file.</p>
          </DialogHeader>
          <form onSubmit={handleManualSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label className="text-xs">Vendor *</Label>
                <Input required className="rounded-xl mt-1" placeholder="e.g. Sysco, US Foods" value={manualForm.vendor} onChange={(e) => setManualForm(p => ({ ...p, vendor: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Invoice #</Label>
                <Input className="rounded-xl mt-1" placeholder="Optional" value={manualForm.invoice_number} onChange={(e) => setManualForm(p => ({ ...p, invoice_number: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Total Amount ($) *</Label>
                <Input required type="number" step="0.01" min="0" className="rounded-xl mt-1 font-bold" placeholder="0.00" value={manualForm.total_amount} onChange={(e) => setManualForm(p => ({ ...p, total_amount: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Invoice Date</Label>
                <Input type="date" className="rounded-xl mt-1" value={manualForm.invoice_date} onChange={(e) => setManualForm(p => ({ ...p, invoice_date: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Due Date</Label>
                <Input type="date" className="rounded-xl mt-1" value={manualForm.due_date} onChange={(e) => setManualForm(p => ({ ...p, due_date: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Cost Type</Label>
                <Select value={manualForm.cost_type} onValueChange={(v) => setManualForm(p => ({ ...p, cost_type: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Food">Food</SelectItem>
                    <SelectItem value="Liquor">Liquor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={manualForm.status} onValueChange={(v) => setManualForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Pending", "Approved", "Paid", "Disputed"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-xs">Notes / Line Items</Label>
              <textarea
                className="w-full mt-1 rounded-xl border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
                rows={3}
                placeholder="Optional notes or item descriptions..."
                value={manualForm.notes}
                onChange={(e) => setManualForm(p => ({ ...p, notes: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => setManualDialog(false)}>Cancel</Button>
              <Button type="submit" className="rounded-xl gap-2" disabled={savingManual}>
                {savingManual ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : "Save Invoice"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Email Export Dialog */}
      <Dialog open={!!emailDialog} onOpenChange={() => { setEmailDialog(null); setEmailTo(""); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Export Invoice Archive</DialogTitle>
            <p className="text-sm text-muted-foreground">{emailDialog?.monthLabel} · {emailDialog?.invoices.length} invoice(s)</p>
          </DialogHeader>
          <form onSubmit={handleEmailExport} className="space-y-4">
            <div>
              <Label>Send to Email Address</Label>
              <Input type="email" required value={emailTo} onChange={(e) => setEmailTo(e.target.value)} className="rounded-xl mt-1" placeholder="accountant@example.com" />
            </div>
            <p className="text-xs text-muted-foreground">A summary of all invoices for {emailDialog?.monthLabel} will be sent.</p>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => { setEmailDialog(null); setEmailTo(""); }}>Cancel</Button>
              <Button type="submit" className="rounded-xl gap-2" disabled={sendingEmail}>
                {sendingEmail ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : <><Send className="w-4 h-4" /> Send Archive</>}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}