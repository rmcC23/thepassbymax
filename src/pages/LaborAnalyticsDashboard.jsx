import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, startOfWeek, addDays, subWeeks, startOfMonth, endOfMonth, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from "recharts";
import {
  TrendingUp, TrendingDown, AlertTriangle, Users, Clock,
  DollarSign, CheckCircle, XCircle, Activity, MapPin, Target
} from "lucide-react";

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

function StatCard({ title, value, subtitle, trend, icon: Icon, alert }) {
  return (
    <Card className="border-border">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <p className="text-xs text-muted-foreground font-medium">{title}</p>
          <div className={`p-1.5 rounded-lg ${alert ? "bg-destructive/10" : "bg-primary/10"}`}>
            <Icon className={`w-3.5 h-3.5 ${alert ? "text-destructive" : "text-primary"}`} />
          </div>
        </div>
        <p className={`text-2xl font-bold font-mono ${alert ? "text-destructive" : "text-foreground"}`}>{value}</p>
        {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
        {trend !== undefined && (
          <div className={`flex items-center gap-1 mt-2 text-xs ${trend > 0 ? "text-red-400" : "text-green-400"}`}>
            {trend > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {Math.abs(trend).toFixed(1)}% vs last week
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AlertCard({ type, message, severity }) {
  const configs = {
    overtime: { color: "text-red-400 bg-red-500/10 border-red-500/20", icon: AlertTriangle },
    gap: { color: "text-amber-400 bg-amber-500/10 border-amber-500/20", icon: Users },
    overage: { color: "text-red-400 bg-red-500/10 border-red-500/20", icon: DollarSign },
    ok: { color: "text-green-400 bg-green-500/10 border-green-500/20", icon: CheckCircle },
  };
  const { color, icon: Icon } = configs[type] || configs.ok;
  return (
    <div className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${color}`}>
      <Icon className="w-4 h-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export default function LaborAnalyticsDashboard() {
  const [viewMode, setViewMode] = useState("week"); // week | month
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 0 }));

  const weekStartStr = format(weekStart, "yyyy-MM-dd");
  const prevWeekStr = format(subWeeks(weekStart, 1), "yyyy-MM-dd");

  const { data: shifts = [] } = useQuery({
    queryKey: ["schedule-shifts", weekStartStr],
    queryFn: () => base44.entities.ScheduleShift.filter({ week_start: weekStartStr }),
  });

  const { data: prevShifts = [] } = useQuery({
    queryKey: ["schedule-shifts", prevWeekStr],
    queryFn: () => base44.entities.ScheduleShift.filter({ week_start: prevWeekStr }),
  });

  const { data: attendance = [] } = useQuery({
    queryKey: ["attendance", weekStartStr],
    queryFn: () => base44.entities.Attendance.filter({ date: { $gte: weekStartStr } }),
  });

  const { data: actualSales = [] } = useQuery({
    queryKey: ["actual-sales", weekStartStr],
    queryFn: () => base44.entities.ActualSales.filter({ week_start: weekStartStr }),
  });

  const { data: forecastedSales = [] } = useQuery({
    queryKey: ["forecasted-sales", weekStartStr],
    queryFn: () => base44.entities.ForecastedSales.filter({ week_start: weekStartStr }),
  });

  const { data: laborTargets = [] } = useQuery({
    queryKey: ["labor-targets"],
    queryFn: () => base44.entities.LaborTarget.list(),
  });

  const { data: timeOffRequests = [] } = useQuery({
    queryKey: ["time-off-requests"],
    queryFn: () => base44.entities.TimeOffRequest.filter({ status: "pending" }),
  });

  // ── Computed metrics ─────────────────────────────────────
  const metrics = useMemo(() => {
    const totalHours = shifts.reduce((a, s) => a + (s.hours_scheduled || 0), 0);
    const totalCost = shifts.reduce((a, s) => a + (s.labor_cost || 0), 0);
    const totalRevenue = actualSales.reduce((a, s) => a + (s.total_sales || 0), 0);
    const totalForecast = forecastedSales.reduce((a, s) => a + (s.forecast_total || 0), 0);
    const laborPct = totalRevenue > 0 ? (totalCost / totalRevenue) * 100 : 0;
    const salesPerLaborHour = totalHours > 0 ? totalRevenue / totalHours : 0;

    const prevCost = prevShifts.reduce((a, s) => a + (s.labor_cost || 0), 0);
    const laborCostTrend = prevCost > 0 ? ((totalCost - prevCost) / prevCost) * 100 : 0;

    // Overtime risk: employees with >=38 scheduled hours
    const empHours = {};
    shifts.forEach(s => {
      if (!empHours[s.employee_name]) empHours[s.employee_name] = 0;
      empHours[s.employee_name] += s.hours_scheduled || 0;
    });
    const overtimeRisks = Object.entries(empHours).filter(([, h]) => h >= 38);
    const overtimeCount = overtimeRisks.length;

    // Forecast accuracy
    const forecastAccuracy = totalForecast > 0
      ? Math.max(0, 100 - Math.abs(((totalRevenue - totalForecast) / totalForecast) * 100))
      : null;

    const laborTarget = laborTargets[0]?.target_labor_pct || 28;
    const budgetVariance = laborPct - laborTarget;

    return {
      totalHours, totalCost, totalRevenue, totalForecast,
      laborPct, salesPerLaborHour, laborCostTrend,
      overtimeCount, overtimeRisks, forecastAccuracy,
      laborTarget, budgetVariance, empHours
    };
  }, [shifts, prevShifts, actualSales, forecastedSales, laborTargets]);

  // ── Daily chart data ──────────────────────────────────────
  const dailyData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = format(addDays(weekStart, i), "yyyy-MM-dd");
      const dayShifts = shifts.filter(s => s.date === date);
      const daySales = actualSales.find(s => s.date === date);
      const dayForecast = forecastedSales.find(s => s.date === date);
      const hours = dayShifts.reduce((a, s) => a + (s.hours_scheduled || 0), 0);
      const cost = dayShifts.reduce((a, s) => a + (s.labor_cost || 0), 0);
      const revenue = daySales?.total_sales || 0;
      const forecast = dayForecast?.forecast_total || 0;
      return {
        day: format(addDays(weekStart, i), "EEE"),
        hours: Math.round(hours),
        cost: Math.round(cost),
        revenue: Math.round(revenue),
        forecast: Math.round(forecast),
        laborPct: revenue > 0 ? Math.round((cost / revenue) * 100) : 0,
      };
    });
  }, [shifts, actualSales, forecastedSales, weekStart]);

  // ── Hours by employee ─────────────────────────────────────
  const employeeData = useMemo(() => {
    return Object.entries(metrics.empHours)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([name, hours]) => ({
        name: name.split(" ")[0],
        hours: Math.round(hours),
        overtime: hours >= 40,
        risk: hours >= 38 && hours < 40,
      }));
  }, [metrics.empHours]);

  // ── Dept breakdown ────────────────────────────────────────
  const deptData = useMemo(() => {
    const byDept = {};
    shifts.forEach(s => {
      const d = s.department_name || "Other";
      if (!byDept[d]) byDept[d] = { cost: 0, hours: 0 };
      byDept[d].cost += s.labor_cost || 0;
      byDept[d].hours += s.hours_scheduled || 0;
    });
    return Object.entries(byDept).map(([name, { cost, hours }]) => ({ name, cost: Math.round(cost), hours: Math.round(hours) }));
  }, [shifts]);

  // ── Alerts ────────────────────────────────────────────────
  const alerts = useMemo(() => {
    const list = [];
    if (metrics.overtimeCount > 0)
      list.push({ type: "overtime", message: `${metrics.overtimeCount} employee(s) at overtime risk this week` });
    if (metrics.budgetVariance > 2)
      list.push({ type: "overage", message: `Labor ${metrics.budgetVariance.toFixed(1)}% over target (${metrics.laborTarget}%)` });
    if (timeOffRequests.length > 0)
      list.push({ type: "gap", message: `${timeOffRequests.length} pending time-off request(s) need approval` });
    if (metrics.laborPct > 0 && metrics.laborPct <= metrics.laborTarget)
      list.push({ type: "ok", message: `Labor % on target at ${metrics.laborPct.toFixed(1)}%` });
    return list;
  }, [metrics, timeOffRequests]);

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-heading font-bold">Labor Analytics</h1>
          <p className="text-sm text-muted-foreground">{format(weekStart, "MMM d")} – {format(addDays(weekStart, 6), "MMM d, yyyy")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setWeekStart(w => subWeeks(w, 1))}>← Prev</Button>
          <Button variant="outline" size="sm" onClick={() => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 0 }))}>This Week</Button>
          <Button variant="outline" size="sm" onClick={() => setWeekStart(w => addDays(w, 7))}>Next →</Button>
        </div>
      </div>

      {/* Alert Cards */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a, i) => <AlertCard key={i} {...a} />)}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          title="Labor %"
          value={`${metrics.laborPct.toFixed(1)}%`}
          subtitle={`Target: ${metrics.laborTarget}%`}
          icon={Activity}
          alert={metrics.laborPct > metrics.laborTarget + 2}
          trend={metrics.budgetVariance}
        />
        <StatCard
          title="Total Labor Cost"
          value={`$${metrics.totalCost.toLocaleString()}`}
          subtitle={`${metrics.totalHours.toFixed(0)}h scheduled`}
          icon={DollarSign}
          trend={metrics.laborCostTrend}
        />
        <StatCard
          title="Sales / Labor Hour"
          value={metrics.salesPerLaborHour > 0 ? `$${metrics.salesPerLaborHour.toFixed(0)}` : "—"}
          subtitle="Revenue per hour worked"
          icon={TrendingUp}
        />
        <StatCard
          title="Overtime Risks"
          value={metrics.overtimeCount}
          subtitle="Employees near 40h"
          icon={AlertTriangle}
          alert={metrics.overtimeCount > 0}
        />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          title="Total Hours"
          value={`${metrics.totalHours.toFixed(0)}h`}
          subtitle={`${shifts.length} shifts`}
          icon={Clock}
        />
        <StatCard
          title="Forecast Accuracy"
          value={metrics.forecastAccuracy !== null ? `${metrics.forecastAccuracy.toFixed(0)}%` : "—"}
          subtitle="Actual vs forecasted"
          icon={Target}
        />
        <StatCard
          title="Budget Variance"
          value={`${metrics.budgetVariance > 0 ? "+" : ""}${metrics.budgetVariance.toFixed(1)}%`}
          subtitle={`vs ${metrics.laborTarget}% target`}
          icon={TrendingDown}
          alert={metrics.budgetVariance > 2}
        />
        <StatCard
          title="Pending Requests"
          value={timeOffRequests.length}
          subtitle="Time-off requests"
          icon={Users}
          alert={timeOffRequests.length > 0}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Daily labor hours vs revenue */}
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Daily Labor Cost vs Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={dailyData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  formatter={(v, n) => [`$${v.toLocaleString()}`, n === "cost" ? "Labor Cost" : "Revenue"]}
                />
                <Bar dataKey="revenue" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} name="revenue" />
                <Bar dataKey="cost" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} name="cost" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Labor % by day */}
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Labor % by Day</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={dailyData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickFormatter={v => `${v}%`} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  formatter={v => [`${v}%`, "Labor %"]}
                />
                {/* Target reference line */}
                <Line type="monotone" dataKey="laborPct" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4, fill: "hsl(var(--primary))" }} />
              </LineChart>
            </ResponsiveContainer>
            <p className="text-xs text-muted-foreground mt-1">Target: {metrics.laborTarget}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Hours by employee */}
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Hours by Employee</CardTitle>
          </CardHeader>
          <CardContent>
            {employeeData.length === 0 ? (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">No schedule data</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={employeeData} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} domain={[0, 50]} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} width={60} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                    formatter={v => [`${v}h`, "Hours"]}
                  />
                  <Bar dataKey="hours" radius={[0, 4, 4, 0]}
                    fill="hsl(var(--chart-3))"
                    label={{ position: "right", fontSize: 11, fill: "hsl(var(--muted-foreground))", formatter: v => `${v}h` }}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
            {/* OT risk legend */}
            {metrics.overtimeRisks.length > 0 && (
              <div className="mt-2 space-y-1">
                {metrics.overtimeRisks.map(([name, hours]) => (
                  <div key={name} className="flex items-center gap-2 text-xs text-amber-400">
                    <AlertTriangle className="w-3 h-3" />
                    <span>{name}: {Math.round(hours)}h — OT risk</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Dept breakdown */}
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Labor Cost by Department</CardTitle>
          </CardHeader>
          <CardContent>
            {deptData.length === 0 ? (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">No schedule data</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={deptData}
                    dataKey="cost"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {deptData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                    formatter={v => [`$${v.toLocaleString()}`, "Labor Cost"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Forecast vs Actual */}
      <Card className="border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Sales: Forecast vs Actual</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={dailyData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip
                contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                formatter={(v, n) => [`$${v.toLocaleString()}`, n === "forecast" ? "Forecast" : "Actual"]}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="forecast" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} name="forecast" />
              <Bar dataKey="revenue" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} name="revenue" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}