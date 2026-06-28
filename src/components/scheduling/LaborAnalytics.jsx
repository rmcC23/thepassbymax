import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  TrendingDown, 
  Users, 
  Clock, 
  DollarSign,
  Calendar,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  PieChart as PieChartIcon
} from "lucide-react";
import { format, parseISO, startOfWeek, endOfWeek, eachDayOfInterval, addWeeks, subWeeks } from "date-fns";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area } from "recharts";

const COLORS = ['#dc2626', '#2563eb', '#16a34a', '#9333ea', '#ea580c', '#0891b2', '#7c3aed', '#f59e0b'];

export default function LaborAnalytics() {
  const [weekOffset, setWeekOffset] = useState(0);
  
  // Calculate date range
  const today = new Date();
  const adjustedDate = addWeeks(today, weekOffset);
  const weekStart = startOfWeek(adjustedDate, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(adjustedDate, { weekStartsOn: 0 });
  const weekStartStr = format(weekStart, "yyyy-MM-dd");
  const weekEndStr = format(weekEnd, "yyyy-MM-dd");
  
  const { data: schedules = [] } = useQuery({
    queryKey: ["schedules-analytics", weekOffset],
    queryFn: () => base44.entities.Schedule.filter({}),
  });

  const { data: timeEntries = [] } = useQuery({
    queryKey: ["time-entries-analytics"],
    queryFn: () => base44.entities.TimeEntry.filter({}),
  });

  // Filter schedules for selected week
  const weekSchedules = schedules.filter(s => {
    const scheduleDate = parseISO(s.date);
    return scheduleDate >= weekStart && scheduleDate <= weekEnd;
  });

  // Calculate metrics
  const totalHours = weekSchedules.reduce((acc, s) => {
    if (!s.start_time || !s.end_time) return acc;
    const [sh, sm] = s.start_time.split(":").map(Number);
    const [eh, em] = s.end_time.split(":").map(Number);
    return acc + Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
  }, 0);

  const totalCost = weekSchedules.reduce((acc, s) => {
    if (!s.start_time || !s.end_time) return acc;
    const [sh, sm] = s.start_time.split(":").map(Number);
    const [eh, em] = s.end_time.split(":").map(Number);
    const hours = Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
    return acc + hours * (parseFloat(s.hourly_rate) || 0);
  }, 0);

  const uniqueEmployees = new Set(weekSchedules.map(s => s.employee_name)).size;
  const totalShifts = weekSchedules.length;

  // Group by role
  const byRole = {};
  weekSchedules.forEach(s => {
    const role = s.role || "Unassigned";
    if (!byRole[role]) byRole[role] = { hours: 0, cost: 0, count: 0 };
    if (s.start_time && s.end_time) {
      const [sh, sm] = s.start_time.split(":").map(Number);
      const [eh, em] = s.end_time.split(":").map(Number);
      const hours = Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
      byRole[role].hours += hours;
      byRole[role].cost += hours * (parseFloat(s.hourly_rate) || 0);
      byRole[role].count += 1;
    }
  });

  const roleData = Object.entries(byRole).map(([name, data]) => ({
    name,
    hours: Math.round(data.hours * 10) / 10,
    cost: Math.round(data.cost * 100) / 100,
    shifts: data.count
  }));

  // Group by day
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
  const byDay = days.map(day => {
    const dayStr = format(day, "yyyy-MM-dd");
    const daySchedules = weekSchedules.filter(s => s.date === dayStr);
    const hours = daySchedules.reduce((acc, s) => {
      if (!s.start_time || !s.end_time) return acc;
      const [sh, sm] = s.start_time.split(":").map(Number);
      const [eh, em] = s.end_time.split(":").map(Number);
      return acc + Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
    }, 0);
    const cost = daySchedules.reduce((acc, s) => {
      if (!s.start_time || !s.end_time) return acc;
      const [sh, sm] = s.start_time.split(":").map(Number);
      const [eh, em] = s.end_time.split(":").map(Number);
      const h = Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
      return acc + h * (parseFloat(s.hourly_rate) || 0);
    }, 0);
    return {
      day: format(day, "EEE"),
      date: format(day, "MMM d"),
      hours: Math.round(hours * 10) / 10,
      cost: Math.round(cost * 100) / 100,
      shifts: daySchedules.length
    };
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Labor Analytics</h2>
          <p className="text-muted-foreground text-sm">Analyze labor costs, coverage, and trends</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setWeekOffset(o => o - 1)}
            className="p-2 rounded-lg border border-border hover:bg-muted"
          >
            <TrendingDown className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium min-w-[200px] text-center">
            {format(weekStart, "MMM d")} - {format(weekEnd, "MMM d, yyyy")}
          </span>
          <button
            onClick={() => setWeekOffset(o => o + 1)}
            className="p-2 rounded-lg border border-border hover:bg-muted"
          >
            <TrendingUp className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Clock className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Hours</p>
                <p className="text-2xl font-bold">{totalHours.toFixed(1)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/10">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Cost</p>
                <p className="text-2xl font-bold">${totalCost.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Team Members</p>
                <p className="text-2xl font-bold">{uniqueEmployees}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/10">
                <Calendar className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Shifts</p>
                <p className="text-2xl font-bold">{totalShifts}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily Hours Chart */}
        <Card className="border-border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary" />
              <CardTitle>Daily Hours & Cost</CardTitle>
            </div>
            <CardDescription>Hours scheduled and labor cost by day</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={byDay}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="day" className="text-xs" />
                <YAxis yAxisId="left" className="text-xs" />
                <YAxis yAxisId="right" orientation="right" className="text-xs" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }} 
                />
                <Bar yAxisId="left" dataKey="hours" fill="hsl(var(--primary))" name="Hours" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="cost" fill="hsl(var(--chart-2))" name="Cost ($)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Role Distribution */}
        <Card className="border-border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-primary" />
              <CardTitle>Hours by Role</CardTitle>
            </div>
            <CardDescription>Distribution of scheduled hours across roles</CardDescription>
          </CardHeader>
          <CardContent>
            {roleData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={roleData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="hours"
                  >
                    {roleData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Detailed Breakdown */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Role Breakdown</CardTitle>
          <CardDescription>Detailed labor metrics by position</CardDescription>
        </CardHeader>
        <CardContent>
          {roleData.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 font-semibold text-muted-foreground">Role</th>
                    <th className="text-right py-3 px-4 font-semibold text-muted-foreground">Shifts</th>
                    <th className="text-right py-3 px-4 font-semibold text-muted-foreground">Total Hours</th>
                    <th className="text-right py-3 px-4 font-semibold text-muted-foreground">Total Cost</th>
                    <th className="text-right py-3 px-4 font-semibold text-muted-foreground">Avg/Hour</th>
                  </tr>
                </thead>
                <tbody>
                  {roleData.map((role, idx) => (
                    <tr key={idx} className="border-b border-border last:border-0 hover:bg-muted/30">
                      <td className="py-3 px-4 font-medium">{role.name}</td>
                      <td className="text-right py-3 px-4">{role.shifts}</td>
                      <td className="text-right py-3 px-4">{role.hours.toFixed(1)}</td>
                      <td className="text-right py-3 px-4">${role.cost.toFixed(2)}</td>
                      <td className="text-right py-3 px-4">${(role.cost / role.hours).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No schedules found for this week</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}