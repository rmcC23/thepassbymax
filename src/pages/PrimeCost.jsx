import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2, DollarSign, Users, Utensils, Wine } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, ReferenceLine, Legend } from "recharts";

const fmt$ = (n) => `$${(n || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
const fmtPct = (n) => `${(n || 0).toFixed(1)}%`;

function PrimeCostGauge({ pct }) {
  const good = pct <= 60;
  const warn = pct > 60 && pct <= 65;
  const bad = pct > 65;
  return (
    <div className="text-center space-y-2">
      <div className={`text-5xl font-bold font-heading ${bad ? "text-destructive" : warn ? "text-amber-400" : "text-green-400"}`}>
        {fmtPct(pct)}
      </div>
      <div className="flex items-center justify-center gap-2">
        {bad ? <AlertTriangle className="w-4 h-4 text-destructive" /> : warn ? <AlertTriangle className="w-4 h-4 text-amber-400" /> : <CheckCircle2 className="w-4 h-4 text-green-400" />}
        <span className={`text-sm font-medium ${bad ? "text-destructive" : warn ? "text-amber-400" : "text-green-400"}`}>
          {bad ? "Above Target — Action Needed" : warn ? "Watch Closely" : "On Target"}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">Industry target: ≤ 60% of sales</p>
      {/* Bar */}
      <div className="relative h-4 bg-muted rounded-full overflow-hidden mx-4 mt-2">
        <div className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
          style={{
            width: `${Math.min(pct, 100)}%`,
            background: bad ? "hsl(var(--destructive))" : warn ? "#f59e0b" : "#22c55e"
          }}
        />
        {/* Target line at 60% */}
        <div className="absolute inset-y-0 w-0.5 bg-white/60" style={{ left: "60%" }} />
      </div>
      <p className="text-xs text-muted-foreground">Target line at 60%</p>
    </div>
  );
}

export default function PrimeCost() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const monthKey = format(currentMonth, "yyyy-MM");
  const monthStart = format(startOfMonth(currentMonth), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(currentMonth), "yyyy-MM-dd");

  // Build last 6 months for trend
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = subMonths(currentMonth, 5 - i);
    return { key: format(d, "yyyy-MM"), label: format(d, "MMM"), start: format(startOfMonth(d), "yyyy-MM-dd"), end: format(endOfMonth(d), "yyyy-MM-dd") };
  });

  const { data: sales = [] } = useQuery({ queryKey: ["daily-sales"], queryFn: () => base44.entities.DailySales.list() });
  const { data: invoices = [] } = useQuery({ queryKey: ["invoices"], queryFn: () => base44.entities.Invoice.list() });
  const { data: schedules = [] } = useQuery({ queryKey: ["schedules"], queryFn: () => base44.entities.Schedule.list() });

  const getMonthSales = (start, end) =>
    sales.filter(s => s.date >= start && s.date <= end).reduce((a, s) => a + (s.total_sales || 0), 0);

  const getMonthFoodCost = (mk) =>
    invoices.filter(i => i.invoice_date?.startsWith(mk) && i.cost_type !== "Liquor").reduce((a, i) => a + (i.total_amount || 0), 0);

  const getMonthLiquorCost = (mk) =>
    invoices.filter(i => i.invoice_date?.startsWith(mk) && i.cost_type === "Liquor").reduce((a, i) => a + (i.total_amount || 0), 0);

  const getMonthLaborCost = (start, end) =>
    schedules.filter(s => s.date >= start && s.date <= end && !s.is_archived)
      .reduce((a, s) => {
        if (!s.start_time || !s.end_time) return a;
        const [sh, sm] = s.start_time.split(":").map(Number);
        const [eh, em] = s.end_time.split(":").map(Number);
        const hours = Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
        return a + (hours * (s.hourly_rate || 0));
      }, 0);

  const revenue = getMonthSales(monthStart, monthEnd);
  const foodCost = getMonthFoodCost(monthKey);
  const liquorCost = getMonthLiquorCost(monthKey);
  const laborCost = getMonthLaborCost(monthStart, monthEnd);
  const totalCogs = foodCost + liquorCost;
  const primeCost = totalCogs + laborCost;
  const primeCostPct = revenue > 0 ? (primeCost / revenue) * 100 : 0;
  const foodPct = revenue > 0 ? (foodCost / revenue) * 100 : 0;
  const liquorPct = revenue > 0 ? (liquorCost / revenue) * 100 : 0;
  const laborPct = revenue > 0 ? (laborCost / revenue) * 100 : 0;

  const trendData = months.map(m => {
    const rev = getMonthSales(m.start, m.end);
    const food = getMonthFoodCost(m.key);
    const liq = getMonthLiquorCost(m.key);
    const labor = getMonthLaborCost(m.start, m.end);
    const prime = food + liq + labor;
    return {
      month: m.label,
      revenue: Math.round(rev),
      food_cost: Math.round(food),
      liquor_cost: Math.round(liq),
      labor_cost: Math.round(labor),
      prime_cost: Math.round(prime),
      prime_pct: rev > 0 ? +((prime / rev) * 100).toFixed(1) : 0,
    };
  });

  return (
    <div className="p-6 md:p-10 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Prime Cost Dashboard</h1>
          <p className="text-muted-foreground mt-1">Food Cost + Liquor Cost + Labor Cost = Prime Cost</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(m => subMonths(m, 1))}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="font-semibold text-sm min-w-[120px] text-center">{format(currentMonth, "MMMM yyyy")}</span>
          <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(m => { const next = new Date(m.getFullYear(), m.getMonth() + 1); return next > new Date() ? m : next; })}><ChevronRight className="w-4 h-4" /></Button>
        </div>
      </div>

      {/* Prime Cost Gauge */}
      <Card className="border-border">
        <CardHeader className="pb-2 text-center">
          <CardTitle className="font-heading text-lg">Prime Cost — {format(currentMonth, "MMMM yyyy")}</CardTitle>
        </CardHeader>
        <CardContent className="py-6">
          <PrimeCostGauge pct={primeCostPct} />
        </CardContent>
      </Card>

      {/* Breakdown cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Revenue", value: fmt$(revenue), sub: "100%", icon: DollarSign, color: "text-green-400" },
          { label: "Food Cost", value: fmt$(foodCost), sub: fmtPct(foodPct) + " of sales", icon: Utensils, color: foodPct > 32 ? "text-destructive" : "text-amber-400" },
          { label: "Liquor Cost", value: fmt$(liquorCost), sub: fmtPct(liquorPct) + " of sales", icon: Wine, color: liquorPct > 22 ? "text-destructive" : "text-blue-400" },
          { label: "Labor Cost", value: fmt$(laborCost), sub: fmtPct(laborPct) + " of sales", icon: Users, color: laborPct > 30 ? "text-destructive" : "text-purple-400" },
        ].map(({ label, value, sub, icon: Icon, color }) => (
          <Card key={label} className="border-border">
            <CardContent className="py-4">
              <div className="flex items-center gap-2 mb-2">
                <Icon className={`w-4 h-4 ${color}`} />
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
              <p className="text-2xl font-bold text-foreground">{value}</p>
              <p className="text-xs text-muted-foreground mt-1">{sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Prime Cost breakdown bar */}
      <Card className="border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-heading">Cost Breakdown vs Revenue</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { label: "Food Cost", amount: foodCost, pct: foodPct, color: "bg-amber-500" },
              { label: "Liquor Cost", amount: liquorCost, pct: liquorPct, color: "bg-blue-500" },
              { label: "Labor Cost", amount: laborCost, pct: laborPct, color: "bg-purple-500" },
            ].map(({ label, amount, pct, color }) => (
              <div key={label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium text-foreground">{fmt$(amount)} <span className="text-muted-foreground text-xs">({fmtPct(pct)})</span></span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>
              </div>
            ))}
            <div className="mt-4 pt-3 border-t border-border flex justify-between font-semibold">
              <span>Prime Cost Total</span>
              <span>{fmt$(primeCost)} <span className="text-muted-foreground font-normal text-sm">({fmtPct(primeCostPct)})</span></span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 6-month trend */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-heading">Prime Cost % Trend (6 Months)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} domain={[0, 100]} unit="%" />
                <Tooltip formatter={(v) => `${v}%`} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <ReferenceLine y={60} stroke="#22c55e" strokeDasharray="4 4" label={{ value: "Target 60%", fill: "#22c55e", fontSize: 10 }} />
                <Line type="monotone" dataKey="prime_pct" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} name="Prime Cost %" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-heading">Cost Stack vs Revenue (6 Months)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip formatter={(v) => fmt$(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="food_cost" stackId="a" fill="#f59e0b" name="Food" />
                <Bar dataKey="liquor_cost" stackId="a" fill="#3b82f6" name="Liquor" />
                <Bar dataKey="labor_cost" stackId="a" fill="#a855f7" name="Labor" radius={[4, 4, 0, 0]} name="Labor" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}