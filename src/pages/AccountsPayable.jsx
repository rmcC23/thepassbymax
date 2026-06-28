import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, isAfter, isBefore, parseISO, addDays } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  FileText, Upload, Loader2, CheckCircle2, XCircle, Clock, DollarSign,
  AlertTriangle, Search, Filter, Eye, Trash2, PenLine, CreditCard,
  CalendarClock, CheckCheck, TrendingDown, ArrowUpRight, Building2, Plus
} from "lucide-react";

const STATUS_CONFIG = {
  Pending:   { color: "bg-amber-500/20 text-amber-400 border-amber-500/30", icon: Clock },
  Approved:  { color: "bg-blue-500/20 text-blue-400 border-blue-500/30",   icon: CheckCircle2 },
  Scheduled: { color: "bg-purple-500/20 text-purple-400 border-purple-500/30", icon: CalendarClock },
  Paid:      { color: "bg-green-500/20 text-green-400 border-green-500/30", icon: CheckCheck },
  Disputed:  { color: "bg-red-500/20 text-red-400 border-red-500/30",      icon: XCircle },
  Void:      { color: "bg-muted text-muted-foreground border-border",       icon: XCircle },
};

const COST_TYPES = ["Food", "Liquor", "Supplies", "Equipment", "Services", "Utilities", "Rent", "Insurance", "Other"];
const PAYMENT_METHODS = ["ACH", "Check", "Credit Card", "Wire", "Cash", "Other"];

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.Pending;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-medium border ${cfg.color}`}>
      <Icon className="w-3 h-3" /> {status}
    </span>
  );
}

function ApprovePayDialog({ invoice, onClose, onSaved }) {
  const [form, setForm] = useState({
    status: invoice?.status === "Approved" ? "Paid" : "Approved",
    payment_method: invoice?.payment_method || "",
    payment_date: invoice?.payment_date || format(new Date(), "yyyy-MM-dd"),
    payment_reference: invoice?.payment_reference || "",
    payment_account: invoice?.payment_account || "",
    scheduled_payment_date: invoice?.scheduled_payment_date || "",
    notes: invoice?.notes || "",
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    const update = { ...form };
    if (form.status === "Approved") {
      update.approved_at = new Date().toISOString();
    }
    await base44.entities.Invoice.update(invoice.id, update);
    toast.success(form.status === "Paid" ? "Invoice marked as paid!" : form.status === "Scheduled" ? "Payment scheduled!" : "Invoice approved!");
    onSaved();
    onClose();
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-muted rounded-xl p-4 space-y-1">
        <p className="font-semibold text-foreground">{invoice?.vendor}</p>
        <p className="text-sm text-muted-foreground">Invoice #{invoice?.invoice_number} · Due {invoice?.due_date || "N/A"}</p>
        <p className="text-2xl font-bold text-foreground">${invoice?.total_amount?.toFixed(2)}</p>
      </div>

      <div>
        <Label className="text-xs">Action</Label>
        <Select value={form.status} onValueChange={(v) => setForm(p => ({ ...p, status: v }))}>
          <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Approved">✅ Approve Invoice</SelectItem>
            <SelectItem value="Scheduled">📅 Schedule Payment</SelectItem>
            <SelectItem value="Paid">💵 Mark as Paid</SelectItem>
            <SelectItem value="Disputed">⚠️ Mark as Disputed</SelectItem>
            <SelectItem value="Void">🚫 Void Invoice</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {(form.status === "Paid" || form.status === "Scheduled") && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">{form.status === "Scheduled" ? "Scheduled Payment Date" : "Payment Date"}</Label>
              <Input
                type="date"
                className="rounded-xl mt-1"
                value={form.status === "Scheduled" ? form.scheduled_payment_date : form.payment_date}
                onChange={(e) => setForm(p => form.status === "Scheduled"
                  ? { ...p, scheduled_payment_date: e.target.value }
                  : { ...p, payment_date: e.target.value }
                )}
              />
            </div>
            <div>
              <Label className="text-xs">Payment Method</Label>
              <Select value={form.payment_method} onValueChange={(v) => setForm(p => ({ ...p, payment_method: v }))}>
                <SelectTrigger className="rounded-xl mt-1"><SelectValue placeholder="Select..." /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Reference # (Check/ACH/etc.)</Label>
              <Input className="rounded-xl mt-1" placeholder="e.g. Check #1042" value={form.payment_reference} onChange={(e) => setForm(p => ({ ...p, payment_reference: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Payment Account</Label>
              <Input className="rounded-xl mt-1" placeholder="e.g. Operating Checking" value={form.payment_account} onChange={(e) => setForm(p => ({ ...p, payment_account: e.target.value }))} />
            </div>
          </div>
        </>
      )}

      <div>
        <Label className="text-xs">Notes</Label>
        <textarea
          className="w-full mt-1 rounded-xl border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
          rows={2}
          placeholder="Optional notes..."
          value={form.notes}
          onChange={(e) => setForm(p => ({ ...p, notes: e.target.value }))}
        />
      </div>

      <div className="flex justify-end gap-3 pt-1">
        <Button variant="outline" className="rounded-xl" onClick={onClose}>Cancel</Button>
        <Button className="rounded-xl gap-2" onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          {form.status === "Paid" ? "Mark Paid" : form.status === "Scheduled" ? "Schedule Payment" : `Update Status`}
        </Button>
      </div>
    </div>
  );
}

function InvoiceFormDialog({ invoice, onClose, onSaved }) {
  const [form, setForm] = useState({
    vendor: invoice?.vendor || "",
    invoice_number: invoice?.invoice_number || "",
    invoice_date: invoice?.invoice_date || format(new Date(), "yyyy-MM-dd"),
    due_date: invoice?.due_date || "",
    total_amount: invoice?.total_amount || "",
    cost_type: invoice?.cost_type || "Food",
    status: invoice?.status || "Pending",
    notes: invoice?.notes || "",
  });
  const [uploading, setUploading] = useState(false);
  const [fileUrl, setFileUrl] = useState(invoice?.file_url || "");
  const [saving, setSaving] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const uploaded = await base44.integrations.Core.UploadFile({ file });
    setFileUrl(uploaded.file_url);
    setUploading(false);
    toast.success("File uploaded!");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const data = { ...form, total_amount: parseFloat(form.total_amount) || 0, file_url: fileUrl };
    if (invoice?.id) {
      await base44.entities.Invoice.update(invoice.id, data);
    } else {
      await base44.entities.Invoice.create(data);
    }
    toast.success("Invoice saved!");
    onSaved();
    onClose();
    setSaving(false);
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Label className="text-xs">Vendor *</Label>
          <Input required className="rounded-xl mt-1" value={form.vendor} onChange={e => setForm(p => ({ ...p, vendor: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs">Invoice #</Label>
          <Input className="rounded-xl mt-1" value={form.invoice_number} onChange={e => setForm(p => ({ ...p, invoice_number: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs">Total Amount ($) *</Label>
          <Input required type="number" step="0.01" min="0" className="rounded-xl mt-1 font-bold" value={form.total_amount} onChange={e => setForm(p => ({ ...p, total_amount: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs">Invoice Date</Label>
          <Input type="date" className="rounded-xl mt-1" value={form.invoice_date} onChange={e => setForm(p => ({ ...p, invoice_date: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs">Due Date</Label>
          <Input type="date" className="rounded-xl mt-1" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs">Category</Label>
          <Select value={form.cost_type} onValueChange={v => setForm(p => ({ ...p, cost_type: v }))}>
            <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              {COST_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Status</Label>
          <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
            <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.keys(STATUS_CONFIG).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label className="text-xs">Attach Invoice File</Label>
        <div className="flex gap-2 mt-1">
          <label className="cursor-pointer flex-1">
            <input type="file" className="hidden" accept=".pdf,.png,.jpg,.jpeg" onChange={handleFileUpload} disabled={uploading} />
            <div className={`border border-dashed rounded-xl px-3 py-2 text-sm text-center transition-colors ${fileUrl ? "border-green-500/50 bg-green-500/10 text-green-400" : "border-border text-muted-foreground hover:border-primary/50"}`}>
              {uploading ? <span className="flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</span>
                : fileUrl ? <span className="flex items-center justify-center gap-2"><CheckCircle2 className="w-4 h-4" /> File attached</span>
                : <span className="flex items-center justify-center gap-2"><Upload className="w-4 h-4" /> Upload PDF/Image</span>}
            </div>
          </label>
          {fileUrl && <a href={fileUrl} target="_blank" rel="noreferrer"><Button type="button" variant="outline" size="icon" className="rounded-xl"><Eye className="w-4 h-4" /></Button></a>}
        </div>
      </div>
      <div>
        <Label className="text-xs">Notes</Label>
        <textarea className="w-full mt-1 rounded-xl border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
          rows={2} value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
      </div>
      <div className="flex justify-end gap-3 pt-1">
        <Button type="button" variant="outline" className="rounded-xl" onClick={onClose}>Cancel</Button>
        <Button type="submit" className="rounded-xl gap-2" disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          {invoice?.id ? "Save Changes" : "Add Invoice"}
        </Button>
      </div>
    </form>
  );
}

export default function AccountsPayable() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [actionDialog, setActionDialog] = useState(null); // invoice
  const [formDialog, setFormDialog] = useState(null);     // null | invoice | "new"
  const [viewDialog, setViewDialog] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [bulkSelected, setBulkSelected] = useState(new Set());
  const [bulkAction, setBulkAction] = useState("");

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices"],
    queryFn: () => base44.entities.Invoice.list("-created_date", 500),
  });

  const deleteInvoice = useMutation({
    mutationFn: (id) => base44.entities.Invoice.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["invoices"] }),
  });

  const updateInvoice = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Invoice.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["invoices"] }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["invoices"] });

  const today = new Date();
  const soonDate = addDays(today, 7);

  const filtered = useMemo(() => invoices.filter(inv => {
    const matchSearch = !search || inv.vendor?.toLowerCase().includes(search.toLowerCase()) || inv.invoice_number?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || inv.status === filterStatus;
    const matchType = filterType === "all" || inv.cost_type === filterType;
    return matchSearch && matchStatus && matchType;
  }), [invoices, search, filterStatus, filterType]);

  const stats = useMemo(() => {
    const pending = invoices.filter(i => i.status === "Pending");
    const approved = invoices.filter(i => i.status === "Approved");
    const overdue = invoices.filter(i => ["Pending","Approved"].includes(i.status) && i.due_date && isBefore(parseISO(i.due_date), today));
    const dueSoon = invoices.filter(i => ["Pending","Approved"].includes(i.status) && i.due_date && !isBefore(parseISO(i.due_date), today) && isBefore(parseISO(i.due_date), soonDate));
    const scheduled = invoices.filter(i => i.status === "Scheduled");
    const paidThisMonth = invoices.filter(i => i.status === "Paid" && i.payment_date?.startsWith(format(today, "yyyy-MM")));
    return {
      totalOwed: [...pending, ...approved].reduce((s, i) => s + (i.total_amount || 0), 0),
      overdueAmount: overdue.reduce((s, i) => s + (i.total_amount || 0), 0),
      overdueCount: overdue.length,
      dueSoonCount: dueSoon.length,
      dueSoonAmount: dueSoon.reduce((s, i) => s + (i.total_amount || 0), 0),
      scheduledAmount: scheduled.reduce((s, i) => s + (i.total_amount || 0), 0),
      paidThisMonth: paidThisMonth.reduce((s, i) => s + (i.total_amount || 0), 0),
      pendingApproval: pending.length,
    };
  }, [invoices]);

  const handleBulkApprove = async () => {
    for (const id of bulkSelected) {
      await base44.entities.Invoice.update(id, { status: "Approved", approved_at: new Date().toISOString() });
    }
    toast.success(`${bulkSelected.size} invoice(s) approved`);
    setBulkSelected(new Set());
    invalidate();
  };

  const handleAIUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    toast.info("Digitizing invoice with AI...");
    const uploaded = await base44.integrations.Core.UploadFile({ file });
    const rawText = await base44.integrations.Core.InvokeLLM({
      prompt: `Extract invoice data from this document. Return ONLY valid JSON:
{"vendor":"","invoice_number":"","invoice_date":"YYYY-MM-DD","due_date":"YYYY-MM-DD","total_amount":0,"cost_type":"Food","notes":"","line_items":[{"item_name":"","quantity":1,"unit":"","unit_price":0,"line_total":0}]}
Extract every line item. Return raw JSON only, no markdown.`,
      file_urls: [uploaded.file_url],
      model: "claude_sonnet_4_6",
    });
    const json = typeof rawText === "string" ? rawText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim() : JSON.stringify(rawText);
    const data = JSON.parse(json);
    const parsedLineItems = Array.isArray(data.line_items) ? data.line_items : [];
    const saved = await base44.entities.Invoice.create({
      vendor: data.vendor || "",
      invoice_number: data.invoice_number || "",
      invoice_date: data.invoice_date || "",
      due_date: data.due_date || "",
      total_amount: data.total_amount || 0,
      cost_type: data.cost_type || "Food",
      notes: data.notes || "",
      status: "Pending",
      file_url: uploaded.file_url,
    });
    if (parsedLineItems.length > 0) {
      await base44.entities.InvoiceLineItem.bulkCreate(parsedLineItems.map(li => ({
        ...li, invoice_id: saved.id, invoice_date: data.invoice_date, vendor: data.vendor, cost_type: data.cost_type,
      })));
    }
    toast.success("Invoice digitized and ready for approval!");
    setUploading(false);
    invalidate();
    e.target.value = "";
  };

  const isOverdue = (inv) => ["Pending","Approved"].includes(inv.status) && inv.due_date && isBefore(parseISO(inv.due_date), today);
  const isDueSoon = (inv) => ["Pending","Approved"].includes(inv.status) && inv.due_date && !isBefore(parseISO(inv.due_date), today) && isBefore(parseISO(inv.due_date), soonDate);

  const toggleSelect = (id) => setBulkSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Accounts Payable</h1>
          <p className="text-muted-foreground text-sm mt-1">Digitize, approve, schedule, and pay all vendor invoices & bills</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <label className="cursor-pointer">
            <input type="file" className="hidden" accept=".pdf,.png,.jpg,.jpeg" onChange={handleAIUpload} disabled={uploading} />
            <Button variant="outline" className="rounded-xl gap-2" asChild disabled={uploading}>
              <span>{uploading ? <><Loader2 className="w-4 h-4 animate-spin" /> Scanning...</> : <><Upload className="w-4 h-4" /> Digitize Invoice</>}</span>
            </Button>
          </label>
          <Button className="rounded-xl gap-2" onClick={() => setFormDialog("new")}>
            <Plus className="w-4 h-4" /> Add Bill
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card rounded-2xl border border-border p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1"><DollarSign className="w-3 h-3" /> Total Owed</p>
          <p className="text-2xl font-display font-bold text-foreground mt-1">${stats.totalOwed.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{stats.pendingApproval} awaiting approval</p>
        </div>
        <div className={`bg-card rounded-2xl border p-4 ${stats.overdueCount > 0 ? "border-red-500/40" : "border-border"}`}>
          <p className="text-xs text-muted-foreground flex items-center gap-1"><AlertTriangle className="w-3 h-3 text-red-400" /> Overdue</p>
          <p className={`text-2xl font-display font-bold mt-1 ${stats.overdueCount > 0 ? "text-red-400" : "text-foreground"}`}>${stats.overdueAmount.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{stats.overdueCount} invoice{stats.overdueCount !== 1 ? "s" : ""}</p>
        </div>
        <div className="bg-card rounded-2xl border border-border p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1"><CalendarClock className="w-3 h-3 text-amber-400" /> Due This Week</p>
          <p className="text-2xl font-display font-bold text-amber-400 mt-1">${stats.dueSoonAmount.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{stats.dueSoonCount} invoice{stats.dueSoonCount !== 1 ? "s" : ""}</p>
        </div>
        <div className="bg-card rounded-2xl border border-border p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1"><CheckCheck className="w-3 h-3 text-green-400" /> Paid This Month</p>
          <p className="text-2xl font-display font-bold text-green-400 mt-1">${stats.paidThisMonth.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-0.5">${stats.scheduledAmount.toFixed(2)} scheduled</p>
        </div>
      </div>

      {/* Filters + Bulk */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input className="pl-9 rounded-xl w-56" placeholder="Search vendor..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="rounded-xl w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {Object.keys(STATUS_CONFIG).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="rounded-xl w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {COST_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {bulkSelected.size > 0 && (
          <div className="flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-xl px-3 py-2">
            <span className="text-sm font-medium text-primary">{bulkSelected.size} selected</span>
            <Button size="sm" className="rounded-lg gap-1 h-7" onClick={handleBulkApprove}>
              <CheckCircle2 className="w-3 h-3" /> Approve All
            </Button>
            <Button size="sm" variant="ghost" className="rounded-lg h-7 text-muted-foreground" onClick={() => setBulkSelected(new Set())}>Clear</Button>
          </div>
        )}
      </div>

      {/* Invoice Table */}
      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-12 text-center">
          <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="font-heading font-semibold text-foreground">No invoices found</p>
          <p className="text-muted-foreground text-sm mt-1">Upload or add your first bill above</p>
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="w-10 px-3 py-3"><input type="checkbox" className="rounded" onChange={(e) => {
                    if (e.target.checked) setBulkSelected(new Set(filtered.filter(i => i.status === "Pending").map(i => i.id)));
                    else setBulkSelected(new Set());
                  }} /></th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Vendor</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Invoice #</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Type</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Amount</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Due Date</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((inv) => (
                  <tr key={inv.id} className={`hover:bg-muted/20 transition-colors ${isOverdue(inv) ? "bg-red-500/5" : ""}`}>
                    <td className="px-3 py-3">
                      {inv.status === "Pending" && (
                        <input type="checkbox" className="rounded" checked={bulkSelected.has(inv.id)} onChange={() => toggleSelect(inv.id)} />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />
                        <div>
                          <p className="font-medium text-foreground">{inv.vendor}</p>
                          {inv.payment_method && inv.status === "Paid" && <p className="text-xs text-muted-foreground">{inv.payment_method} {inv.payment_reference ? `· ${inv.payment_reference}` : ""}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{inv.invoice_number || "—"}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-lg bg-secondary text-secondary-foreground text-xs">{inv.cost_type || "—"}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-foreground">${inv.total_amount?.toFixed(2) || "—"}</td>
                    <td className="px-4 py-3">
                      {inv.due_date ? (
                        <span className={`flex items-center gap-1 text-sm ${isOverdue(inv) ? "text-red-400 font-semibold" : isDueSoon(inv) ? "text-amber-400 font-semibold" : "text-muted-foreground"}`}>
                          {isOverdue(inv) && <AlertTriangle className="w-3 h-3" />}
                          {inv.due_date}
                        </span>
                      ) : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        {inv.file_url && (
                          <a href={inv.file_url} target="_blank" rel="noreferrer">
                            <Button variant="ghost" size="icon" className="h-7 w-7"><FileText className="w-3.5 h-3.5" /></Button>
                          </a>
                        )}
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setFormDialog(inv)}><PenLine className="w-3.5 h-3.5" /></Button>
                        {!["Paid", "Void"].includes(inv.status) && (
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-primary hover:text-primary" onClick={() => setActionDialog(inv)}>
                            <CreditCard className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deleteInvoice.mutate(inv.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-border bg-muted/30 flex items-center justify-between text-xs text-muted-foreground">
            <span>{filtered.length} invoice{filtered.length !== 1 ? "s" : ""}</span>
            <span className="font-bold text-foreground">Total: ${filtered.reduce((s, i) => s + (i.total_amount || 0), 0).toFixed(2)}</span>
          </div>
        </div>
      )}

      {/* Approve/Pay Dialog */}
      <Dialog open={!!actionDialog} onOpenChange={() => setActionDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Approve & Pay Invoice</DialogTitle>
          </DialogHeader>
          {actionDialog && (
            <ApprovePayDialog
              invoice={actionDialog}
              onClose={() => setActionDialog(null)}
              onSaved={invalidate}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Add/Edit Dialog */}
      <Dialog open={!!formDialog} onOpenChange={() => setFormDialog(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{formDialog === "new" ? "Add Bill / Invoice" : "Edit Invoice"}</DialogTitle>
          </DialogHeader>
          {formDialog && (
            <InvoiceFormDialog
              invoice={formDialog === "new" ? null : formDialog}
              onClose={() => setFormDialog(null)}
              onSaved={invalidate}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}