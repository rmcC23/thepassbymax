import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfMonth, endOfMonth, parseISO, isWithinInterval, subMonths } from "date-fns";
import { Plus, Trash2, TrendingUp, TrendingDown, DollarSign, ChevronLeft, ChevronRight, Mail, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

const EXPENSE_CATEGORIES = ["Rent", "Utilities", "Insurance", "Marketing", "Repairs & Maintenance", "Linen & Laundry", "Credit Card Fees", "Professional Fees", "Other"];

function PLRow({ label, value, isTotal, isSubtotal, isNegative, pct }) {
  return (
    <div className={`flex items-center justify-between py-2 ${isTotal ? "border-t-2 border-foreground mt-1 pt-3" : isSubtotal ? "border-t border-border mt-1 pt-2" : ""}`}>
      <span className={`text-sm ${isTotal ? "font-bold text-foreground" : isSubtotal ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{label}</span>
      <div className="flex items-center gap-3">
        {pct != null && <span className="text-xs text-muted-foreground">{pct}%</span>}
        <span className={`text-sm font-${isTotal || isSubtotal ? "bold" : "medium"} ${isNegative ? "text-destructive" : isTotal || isSubtotal ? "text-foreground" : "text-foreground"}`}>
          {value < 0 ? "-" : ""}${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      </div>
    </div>
  );
}

export default function ProfitLoss() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expenseForm, setExpenseForm] = useState({ category: "Rent", description: "", amount: "", notes: "" });
  const [emailDialog, setEmailDialog] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [sending, setSending] = useState(false);
  const qc = useQueryClient();

  const monthKey = format(currentDate, "yyyy-MM");
  const monthLabel = format(currentDate, "MMMM yyyy");
  const mStart = startOfMonth(currentDate);
  const mEnd = endOfMonth(currentDate);

  const inMonth = (dateStr) => {
    if (!dateStr) return false;
    try { return isWithinInterval(parseISO(dateStr), { start: mStart, end: mEnd }); } catch { return false; }
  };

  const { data: allSales = [] } = useQuery({ queryKey: ["pl-sales"], queryFn: () => base44.entities.DailySales.list("-date", 1000) });
  const { data: allInvoices = [] } = useQuery({ queryKey: ["pl-invoices"], queryFn: () => base44.entities.Invoice.list("-invoice_date", 1000) });
  const { data: allTimeEntries = [] } = useQuery({ queryKey: ["pl-time"], queryFn: () => base44.entities.TimeEntry.list("-date", 1000) });
  const { data: allExpenses = [] } = useQuery({ queryKey: ["pl-expenses"], queryFn: () => base44.entities.OtherExpense.list("-month_key", 500) });

  const addExpense = useMutation({
    mutationFn: (d) => base44.entities.OtherExpense.create({ ...d, month_key: monthKey, amount: parseFloat(d.amount) || 0 }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["pl-expenses"] }); setShowExpenseForm(false); setExpenseForm({ category: "Rent", description: "", amount: "", notes: "" }); toast.success("Expense added!"); }
  });
  const removeExpense = useMutation({
    mutationFn: (id) => base44.entities.OtherExpense.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pl-expenses"] })
  });

  // --- Calculations ---
  const monthSales = allSales.filter(s => inMonth(s.date));
  const totalRevenue = monthSales.reduce((s, e) => s + (e.total_sales || 0), 0);
  const foodRevenue = monthSales.reduce((s, e) => s + (e.food_sales || 0), 0);
  const bevRevenue = monthSales.reduce((s, e) => s + (e.beverage_sales || 0) + (e.liquor_sales || 0), 0);
  const otherRevenue = monthSales.reduce((s, e) => s + (e.other_sales || 0), 0);

  const monthInvoices = allInvoices.filter(i => inMonth(i.invoice_date || (i.created_date || "").slice(0, 10)));
  const foodCOGS = monthInvoices.filter(i => (i.cost_type || "Food") === "Food").reduce((s, i) => s + (i.total_amount || 0), 0);
  const liquorCOGS = monthInvoices.filter(i => i.cost_type === "Liquor").reduce((s, i) => s + (i.total_amount || 0), 0);
  const totalCOGS = foodCOGS + liquorCOGS;

  const grossProfit = totalRevenue - totalCOGS;
  const grossMargin = totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(1) : 0;

  const monthLabor = allTimeEntries.filter(e => inMonth(e.date)).reduce((s, e) => s + ((e.hours_worked || 0) * (e.hourly_rate || 0)), 0);
  const primeCoast = totalCOGS + monthLabor;
  const primeCostPct = totalRevenue > 0 ? ((primeCoast / totalRevenue) * 100).toFixed(1) : 0;

  const monthExpenses = allExpenses.filter(e => e.month_key === monthKey);
  const expensesByCategory = EXPENSE_CATEGORIES.reduce((acc, cat) => {
    acc[cat] = monthExpenses.filter(e => e.category === cat).reduce((s, e) => s + (e.amount || 0), 0);
    return acc;
  }, {});
  const totalOtherExpenses = monthExpenses.reduce((s, e) => s + (e.amount || 0), 0);

  const totalOperatingExpenses = monthLabor + totalOtherExpenses;
  const operatingIncome = grossProfit - totalOperatingExpenses;
  const netMargin = totalRevenue > 0 ? ((operatingIncome / totalRevenue) * 100).toFixed(1) : 0;

  const pct = (val) => totalRevenue > 0 ? ((val / totalRevenue) * 100).toFixed(1) : null;

  const handleEmail = async (e) => {
    e.preventDefault();
    setSending(true);
    const fmt = (n) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const pctStr = (val) => totalRevenue > 0 ? ` (${((val / totalRevenue) * 100).toFixed(1)}%)` : "";

    const expenseLines = EXPENSE_CATEGORIES.filter(c => expensesByCategory[c] > 0)
      .map(c => `  ${c.padEnd(28)} ${fmt(expensesByCategory[c])}`).join("\n");

    const body = `PROFIT & LOSS STATEMENT
${monthLabel}
${"═".repeat(42)}

REVENUE
${"─".repeat(42)}
  Food Sales               ${fmt(foodRevenue)}
  Beverage & Liquor        ${fmt(bevRevenue)}
  Other                    ${fmt(otherRevenue)}
  TOTAL REVENUE            ${fmt(totalRevenue)}

COST OF GOODS SOLD
${"─".repeat(42)}
  Food Cost                ${fmt(foodCOGS)}${pctStr(foodCOGS)}
  Liquor Cost              ${fmt(liquorCOGS)}${pctStr(liquorCOGS)}
  TOTAL COGS               ${fmt(totalCOGS)}${pctStr(totalCOGS)}

GROSS PROFIT               ${fmt(grossProfit)} (${grossMargin}%)

OPERATING EXPENSES
${"─".repeat(42)}
  Labor                    ${fmt(monthLabor)}${pctStr(monthLabor)}
${expenseLines ? expenseLines + "\n" : ""}  TOTAL OPERATING EXP      ${fmt(totalOperatingExpenses)}${pctStr(totalOperatingExpenses)}

PRIME COST                 ${fmt(primeCoast)} (${primeCostPct}%)

${"═".repeat(42)}
NET OPERATING INCOME       ${fmt(operatingIncome)} (${netMargin}%)
${"═".repeat(42)}

Generated by Yes, Chef!`;

    await base44.integrations.Core.SendEmail({ to: emailTo, subject: `P&L Report — ${monthLabel}`, body });
    toast.success(`P&L sent to ${emailTo}`);
    setSending(false);
    setEmailDialog(false);
    setEmailTo("");
  };

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">P&L Report</h1>
          <p className="text-muted-foreground text-sm mt-1">Profit & Loss statement from your operational data</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-xl gap-2" onClick={() => setEmailDialog(true)}>
            <Mail className="w-4 h-4" /> Email Report
          </Button>
          <Button className="rounded-xl gap-2" onClick={() => setShowExpenseForm(true)}>
            <Plus className="w-4 h-4" /> Add Expense
          </Button>
        </div>
      </div>

      {/* Month selector */}
      <div className="flex items-center gap-3 bg-card border border-border rounded-2xl px-4 py-3 w-fit">
        <button onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="p-1 hover:bg-muted rounded-lg"><ChevronLeft className="w-4 h-4" /></button>
        <span className="font-semibold text-foreground min-w-32 text-center">{monthLabel}</span>
        <button onClick={() => setCurrentDate(subMonths(currentDate, -1))} className="p-1 hover:bg-muted rounded-lg"><ChevronRight className="w-4 h-4" /></button>
      </div>

      {/* KPI summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total Revenue", value: `$${totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 0 })}`, color: "text-foreground" },
          { label: "Gross Profit", value: `$${grossProfit.toLocaleString("en-US", { minimumFractionDigits: 0 })}`, sub: `${grossMargin}% margin`, color: grossProfit >= 0 ? "text-green-600" : "text-destructive" },
          { label: "Prime Cost", value: `${primeCostPct}%`, sub: `$${primeCoast.toLocaleString("en-US", { minimumFractionDigits: 0 })}`, color: parseFloat(primeCostPct) > 65 ? "text-destructive" : "text-foreground" },
          { label: "Net Income", value: `$${operatingIncome.toLocaleString("en-US", { minimumFractionDigits: 0 })}`, sub: `${netMargin}% margin`, color: operatingIncome >= 0 ? "text-green-600" : "text-destructive" },
        ].map(({ label, value, sub, color }) => (
          <div key={label} className="bg-card border border-border rounded-2xl p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-xl font-bold font-display mt-1 ${color}`}>{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
          </div>
        ))}
      </div>

      {/* P&L Statement */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-1">
        <h2 className="font-heading font-semibold text-foreground mb-4">Statement of Operations — {monthLabel}</h2>

        {/* Revenue */}
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pt-2">Revenue</p>
        {foodRevenue > 0 && <PLRow label="Food Sales" value={foodRevenue} pct={pct(foodRevenue)} />}
        {bevRevenue > 0 && <PLRow label="Beverage & Liquor Sales" value={bevRevenue} pct={pct(bevRevenue)} />}
        {otherRevenue > 0 && <PLRow label="Other Sales" value={otherRevenue} pct={pct(otherRevenue)} />}
        <PLRow label="Total Revenue" value={totalRevenue} isSubtotal pct="100.0" />

        {/* COGS */}
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pt-4">Cost of Goods Sold</p>
        {foodCOGS > 0 && <PLRow label="Food Cost" value={foodCOGS} isNegative pct={pct(foodCOGS)} />}
        {liquorCOGS > 0 && <PLRow label="Liquor Cost" value={liquorCOGS} isNegative pct={pct(liquorCOGS)} />}
        <PLRow label="Total COGS" value={totalCOGS} isSubtotal isNegative pct={pct(totalCOGS)} />
        <PLRow label="Gross Profit" value={grossProfit} isSubtotal pct={grossMargin} />

        {/* Operating Expenses */}
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pt-4">Operating Expenses</p>
        {monthLabor > 0 && <PLRow label="Labor" value={monthLabor} isNegative pct={pct(monthLabor)} />}
        {EXPENSE_CATEGORIES.filter(c => expensesByCategory[c] > 0).map(cat => (
          <PLRow key={cat} label={cat} value={expensesByCategory[cat]} isNegative pct={pct(expensesByCategory[cat])} />
        ))}
        <PLRow label="Total Operating Expenses" value={totalOperatingExpenses} isSubtotal isNegative pct={pct(totalOperatingExpenses)} />

        {/* Net */}
        <PLRow label="Net Operating Income" value={operatingIncome} isTotal pct={netMargin} />

        {totalRevenue === 0 && (
          <p className="text-center text-sm text-muted-foreground py-4">No sales data for {monthLabel}. Log daily sales to populate this report.</p>
        )}
      </div>

      {/* Other Expenses for this month */}
      {monthExpenses.length > 0 && (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="px-5 py-3 bg-muted/40 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold text-sm text-foreground">Other Expenses — {monthLabel}</h3>
          </div>
          <div className="divide-y divide-border">
            {monthExpenses.map(exp => (
              <div key={exp.id} className="flex items-center gap-3 px-5 py-2.5">
                <div className="flex-1">
                  <p className="text-sm text-foreground">{exp.category}{exp.description ? ` — ${exp.description}` : ""}</p>
                  {exp.notes && <p className="text-xs text-muted-foreground">{exp.notes}</p>}
                </div>
                <p className="font-bold text-sm text-foreground">${(exp.amount || 0).toFixed(2)}</p>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeExpense.mutate(exp.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Expense Dialog */}
      <Dialog open={showExpenseForm} onOpenChange={setShowExpenseForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="font-display text-xl">Add Expense — {monthLabel}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Category</Label>
              <Select value={expenseForm.category} onValueChange={v => setExpenseForm(p => ({ ...p, category: v }))}>
                <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{EXPENSE_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Description</Label><Input value={expenseForm.description} onChange={e => setExpenseForm(p => ({ ...p, description: e.target.value }))} className="rounded-xl mt-1" placeholder="e.g. Monthly lease payment" /></div>
            <div><Label className="text-xs">Amount $</Label><Input type="number" step="0.01" value={expenseForm.amount} onChange={e => setExpenseForm(p => ({ ...p, amount: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div><Label className="text-xs">Notes</Label><Input value={expenseForm.notes} onChange={e => setExpenseForm(p => ({ ...p, notes: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowExpenseForm(false)}>Cancel</Button>
              <Button className="rounded-xl" onClick={() => addExpense.mutate(expenseForm)} disabled={!expenseForm.amount || addExpense.isPending}>Add</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Email Dialog */}
      <Dialog open={emailDialog} onOpenChange={setEmailDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="font-display text-xl">Email P&L Report</DialogTitle></DialogHeader>
          <form onSubmit={handleEmail} className="space-y-3">
            <p className="text-sm text-muted-foreground">Send the {monthLabel} P&L statement to:</p>
            <Input type="email" required value={emailTo} onChange={e => setEmailTo(e.target.value)} placeholder="owner@restaurant.com" className="rounded-xl" />
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => setEmailDialog(false)}>Cancel</Button>
              <Button type="submit" className="rounded-xl gap-2" disabled={sending}>
                {sending ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : <><Mail className="w-4 h-4" /> Send</>}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}