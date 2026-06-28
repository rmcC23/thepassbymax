import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, addWeeks,
  format, parseISO, isWithinInterval, getYear, startOfYear, endOfYear,
  subMonths, getQuarter, startOfQuarter, endOfQuarter
} from "date-fns";
import { Download, FileText, FileSpreadsheet, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { exportCSV, exportPDF } from "@/utils/exportReport";

const fmt$ = (n) => `$${(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtPct = (cost, sales) => sales > 0 ? `${((cost / sales) * 100).toFixed(2)}%` : "#DIV/0!";
const pctColor = (cost, sales) => {
  if (sales <= 0) return "text-muted-foreground";
  const p = (cost / sales) * 100;
  if (p > 35) return "text-red-400 font-bold";
  if (p > 28) return "text-yellow-400";
  return "text-green-400";
};

function getWeeksInMonth(date) {
  const monthStart = startOfMonth(date);
  const monthEnd = endOfMonth(date);
  const weeks = [];
  let current = startOfWeek(monthStart, { weekStartsOn: 1 });
  while (current <= monthEnd) {
    const weekEnd = endOfWeek(current, { weekStartsOn: 1 });
    weeks.push({
      start: current,
      end: weekEnd > monthEnd ? monthEnd : weekEnd,
      label: `${format(current, "M/d")} – ${format(weekEnd > monthEnd ? monthEnd : weekEnd, "M/d")}`,
    });
    current = addWeeks(current, 1);
  }
  return weeks;
}

function getInvoiceDate(inv) {
  const raw = inv.invoice_date || inv.created_date?.slice(0, 10);
  if (!raw) return null;
  try { return parseISO(raw); } catch { return null; }
}

function getSaleDate(s) {
  if (!s.date) return null;
  try { return parseISO(s.date); } catch { return null; }
}

function sumInvoices(invoices) {
  return invoices.reduce((s, i) => s + (i.total_amount || 0), 0);
}

function sumSales(sales) {
  return sales.reduce((s, i) => s + (i.total_sales || 0), 0);
}

function filterByInterval(items, start, end, getDate) {
  return items.filter(item => {
    const d = getDate(item);
    return d && isWithinInterval(d, { start, end });
  });
}

function SummaryBox({ label, fbTotals, fbCosts }) {
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="bg-muted/40 border-b border-border px-3 py-1.5">
        <p className="text-xs font-bold text-foreground uppercase tracking-wide">{label}</p>
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left px-3 py-1.5 text-muted-foreground font-medium">F&B Totals</th>
            <th className="text-right px-3 py-1.5 text-muted-foreground font-medium">F&B Costs</th>
            <th className="text-right px-3 py-1.5 text-muted-foreground font-medium">%</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="px-3 py-2 font-bold text-foreground">{fmt$(fbTotals)}</td>
            <td className="px-3 py-2 font-bold text-foreground text-right">{fmt$(fbCosts)}</td>
            <td className={`px-3 py-2 text-right font-bold ${pctColor(fbCosts, fbTotals)}`}>{fmtPct(fbCosts, fbTotals)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default function FoodCostDashboard() {
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const now = selectedMonth;
  const currentYear = getYear(now);

  const { data: allInvoices = [], isLoading } = useQuery({
    queryKey: ["invoices-food-cost-dash"],
    queryFn: () => base44.entities.Invoice.list("-created_date", 1000),
  });
  const { data: allSales = [] } = useQuery({
    queryKey: ["daily-sales"],
    queryFn: () => base44.entities.DailySales.list("-date", 365),
  });

  const invoices = allInvoices.filter(i => (i.cost_type || "Food") === "Food");

  // Weekly data for selected month
  const weeks = getWeeksInMonth(now);
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const weeklyData = weeks.map(week => {
    const wInvoices = filterByInterval(invoices, week.start, week.end, getInvoiceDate);
    const wSales = filterByInterval(allSales, week.start, week.end, getSaleDate);
    const weekCost = sumInvoices(wInvoices);
    const weekSales = sumSales(wSales);
    return { ...week, cost: weekCost, sales: weekSales };
  });

  // Running monthly totals (accumulated per week row)
  let runningCost = 0;
  let runningSales = 0;
  const weeklyWithMonthly = weeklyData.map(w => {
    runningCost += w.cost;
    runningSales += w.sales;
    return { ...w, monthCost: runningCost, monthSales: runningSales };
  });

  // Month total
  const monthCost = sumInvoices(filterByInterval(invoices, monthStart, monthEnd, getInvoiceDate));
  const monthSales = sumSales(filterByInterval(allSales, monthStart, monthEnd, getSaleDate));

  // Build all months for current year
  const monthlyData = Array.from({ length: 12 }, (_, i) => {
    const mDate = new Date(currentYear, i, 1);
    const mStart = startOfMonth(mDate);
    const mEnd = endOfMonth(mDate);
    const cost = sumInvoices(filterByInterval(invoices, mStart, mEnd, getInvoiceDate));
    const sales = sumSales(filterByInterval(allSales, mStart, mEnd, getSaleDate));
    return { label: format(mDate, "MMMM"), cost, sales, quarter: getQuarter(mDate) };
  });

  // Quarters
  const quarters = [1, 2, 3, 4].map(q => {
    const qMonths = monthlyData.filter(m => m.quarter === q);
    return {
      label: `${q === 1 ? "1st" : q === 2 ? "2nd" : q === 3 ? "3rd" : "4th"} Quarter`,
      cost: qMonths.reduce((s, m) => s + m.cost, 0),
      sales: qMonths.reduce((s, m) => s + m.sales, 0),
    };
  });

  // YTD
  const ytdStart = startOfYear(now);
  const ytdEnd = endOfYear(now);
  const ytdCost = sumInvoices(filterByInterval(invoices, ytdStart, ytdEnd, getInvoiceDate));
  const ytdSales = sumSales(filterByInterval(allSales, ytdStart, ytdEnd, getSaleDate));

  const handleExport = (type) => {
    const payload = { title: "Food Cost Report", costType: "Food", weeklyData, monthlyData, ytdTotal: ytdCost, monthTotal: monthCost, now };
    if (type === "csv") exportCSV(payload);
    else exportPDF(payload);
  };

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Food Cost Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Weekly & monthly F&B cost tracking with cost %</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-card border border-border rounded-xl px-2 py-1">
            <button onClick={() => setSelectedMonth(m => subMonths(m, 1))} className="p-1 hover:bg-muted rounded-lg">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold min-w-[120px] text-center">{format(now, "MMMM yyyy")}</span>
            <button onClick={() => setSelectedMonth(m => {
              const next = new Date(m.getFullYear(), m.getMonth() + 1);
              return next > new Date() ? m : next;
            })} className="p-1 hover:bg-muted rounded-lg">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="rounded-xl gap-2" disabled={isLoading}>
                <Download className="w-4 h-4" /> Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport("pdf")} className="gap-2">
                <FileText className="w-4 h-4" /> Download PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport("csv")} className="gap-2">
                <FileSpreadsheet className="w-4 h-4" /> Download CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-6">
        {/* LEFT: Main spreadsheet-style table */}
        <div className="flex-1 min-w-0 space-y-4">

          {/* Column header */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="bg-muted/50 border-b border-border px-4 py-2">
              <p className="text-sm font-bold text-foreground">{format(now, "MMMM yyyy")} — Weekly Breakdown</p>
            </div>

            {isLoading ? (
              <div className="p-4 space-y-3">
                {[0,1,2,3].map(i => <div key={i} className="h-10 bg-muted rounded-xl animate-pulse" />)}
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-4 py-2.5 text-xs text-muted-foreground font-semibold">Week</th>
                    <th className="text-right px-4 py-2.5 text-xs text-muted-foreground font-semibold">Weekly F&B Totals</th>
                    <th className="text-right px-4 py-2.5 text-xs text-muted-foreground font-semibold">Weekly F&B Costs</th>
                    <th className="text-right px-4 py-2.5 text-xs text-muted-foreground font-semibold">%</th>
                    <th className="text-right px-4 py-2.5 text-xs text-muted-foreground font-semibold">Monthly F&B Totals</th>
                    <th className="text-right px-4 py-2.5 text-xs text-muted-foreground font-semibold">Monthly F&B Costs</th>
                    <th className="text-right px-4 py-2.5 text-xs text-muted-foreground font-semibold">%</th>
                  </tr>
                </thead>
                <tbody>
                  {weeklyWithMonthly.map((week, idx) => {
                    const isCurrentWeek = isWithinInterval(new Date(), { start: week.start, end: week.end });
                    return (
                      <tr key={idx} className={`border-b border-border transition-colors ${isCurrentWeek ? "bg-primary/5" : "hover:bg-muted/20"}`}>
                        <td className="px-4 py-3 text-sm text-foreground font-medium whitespace-nowrap">
                          {week.label}
                          {isCurrentWeek && <span className="ml-2 text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">Current</span>}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-sm text-foreground">{fmt$(week.sales)}</td>
                        <td className="px-4 py-3 text-right font-mono text-sm text-foreground">{fmt$(week.cost)}</td>
                        <td className={`px-4 py-3 text-right font-mono text-sm ${pctColor(week.cost, week.sales)}`}>{fmtPct(week.cost, week.sales)}</td>
                        <td className="px-4 py-3 text-right font-mono text-sm text-foreground">{fmt$(week.monthSales)}</td>
                        <td className="px-4 py-3 text-right font-mono text-sm text-foreground">{fmt$(week.monthCost)}</td>
                        <td className={`px-4 py-3 text-right font-mono text-sm ${pctColor(week.monthCost, week.monthSales)}`}>{fmtPct(week.monthCost, week.monthSales)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                {/* Month total row */}
                <tfoot>
                  <tr className="bg-muted/50 border-t-2 border-border">
                    <td className="px-4 py-3 text-sm font-bold text-foreground">Month Total</td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-bold text-foreground">{fmt$(monthSales)}</td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-bold text-foreground">{fmt$(monthCost)}</td>
                    <td className={`px-4 py-3 text-right font-mono text-sm font-bold ${pctColor(monthCost, monthSales)}`}>{fmtPct(monthCost, monthSales)}</td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-bold text-foreground">{fmt$(monthSales)}</td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-bold text-foreground">{fmt$(monthCost)}</td>
                    <td className={`px-4 py-3 text-right font-mono text-sm font-bold ${pctColor(monthCost, monthSales)}`}>{fmtPct(monthCost, monthSales)}</td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>

          {/* Monthly summary table (all 12 months) */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="bg-muted/50 border-b border-border px-4 py-2">
              <p className="text-sm font-bold text-foreground">Monthly Summary — {currentYear}</p>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-2.5 text-xs text-muted-foreground font-semibold">Month</th>
                  <th className="text-right px-4 py-2.5 text-xs text-muted-foreground font-semibold">F&B Totals</th>
                  <th className="text-right px-4 py-2.5 text-xs text-muted-foreground font-semibold">F&B Costs</th>
                  <th className="text-right px-4 py-2.5 text-xs text-muted-foreground font-semibold">%</th>
                </tr>
              </thead>
              <tbody>
                {monthlyData.map((m, i) => {
                  const isCurrent = i === now.getMonth();
                  return (
                    <tr key={i} className={`border-b border-border ${isCurrent ? "bg-primary/5" : "hover:bg-muted/20"}`}>
                      <td className="px-4 py-2.5 text-sm font-medium text-foreground flex items-center gap-2">
                        {m.label}
                        {isCurrent && <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">Current</span>}
                      </td>
                      <td className={`px-4 py-2.5 text-right font-mono text-sm ${m.sales > 0 ? "text-foreground" : "text-muted-foreground/40"}`}>{m.sales > 0 ? fmt$(m.sales) : "—"}</td>
                      <td className={`px-4 py-2.5 text-right font-mono text-sm ${m.cost > 0 ? "text-foreground" : "text-muted-foreground/40"}`}>{m.cost > 0 ? fmt$(m.cost) : "—"}</td>
                      <td className={`px-4 py-2.5 text-right font-mono text-sm ${pctColor(m.cost, m.sales)}`}>{fmtPct(m.cost, m.sales)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT: Quarterly + YTD summary panel */}
        <div className="xl:w-64 space-y-4 shrink-0">
          {quarters.map((q, i) => (
            <SummaryBox key={i} label={q.label} fbTotals={q.sales} fbCosts={q.cost} />
          ))}

          {/* Year End Numbers */}
          <div className="bg-card border border-primary/30 rounded-xl overflow-hidden">
            <div className="bg-primary/10 border-b border-primary/20 px-3 py-1.5">
              <p className="text-xs font-bold text-primary uppercase tracking-wide">Year End Numbers</p>
            </div>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-3 py-1.5 text-muted-foreground font-medium">F&B Totals</th>
                  <th className="text-right px-3 py-1.5 text-muted-foreground font-medium">F&B Costs</th>
                  <th className="text-right px-3 py-1.5 text-muted-foreground font-medium">%</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="px-3 py-2 font-bold text-foreground">{fmt$(ytdSales)}</td>
                  <td className="px-3 py-2 font-bold text-foreground text-right">{fmt$(ytdCost)}</td>
                  <td className={`px-3 py-2 text-right font-bold ${pctColor(ytdCost, ytdSales)}`}>{fmtPct(ytdCost, ytdSales)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Legend */}
          <div className="bg-card border border-border rounded-xl p-3 space-y-1.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Cost % Guide</p>
            <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-green-400 shrink-0" /><span className="text-xs text-muted-foreground">Under 28% — Excellent</span></div>
            <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-yellow-400 shrink-0" /><span className="text-xs text-muted-foreground">28–35% — Watch closely</span></div>
            <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-red-400 shrink-0" /><span className="text-xs text-muted-foreground">Over 35% — Action needed</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}