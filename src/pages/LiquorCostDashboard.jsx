import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, addWeeks,
  format, parseISO, isWithinInterval, getYear, startOfYear, endOfYear, subMonths
} from "date-fns";
import { TrendingUp, DollarSign, CalendarDays, BarChart3, Download, FileText, FileSpreadsheet, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { exportCSV, exportPDF } from "@/utils/exportReport";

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
      label: `${format(current, "MMM d")} – ${format(weekEnd > monthEnd ? monthEnd : weekEnd, "MMM d")}`,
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

function sumInvoices(invoices) {
  return invoices.reduce((s, i) => s + (i.total_amount || 0), 0);
}

export default function LiquorCostDashboard() {
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const now = selectedMonth;
  const currentYear = getYear(now);

  const { data: allInvoices = [], isLoading } = useQuery({
    queryKey: ["invoices-liquor-cost-dash"],
    queryFn: () => base44.entities.Invoice.list("-created_date", 1000),
  });

  const invoices = allInvoices.filter(i => i.cost_type === "Liquor");

  const weeks = getWeeksInMonth(now);

  // Current month invoices grouped by week
  const weeklyData = weeks.map((week) => {
    const weekInvoices = invoices.filter((inv) => {
      const d = getInvoiceDate(inv);
      return d && isWithinInterval(d, { start: week.start, end: week.end });
    });
    return { ...week, invoices: weekInvoices, total: sumInvoices(weekInvoices) };
  });

  // Current month total
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const monthTotal = sumInvoices(
    invoices.filter((inv) => {
      const d = getInvoiceDate(inv);
      return d && isWithinInterval(d, { start: monthStart, end: monthEnd });
    })
  );

  // Year-to-date total
  const yearStart = startOfYear(now);
  const yearEnd = endOfYear(now);
  const ytdTotal = sumInvoices(
    invoices.filter((inv) => {
      const d = getInvoiceDate(inv);
      return d && isWithinInterval(d, { start: yearStart, end: yearEnd });
    })
  );

  const maxWeekTotal = Math.max(...weeklyData.map((w) => w.total), 1);

  const monthlyData = Array.from({ length: 12 }, (_, i) => {
    const monthDate = new Date(currentYear, i, 1);
    const mStart = startOfMonth(monthDate);
    const mEnd = endOfMonth(monthDate);
    const total = sumInvoices(invoices.filter((inv) => {
      const d = getInvoiceDate(inv);
      return d && isWithinInterval(d, { start: mStart, end: mEnd });
    }));
    return { label: format(monthDate, "MMMM yyyy"), total };
  });

  const handleExport = (type) => {
    const payload = { title: "Liquor Cost Report", costType: "Liquor", weeklyData, monthlyData, ytdTotal, monthTotal, now };
    if (type === "csv") exportCSV(payload);
    else exportPDF(payload);
  };

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Liquor Cost Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Invoice-based liquor cost breakdown by week and year</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-card border border-border rounded-xl px-2 py-1">
            <button onClick={() => setSelectedMonth(m => subMonths(m, 1))} className="p-1 hover:bg-muted rounded-lg"><ChevronLeft className="w-4 h-4" /></button>
            <span className="text-sm font-semibold min-w-[110px] text-center">{format(now, "MMMM yyyy")}</span>
            <button onClick={() => setSelectedMonth(m => { const next = new Date(m.getFullYear(), m.getMonth() + 1); return next > new Date() ? m : next; })} className="p-1 hover:bg-muted rounded-lg"><ChevronRight className="w-4 h-4" /></button>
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

      {/* Top Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
              <CalendarDays className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">This Month</p>
              <p className="text-xs text-muted-foreground">{format(now, "MMMM yyyy")}</p>
            </div>
          </div>
          {isLoading ? (
            <div className="h-9 bg-muted rounded-xl animate-pulse w-2/3" />
          ) : (
            <p className="text-3xl font-bold text-foreground">
              ${monthTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          )}
        </div>

        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Year to Date</p>
              <p className="text-xs text-muted-foreground">{currentYear}</p>
            </div>
          </div>
          {isLoading ? (
            <div className="h-9 bg-muted rounded-xl animate-pulse w-2/3" />
          ) : (
            <p className="text-3xl font-bold text-foreground">
              ${ytdTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          )}
        </div>
      </div>

      {/* Weekly Breakdown */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-purple-600" />
          <h2 className="font-heading font-semibold text-foreground">
            Weekly Breakdown — {format(now, "MMMM yyyy")}
          </h2>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-3 bg-muted rounded animate-pulse w-1/4" />
                <div className="h-8 bg-muted rounded-xl animate-pulse" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {weeklyData.map((week, idx) => {
              const pct = maxWeekTotal > 0 ? (week.total / maxWeekTotal) * 100 : 0;
              const isCurrentWeek = isWithinInterval(now, { start: week.start, end: week.end });
              return (
                <div key={idx}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{week.label}</span>
                      {isCurrentWeek && (
                        <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">Current</span>
                      )}
                    </div>
                    <span className="text-sm font-bold text-foreground">
                      ${week.total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="h-8 bg-muted rounded-xl overflow-hidden">
                    <div
                      className="h-full rounded-xl transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        minWidth: week.total > 0 ? "4px" : "0px",
                        backgroundColor: isCurrentWeek ? "#9333ea" : "#c084fc",
                      }}
                    />
                  </div>
                  {week.invoices.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {week.invoices.length} invoice{week.invoices.length !== 1 ? "s" : ""} — {week.invoices.map(i => i.vendor).filter(Boolean).slice(0, 3).join(", ")}{week.invoices.length > 3 ? ` +${week.invoices.length - 3} more` : ""}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* YTD Monthly Summary */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-purple-600" />
          <h2 className="font-heading font-semibold text-foreground">Monthly Summary — {currentYear}</h2>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-3 gap-3">
            {[...Array(12)].map((_, i) => (
              <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {Array.from({ length: 12 }, (_, i) => {
              const monthDate = new Date(currentYear, i, 1);
              const mStart = startOfMonth(monthDate);
              const mEnd = endOfMonth(monthDate);
              const total = sumInvoices(
                invoices.filter((inv) => {
                  const d = getInvoiceDate(inv);
                  return d && isWithinInterval(d, { start: mStart, end: mEnd });
                })
              );
              const isCurrent = i === now.getMonth();
              return (
                <div key={i} className={`rounded-xl p-3 border ${isCurrent ? "border-purple-400 bg-purple-50" : "border-border bg-muted/30"}`}>
                  <p className="text-xs font-medium text-muted-foreground">{format(monthDate, "MMM")}</p>
                  <p className={`text-sm font-bold mt-0.5 ${total > 0 ? "text-foreground" : "text-muted-foreground/40"}`}>
                    {total > 0 ? `$${total.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : "—"}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {!isLoading && (
          <div className="pt-2 border-t border-border flex justify-between">
            <span className="text-sm text-muted-foreground font-medium">YTD Total</span>
            <span className="text-sm font-bold text-foreground">
              ${ytdTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}