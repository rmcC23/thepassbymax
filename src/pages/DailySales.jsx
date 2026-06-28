import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfMonth, endOfMonth, parseISO, isWithinInterval, startOfWeek, endOfWeek } from "date-fns";
import { Plus, DollarSign, TrendingUp, Users, Pencil, Trash2, Download, FileSpreadsheet, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

const BLANK = { date: format(new Date(), "yyyy-MM-dd"), food_sales: "", beverage_sales: "", liquor_sales: "", other_sales: "", covers: "", notes: "" };

export default function DailySalesPage() {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const qc = useQueryClient();

  const { data: sales = [], isLoading } = useQuery({ queryKey: ["daily-sales"], queryFn: () => base44.entities.DailySales.list("-date", 365) });

  const save = useMutation({
    mutationFn: (d) => {
      const total = (parseFloat(d.food_sales) || 0) + (parseFloat(d.beverage_sales) || 0) + (parseFloat(d.liquor_sales) || 0) + (parseFloat(d.other_sales) || 0);
      const covers = parseFloat(d.covers) || 0;
      const data = { ...d, total_sales: total, avg_check: covers > 0 ? total / covers : 0 };
      return editing ? base44.entities.DailySales.update(editing.id, data) : base44.entities.DailySales.create(data);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["daily-sales"] }); setShowForm(false); setEditing(null); setForm(BLANK); toast.success("Sales saved!"); }
  });
  const remove = useMutation({ mutationFn: (id) => base44.entities.DailySales.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["daily-sales"] }) });

  const now = new Date();
  const monthStart = startOfMonth(now); const monthEnd = endOfMonth(now);
  const weekStart = startOfWeek(now, { weekStartsOn: 1 }); const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const monthSales = sales.filter(s => { try { return isWithinInterval(parseISO(s.date), { start: monthStart, end: monthEnd }); } catch { return false; } });
  const weekSales = sales.filter(s => { try { return isWithinInterval(parseISO(s.date), { start: weekStart, end: weekEnd }); } catch { return false; } });
  const monthTotal = monthSales.reduce((s, e) => s + (e.total_sales || 0), 0);
  const weekTotal = weekSales.reduce((s, e) => s + (e.total_sales || 0), 0);
  const avgCheck = sales.length > 0 ? sales.filter(s => s.avg_check > 0).reduce((s, e, _, a) => s + e.avg_check / a.length, 0) : 0;

  const openEdit = (s) => { setEditing(s); setForm({ ...BLANK, ...s, food_sales: s.food_sales || "", beverage_sales: s.beverage_sales || "", liquor_sales: s.liquor_sales || "", other_sales: s.other_sales || "", covers: s.covers || "" }); setShowForm(true); };

  const exportSalesCSV = () => {
    const rows = [
      ["Daily Sales Report", `Generated ${format(new Date(), "MMMM d, yyyy")}`],
      [],
      ["SUMMARY"],
      ["Total Sales", `$${sales.reduce((sum, s) => sum + (s.total_sales || 0), 0).toFixed(2)}`],
      ["Total Covers", sales.reduce((sum, s) => sum + (s.covers || 0), 0)],
      ["Average Check", `$${(sales.reduce((sum, s) => sum + (s.avg_check || 0), 0) / (sales.filter(s => s.avg_check > 0).length || 1)).toFixed(2)}`],
      [],
      ["DAILY BREAKDOWN"],
      ["Date", "Food Sales", "Beverage Sales", "Liquor Sales", "Other Sales", "Total Sales", "Covers", "Avg Check", "Notes"],
    ];
    
    sales.forEach(s => {
      rows.push([
        s.date,
        `$${(s.food_sales || 0).toFixed(2)}`,
        `$${(s.beverage_sales || 0).toFixed(2)}`,
        `$${(s.liquor_sales || 0).toFixed(2)}`,
        `$${(s.other_sales || 0).toFixed(2)}`,
        `$${(s.total_sales || 0).toFixed(2)}`,
        s.covers || 0,
        `$${(s.avg_check || 0).toFixed(2)}`,
        s.notes || "",
      ]);
    });

    const csvContent = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `daily-sales-report-${format(new Date(), "yyyy-MM")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Sales report exported!");
  };

  const exportSalesPDF = async () => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 20;

    const addLine = (text, x = 14, fontSize = 10, bold = false) => {
      doc.setFontSize(fontSize);
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.text(text, x, y);
      y += fontSize * 0.6 + 2;
    };

    doc.setFillColor(245, 245, 245);
    doc.rect(0, 0, pageWidth, 18, "F");
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Daily Sales Report", 14, 12);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${format(new Date(), "MMMM d, yyyy")}`, pageWidth - 14, 12, { align: "right" });
    y = 26;

    addLine("SUMMARY", 14, 11, true);
    doc.setDrawColor(200, 200, 200);
    doc.line(14, y, pageWidth - 14, y);
    y += 5;
    
    const totalSales = sales.reduce((sum, s) => sum + (s.total_sales || 0), 0);
    const totalCovers = sales.reduce((sum, s) => sum + (s.covers || 0), 0);
    const avgCheck = sales.reduce((sum, s) => sum + (s.avg_check || 0), 0) / (sales.filter(s => s.avg_check > 0).length || 1);
    
    addLine(`Total Sales:`, 14, 10);
    addLine(`$${totalSales.toFixed(2)}`, 80, 10, true);
    y -= 8;
    addLine(`Total Covers:`, 14, 10);
    addLine(`${totalCovers}`, 80, 10, true);
    y -= 8;
    addLine(`Average Check:`, 14, 10);
    addLine(`$${avgCheck.toFixed(2)}`, 80, 10, true);
    y += 6;

    addLine("DAILY BREAKDOWN", 14, 11, true);
    doc.setDrawColor(200, 200, 200);
    doc.line(14, y, pageWidth - 14, y);
    y += 5;

    doc.setFillColor(240, 240, 240);
    doc.rect(14, y - 4, pageWidth - 28, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text("Date", 16, y);
    doc.text("Total", pageWidth - 30, y, { align: "right" });
    doc.text("Covers", pageWidth - 55, y, { align: "right" });
    y += 6;

    sales.slice(0, 50).forEach(s => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(s.date, 16, y);
      doc.setFont("helvetica", "bold");
      doc.text(`$${(s.total_sales || 0).toFixed(2)}`, pageWidth - 30, y, { align: "right" });
      doc.setFont("helvetica", "normal");
      doc.text(String(s.covers || 0), pageWidth - 55, y, { align: "right" });
      y += 6;
    });

    doc.save(`daily-sales-report-${format(new Date(), "yyyy-MM")}.pdf`);
    toast.success("Sales report exported!");
  };

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Daily Sales</h1>
          <p className="text-muted-foreground text-sm mt-1">Log daily revenue to calculate accurate cost percentages</p>
        </div>
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="rounded-xl gap-2" disabled={isLoading}>
                <Download className="w-4 h-4" /> Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={exportSalesCSV} className="gap-2">
                <FileSpreadsheet className="w-4 h-4" /> Download CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={exportSalesPDF} className="gap-2">
                <FileText className="w-4 h-4" /> Download PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button className="rounded-xl gap-2" onClick={() => { setEditing(null); setForm(BLANK); setShowForm(true); }}><Plus className="w-4 h-4" /> Log Sales</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "This Week", value: `$${weekTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: TrendingUp },
          { label: "This Month", value: `$${monthTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: DollarSign },
          { label: "Avg Check", value: avgCheck > 0 ? `$${avgCheck.toFixed(2)}` : "—", icon: Users },
          { label: "Days Logged", value: sales.length, icon: DollarSign },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="bg-card border border-border rounded-2xl p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold font-display text-foreground mt-1">{value}</p>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="px-5 py-3 bg-muted/40 border-b border-border">
          <h2 className="font-semibold text-sm text-foreground">Sales History</h2>
        </div>
        {isLoading ? <div className="h-32 animate-pulse bg-muted m-4 rounded-xl" /> : sales.length === 0 ? (
          <div className="p-10 text-center text-muted-foreground">
            <DollarSign className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p>No sales logged yet. Add your first day above.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {sales.slice(0, 30).map(s => (
              <div key={s.id} className="flex items-center gap-4 px-5 py-3 hover:bg-muted/20">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-foreground">{s.date}</p>
                  <div className="flex gap-3 text-xs text-muted-foreground flex-wrap">
                    {s.food_sales > 0 && <span>Food ${s.food_sales.toFixed(2)}</span>}
                    {s.beverage_sales > 0 && <span>Bev ${s.beverage_sales.toFixed(2)}</span>}
                    {s.liquor_sales > 0 && <span>Liquor ${s.liquor_sales.toFixed(2)}</span>}
                    {s.covers > 0 && <span>{s.covers} covers</span>}
                    {s.avg_check > 0 && <span>Avg ${s.avg_check.toFixed(2)}</span>}
                  </div>
                </div>
                <p className="font-bold text-foreground">${(s.total_sales || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(s)}><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove.mutate(s.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="font-display text-xl">{editing ? "Edit Sales" : "Log Daily Sales"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-xs">Date</Label><Input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Food Sales $</Label><Input type="number" step="0.01" value={form.food_sales} onChange={e => setForm(p => ({ ...p, food_sales: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Beverage Sales $</Label><Input type="number" step="0.01" value={form.beverage_sales} onChange={e => setForm(p => ({ ...p, beverage_sales: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Liquor Sales $</Label><Input type="number" step="0.01" value={form.liquor_sales} onChange={e => setForm(p => ({ ...p, liquor_sales: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Other Sales $</Label><Input type="number" step="0.01" value={form.other_sales} onChange={e => setForm(p => ({ ...p, other_sales: e.target.value }))} className="rounded-xl mt-1" /></div>
            </div>
            <div><Label className="text-xs">Covers (guests served)</Label><Input type="number" value={form.covers} onChange={e => setForm(p => ({ ...p, covers: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Notes</Label><Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div className="bg-muted rounded-xl p-3 text-sm">
              <span className="text-muted-foreground">Total: </span>
              <span className="font-bold text-foreground">
                ${((parseFloat(form.food_sales) || 0) + (parseFloat(form.beverage_sales) || 0) + (parseFloat(form.liquor_sales) || 0) + (parseFloat(form.other_sales) || 0)).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button className="rounded-xl" onClick={() => save.mutate(form)} disabled={save.isPending}>Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}