import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine, Area, AreaChart, ComposedChart
} from "recharts";
import { format, subDays, parseISO, startOfWeek, addDays } from "date-fns";
import { TrendingUp, TrendingDown, DollarSign, Users, AlertTriangle, Target } from "lucide-react";
import OvertimeTracker from "@/components/OvertimeTracker";

const TARGET_LABOR_PCT = 30;

function calcHours(clockIn, clockOut) {
  if (!clockIn || !clockOut) return 0;
  const [ih, im] = clockIn.split(":").map(Number);
  const [oh, om] = clockOut.split(":").map(Number);
  return Math.max(0, (oh * 60 + om - (ih * 60 + im)) / 60);
}

function shiftHours(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-xl p-3 shadow-lg text-sm space-y-1">
      <p className="font-semibold text-foreground">{label}</p>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-medium text-foreground">
            {p.dataKey === "labor_pct" ? `${p.value?.toFixed(1)}%` : `$${(p.value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          </span>
        </div>
      ))}
    </div>
  );
};

function StatCard({ icon: Icon, label, value, sub, trend, color = "text-foreground" }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-primary" />
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-medium flex items-center gap-1 ${trend >= 0 ? "text-red-500" : "text-green-500"}`}>
            {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
      {sub && <p className="text-xs text-muted-foreground/70 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function LaborDashboard() {
  const [range, setRange] = useState(14);

  const { data: timeEntries = [] } = useQuery({
    queryKey: ["time-entries-report"],
    queryFn: () => base44.entities.TimeEntry.list(),
  });

  const { data: schedules = [] } = useQuery({
    queryKey: ["schedules-report"],
    queryFn: () => base44.entities.Schedule.list(),
  });

  // Build daily data for the selected range
  const today = new Date();
  const days = Array.from({ length: range }, (_, i) => {
    const date = subDays(today, range - 1 - i);
    const dateStr = format(date, "yyyy-MM-dd");
    const label = format(date, "MMM d");

    const dayEntries = timeEntries.filter(e => e.date === dateStr);
    const dayShifts = schedules.filter(s => s.date === dateStr && !s.is_archived);

    const actual_labor = dayEntries.reduce((a, e) => a + calcHours(e.clock_in, e.clock_out) * (e.hourly_rate || 0), 0);
    const scheduled_labor = dayShifts.reduce((a, s) => a + shiftHours(s.start_time, s.end_time) * (s.hourly_rate || 0), 0);
    const projected_sales = dayShifts.reduce((a, s) => a + (s.projected_sales || 0), 0);
    const labor_pct = projected_sales > 0 ? (actual_labor / projected_sales) * 100 : null;

    return { date: dateStr, label, actual_labor, scheduled_labor, projected_sales, labor_pct };
  });

  const daysWithData = days.filter(d => d.actual_labor > 0 || d.projected_sales > 0);
  const totalActualLabor = daysWithData.reduce((a, d) => a + d.actual_labor, 0);
  const totalSales = daysWithData.reduce((a, d) => a + d.projected_sales, 0);
  const avgLaborPct = totalSales > 0 ? (totalActualLabor / totalSales) * 100 : 0;
  const daysOverTarget = daysWithData.filter(d => d.labor_pct !== null && d.labor_pct > TARGET_LABOR_PCT).length;

  // Per-employee breakdown (last 30 days)
  const thirtyDaysAgo = format(subDays(today, 30), "yyyy-MM-dd");
  const recentEntries = timeEntries.filter(e => e.date >= thirtyDaysAgo);
  const employeeMap = {};
  recentEntries.forEach(e => {
    if (!employeeMap[e.employee_name]) employeeMap[e.employee_name] = { hours: 0, cost: 0 };
    const h = calcHours(e.clock_in, e.clock_out);
    employeeMap[e.employee_name].hours += h;
    employeeMap[e.employee_name].cost += h * (e.hourly_rate || 0);
  });
  const employeeData = Object.entries(employeeMap)
    .map(([name, v]) => ({ name, hours: parseFloat(v.hours.toFixed(2)), cost: parseFloat(v.cost.toFixed(2)) }))
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 8);

  return (
    <div className="p-6 md:p-10 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Labor Dashboard</h1>
          <p className="text-muted-foreground mt-1">Track daily labor costs vs projected sales performance</p>
        </div>
        <div className="flex gap-1 bg-muted rounded-xl p-1">
          {[7, 14, 30].map(n => (
            <button key={n} onClick={() => setRange(n)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${range === n ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {n}d
            </button>
          ))}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={DollarSign} label={`Total Labor (${range}d)`} value={`$${totalActualLabor.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
        <StatCard icon={TrendingUp} label={`Projected Sales (${range}d)`} value={`$${totalSales.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
        <StatCard
          icon={Target}
          label="Avg Labor %"
          value={`${avgLaborPct.toFixed(1)}%`}
          sub={`Target: ${TARGET_LABOR_PCT}%`}
          color={avgLaborPct > TARGET_LABOR_PCT ? "text-red-500" : "text-green-600"}
        />
        <StatCard
          icon={AlertTriangle}
          label="Days Over Target"
          value={daysOverTarget}
          sub={`of ${daysWithData.length} tracked days`}
          color={daysOverTarget > 0 ? "text-red-500" : "text-green-600"}
        />
      </div>

      {/* Labor Cost vs Projected Sales — Area Chart */}
      <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <h2 className="font-heading font-semibold text-foreground">Labor Cost vs Projected Sales</h2>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={days} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="gradSales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.2} />
                <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradLabor" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.2} />
                <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
            <YAxis tickFormatter={v => `$${v}`} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            <Area type="monotone" dataKey="projected_sales" name="Projected Sales" stroke="hsl(var(--chart-2))" fill="url(#gradSales)" strokeWidth={2} dot={false} />
            <Area type="monotone" dataKey="actual_labor" name="Actual Labor" stroke="hsl(var(--chart-1))" fill="url(#gradLabor)" strokeWidth={2} dot={false} />
            <Area type="monotone" dataKey="scheduled_labor" name="Scheduled Labor" stroke="hsl(var(--chart-4))" fill="none" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Labor % Trend */}
      <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <h2 className="font-heading font-semibold text-foreground">Daily Labor % Trend</h2>
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart data={days} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
            <YAxis tickFormatter={v => `${v}%`} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine y={TARGET_LABOR_PCT} stroke="hsl(var(--destructive))" strokeDasharray="5 5" label={{ value: `Target ${TARGET_LABOR_PCT}%`, position: "insideTopRight", fontSize: 11, fill: "hsl(var(--destructive))" }} />
            <Bar dataKey="labor_pct" name="Labor %" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} fillOpacity={0.8} />
            <Line type="monotone" dataKey="labor_pct" name="Trend" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Employee Cost Breakdown */}
      {employeeData.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <h2 className="font-heading font-semibold text-foreground">Employee Labor Cost (Last 30 Days)</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={employeeData} layout="vertical" margin={{ top: 0, right: 20, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
              <XAxis type="number" tickFormatter={v => `$${v}`} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} width={90} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="cost" name="Labor Cost" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Overtime Tracker */}
      <OvertimeTracker />

      {daysWithData.length === 0 && (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <TrendingUp className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
          <p className="text-muted-foreground font-medium">No labor data yet.</p>
          <p className="text-sm text-muted-foreground mt-1">Add time entries and schedule shifts in the Scheduling section to see trends here.</p>
        </div>
      )}
    </div>
  );
}