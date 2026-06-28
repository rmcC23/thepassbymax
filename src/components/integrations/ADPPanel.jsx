import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Send, AlertCircle, CheckCircle2, Clock, Users, DollarSign } from "lucide-react";
import { format, startOfWeek, endOfWeek, subWeeks } from "date-fns";
import ADPHoursSync from "@/components/payroll/ADPHoursSync";

export default function ADPPanel() {
  const [syncing, setSyncing] = useState(null);
  const [results, setResults] = useState({});
  const [selectedWeek, setSelectedWeek] = useState(0); // 0 = current, 1 = last week

  const weekStart = format(startOfWeek(subWeeks(new Date(), selectedWeek), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(subWeeks(new Date(), selectedWeek), { weekStartsOn: 1 }), "yyyy-MM-dd");

  const { data: timeEntries = [] } = useQuery({
    queryKey: ["time-entries-adp", weekStart, weekEnd],
    queryFn: () => base44.entities.TimeEntry.list(),
  });

  const weekEntries = timeEntries.filter(e => e.date >= weekStart && e.date <= weekEnd);

  // Group by employee
  const employeeSummary = weekEntries.reduce((acc, entry) => {
    const name = entry.employee_name || "Unknown";
    if (!acc[name]) acc[name] = { name, hours: 0, cost: 0, role: entry.role || "" };
    const h = entry.hours_worked || 0;
    acc[name].hours += h;
    acc[name].cost += h * (entry.hourly_rate || 0);
    return acc;
  }, {});

  const employeeList = Object.values(employeeSummary).sort((a, b) => b.hours - a.hours);
  const totalHours = employeeList.reduce((s, e) => s + e.hours, 0);
  const totalCost = employeeList.reduce((s, e) => s + e.cost, 0);

  const handleSync = async (type) => {
    setSyncing(type);
    setResults(prev => ({ ...prev, [type]: null }));
    try {
      const res = await base44.functions.invoke("syncADP", { type, weekStart, weekEnd });
      setResults(prev => ({ ...prev, [type]: { success: true, message: res.data?.message || "Sync complete" } }));
    } catch (e) {
      setResults(prev => ({ ...prev, [type]: { success: false, message: e.message || "Sync failed — check your ADP credentials." } }));
    } finally {
      setSyncing(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <p className="font-semibold text-foreground">ADP Workforce Now</p>
                <p className="text-xs text-muted-foreground">Payroll & timesheet sync</p>
              </div>
            </div>
            <Badge variant="outline" className="text-yellow-500 border-yellow-500/30 bg-yellow-500/10">
              Credentials Required
            </Badge>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-sm text-yellow-400 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>Add your <strong>ADP_CLIENT_ID</strong> and <strong>ADP_CLIENT_SECRET</strong> in Settings → Environment Variables to enable live sync.</span>
          </div>
        </CardContent>
      </Card>

      {/* Week Selector */}
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground font-medium">Pay Period:</span>
        <div className="flex gap-1 bg-muted rounded-xl p-1">
          {[0, 1, 2].map((w) => {
            const ws = format(startOfWeek(subWeeks(new Date(), w), { weekStartsOn: 1 }), "MMM d");
            const we = format(endOfWeek(subWeeks(new Date(), w), { weekStartsOn: 1 }), "MMM d");
            return (
              <button
                key={w}
                onClick={() => setSelectedWeek(w)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${selectedWeek === w ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {ws} – {we}
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Employees</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{employeeList.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Total Hours</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{totalHours.toFixed(1)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Gross Wages</span>
            </div>
            <p className="text-2xl font-bold text-foreground">${totalCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </CardContent>
        </Card>
      </div>

      {/* Push to ADP */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Push Timesheets to ADP</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Sends {employeeList.length} employee timesheet records for <strong>{weekStart}</strong> through <strong>{weekEnd}</strong> to ADP for payroll processing.
          </p>

          {results["timesheets"] && (
            <div className={`text-sm p-3 rounded-xl flex items-center gap-2 ${results["timesheets"].success ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
              {results["timesheets"].success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              {results["timesheets"].message}
            </div>
          )}

          <Button
            disabled={syncing === "timesheets" || employeeList.length === 0}
            onClick={() => handleSync("timesheets")}
            className="w-full md:w-auto"
          >
            {syncing === "timesheets" ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {syncing === "timesheets" ? "Sending to ADP..." : `Push ${employeeList.length} Timesheets to ADP`}
          </Button>
        </CardContent>
      </Card>

      {/* Employee Timesheet Preview */}
      {employeeList.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Timesheet Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {employeeList.map((emp) => {
                const isOT = emp.hours > 40;
                return (
                  <div key={emp.name} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="text-sm font-medium text-foreground">{emp.name}</p>
                      <p className="text-xs text-muted-foreground">{emp.role}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-semibold ${isOT ? "text-red-400" : "text-foreground"}`}>
                        {emp.hours.toFixed(2)} hrs {isOT && "⚠️ OT"}
                      </p>
                      <p className="text-xs text-muted-foreground">${emp.cost.toFixed(2)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {employeeList.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center">
            <Clock className="w-8 h-8 mx-auto mb-2 text-muted-foreground/30" />
            <p className="text-muted-foreground text-sm">No time entries found for this week.</p>
            <p className="text-xs text-muted-foreground mt-1">Use Clock In / Out to track employee hours.</p>
          </CardContent>
        </Card>
      )}

      {/* Hours Import & Discrepancy Checker */}
      <div className="pt-2 border-t border-border">
        <ADPHoursSync />
      </div>
    </div>
  );
}