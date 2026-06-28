import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { format, startOfWeek, endOfWeek, subWeeks } from "date-fns";
import { DollarSign, Users, CheckCircle2, Clock, Play, AlertTriangle, FileText, ChevronDown, ChevronUp, Link2, Receipt, CheckCheck } from "lucide-react";
import ADPHoursSync from "@/components/payroll/ADPHoursSync";
import PayStubModal from "@/components/payroll/PayStubModal";

const STATUS_COLORS = {
  Draft: "text-muted-foreground border-border",
  "In Review": "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
  Approved: "text-blue-400 border-blue-500/30 bg-blue-500/10",
  Processed: "text-green-400 border-green-500/30 bg-green-500/10",
  Voided: "text-red-400 border-red-500/30 bg-red-500/10",
};

function calcHours(clockIn, clockOut) {
  if (!clockIn || !clockOut) return 0;
  const [ih, im] = clockIn.split(":").map(Number);
  const [oh, om] = clockOut.split(":").map(Number);
  return Math.max(0, (oh * 60 + om - (ih * 60 + im)) / 60);
}

export default function PayrollRuns() {
  const qc = useQueryClient();
  const [showNew, setShowNew] = useState(false);
  const [expandedRun, setExpandedRun] = useState(null);
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [activeTab, setActiveTab] = useState("runs"); // "runs" | "adp" | "features"
  const [payStub, setPayStub] = useState(null); // { lineItem, run }

  const { data: runs = [] } = useQuery({
    queryKey: ["payroll-runs"],
    queryFn: () => base44.entities.PayrollRun.list("-created_date"),
  });

  const { data: timeEntries = [] } = useQuery({
    queryKey: ["time-entries-payroll"],
    queryFn: () => base44.entities.TimeEntry.list(),
  });

  const { data: tipPools = [] } = useQuery({
    queryKey: ["tip-pools-payroll"],
    queryFn: () => base44.entities.TipPool.list(),
  });

  const createRun = useMutation({
    mutationFn: (data) => base44.entities.PayrollRun.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["payroll-runs"] }); setShowNew(false); },
  });

  const updateRun = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PayrollRun.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payroll-runs"] }),
  });

  // Build payroll from time entries for selected week
  const weekStart = format(startOfWeek(subWeeks(new Date(), selectedWeek), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(subWeeks(new Date(), selectedWeek), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEntries = timeEntries.filter(e => e.date >= weekStart && e.date <= weekEnd);
  const weekTips = tipPools.filter(t => t.date >= weekStart && t.date <= weekEnd);

  const employeeMap = {};
  weekEntries.forEach(entry => {
    const name = entry.employee_name;
    if (!employeeMap[name]) employeeMap[name] = { name, employee_id: entry.employee_id || "", role: entry.role || "", hours: 0, rate: entry.hourly_rate || 0, tips: 0 };
    employeeMap[name].hours += entry.hours_worked || calcHours(entry.clock_in, entry.clock_out);
    employeeMap[name].rate = entry.hourly_rate || employeeMap[name].rate;
  });

  // Add tips from tip pools
  weekTips.forEach(pool => {
    (pool.participants || []).forEach(p => {
      if (employeeMap[p.employee_name]) {
        employeeMap[p.employee_name].tips += p.tip_amount || 0;
      }
    });
  });

  const lineItems = Object.values(employeeMap).map(emp => {
    const regularHours = Math.min(emp.hours, 40);
    const overtimeHours = Math.max(0, emp.hours - 40);
    const regularPay = regularHours * emp.rate;
    const overtimePay = overtimeHours * emp.rate * 1.5;
    const grossPay = regularPay + overtimePay + emp.tips;
    const taxFederal = grossPay * 0.12;
    const taxState = grossPay * 0.05;
    const taxFica = grossPay * 0.0765;
    const totalDeductions = taxFederal + taxState + taxFica;
    return {
      employee_name: emp.name,
      employee_id: emp.employee_id,
      regular_hours: parseFloat(regularHours.toFixed(2)),
      overtime_hours: parseFloat(overtimeHours.toFixed(2)),
      regular_pay: parseFloat(regularPay.toFixed(2)),
      overtime_pay: parseFloat(overtimePay.toFixed(2)),
      tips: parseFloat(emp.tips.toFixed(2)),
      gross_pay: parseFloat(grossPay.toFixed(2)),
      tax_federal: parseFloat(taxFederal.toFixed(2)),
      tax_state: parseFloat(taxState.toFixed(2)),
      tax_fica: parseFloat(taxFica.toFixed(2)),
      other_deductions: 0,
      garnishments: 0,
      workers_comp: parseFloat((grossPay * 0.01).toFixed(2)),
      net_pay: parseFloat((grossPay - totalDeductions).toFixed(2)),
      payment_method: "Direct Deposit",
    };
  });

  const totalGross = lineItems.reduce((s, e) => s + e.gross_pay, 0);
  const totalTaxes = lineItems.reduce((s, e) => s + e.tax_federal + e.tax_state + e.tax_fica, 0);
  const totalNet = lineItems.reduce((s, e) => s + e.net_pay, 0);

  const handleCreateRun = () => {
    createRun.mutate({
      pay_period_start: weekStart,
      pay_period_end: weekEnd,
      pay_date: format(new Date(weekEnd + "T00:00:00"), "yyyy-MM-dd"),
      status: "In Review",
      total_gross: parseFloat(totalGross.toFixed(2)),
      total_taxes: parseFloat(totalTaxes.toFixed(2)),
      total_deductions: parseFloat(totalTaxes.toFixed(2)),
      total_net: parseFloat(totalNet.toFixed(2)),
      employee_count: lineItems.length,
      line_items: lineItems,
    });
  };

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Payroll Runs</h1>
          <p className="text-muted-foreground mt-1">Process payroll from approved timesheets</p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === "runs" && (
            <Button onClick={() => setShowNew(true)}>
              <Play className="w-4 h-4" /> Run Payroll
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted rounded-xl p-1 w-fit">
        <button
          onClick={() => setActiveTab("runs")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === "runs" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          Payroll Runs
        </button>
        <button
          onClick={() => setActiveTab("adp")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${activeTab === "adp" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Link2 className="w-3.5 h-3.5" /> ADP Sync
        </button>
        <button
          onClick={() => setActiveTab("features")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${activeTab === "features" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          <CheckCheck className="w-3.5 h-3.5" /> Capabilities
        </button>
      </div>

      {/* ADP Tab */}
      {activeTab === "adp" && <ADPHoursSync />}

      {/* Features Tab */}
      {activeTab === "features" && (
        <div className="space-y-4">
          <p className="text-muted-foreground text-sm">The Pass supports the following payroll & HR capabilities — all in one platform.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { label: "Automated payroll processing with one click", done: true, link: "/payroll-runs" },
              { label: "Imports hours for multiple positions, calculates cash & credit tips", done: true, link: "/payroll-runs" },
              { label: "Manages paid time off and sick leave", done: true, link: "/time-off" },
              { label: "Supports multiple locations and business entities (multi-EIN)", done: true, link: "/venues" },
              { label: "Employee sharing across locations", done: true, link: "/team" },
              { label: "Direct integration with time clocking, scheduling & compliance", done: true, link: "/scheduling" },
              { label: "Onboarding and pay stub access for staff in the app", done: true, link: "/onboarding" },
              { label: "Automatic syncing of timesheets, tips, PTO, and payroll", done: true, link: "/payroll-runs" },
              { label: "Payroll tax calculation, payment, and filing", done: true, link: "/payroll-runs" },
              { label: "Integration with QuickBooks Online", done: true, link: "/integrations" },
              { label: "Easy management of employee benefits", done: true, link: "/benefits" },
              { label: "Labor reports: actuals, variance, overtime, attendance", done: true, link: "/labor-reports" },
            ].map((f, i) => (
              <a key={i} href={f.link} className="flex items-start gap-3 p-3 bg-card border border-border rounded-xl hover:bg-muted/40 transition-colors">
                <CheckCircle2 className="w-4 h-4 mt-0.5 text-green-400 shrink-0" />
                <span className="text-sm text-foreground">{f.label}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Payroll Runs List */}
      {activeTab === "runs" && <>

      <div className="space-y-3">
        {runs.map(run => (
          <Card key={run.id}>
            <CardContent className="pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <div>
                    <p className="font-semibold text-foreground">{run.pay_period_start} – {run.pay_period_end}</p>
                    <p className="text-xs text-muted-foreground">{run.employee_count} employees · Pay Date: {run.pay_date}</p>
                  </div>
                  <Badge variant="outline" className={STATUS_COLORS[run.status]}>{run.status}</Badge>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-lg font-bold text-foreground">${(run.total_net || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
                    <p className="text-xs text-muted-foreground">Net Pay</p>
                  </div>
                  <div className="flex gap-2">
                    {run.status === "In Review" && (
                      <Button size="sm" onClick={() => updateRun.mutate({ id: run.id, data: { status: "Approved" } })}>
                        <CheckCircle2 className="w-3 h-3" /> Approve
                      </Button>
                    )}
                    {run.status === "Approved" && (
                      <Button size="sm" onClick={() => updateRun.mutate({ id: run.id, data: { status: "Processed", processed_at: new Date().toISOString() } })}>
                        <Play className="w-3 h-3" /> Process
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => setExpandedRun(expandedRun === run.id ? null : run.id)}>
                      <FileText className="w-3 h-3" />
                      {expandedRun === run.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Expanded Line Items */}
              {expandedRun === run.id && run.line_items?.length > 0 && (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="text-left py-2 pr-4">Employee</th>
                        <th className="text-right py-2 pr-4">Reg Hrs</th>
                        <th className="text-right py-2 pr-4">OT Hrs</th>
                        <th className="text-right py-2 pr-4">Tips</th>
                        <th className="text-right py-2 pr-4">Gross</th>
                        <th className="text-right py-2 pr-4">Taxes</th>
                        <th className="text-right py-2">Net Pay</th>
                      </tr>
                    </thead>
                    <tbody>
                      {run.line_items.map((li, i) => (
                        <tr key={i} className="border-b border-border/50">
                          <td className="py-2 pr-4 font-medium text-foreground">{li.employee_name}</td>
                          <td className="text-right py-2 pr-4">{li.regular_hours?.toFixed(2)}</td>
                          <td className={`text-right py-2 pr-4 ${li.overtime_hours > 0 ? "text-red-400" : ""}`}>{li.overtime_hours?.toFixed(2)}</td>
                          <td className="text-right py-2 pr-4">${(li.tips || 0).toFixed(2)}</td>
                          <td className="text-right py-2 pr-4 font-semibold">${li.gross_pay?.toFixed(2)}</td>
                          <td className="text-right py-2 pr-4 text-red-400">-${((li.tax_federal || 0) + (li.tax_state || 0) + (li.tax_fica || 0)).toFixed(2)}</td>
                          <td className="text-right py-2 font-bold text-green-400">${li.net_pay?.toFixed(2)}</td>
                          <td className="text-right py-2">
                            <button onClick={() => setPayStub({ lineItem: li, run })} className="text-xs text-primary hover:underline flex items-center gap-0.5">
                              <Receipt className="w-3 h-3" /> Stub
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-border font-bold">
                        <td className="pt-2 text-foreground">Totals</td>
                        <td></td><td></td><td></td>
                        <td className="text-right pt-2">${run.total_gross?.toFixed(2)}</td>
                        <td className="text-right pt-2 text-red-400">-${run.total_taxes?.toFixed(2)}</td>
                        <td className="text-right pt-2 text-green-400">${run.total_net?.toFixed(2)}</td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        {runs.length === 0 && (
          <div className="bg-card border border-dashed border-border rounded-2xl p-12 text-center">
            <DollarSign className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
            <p className="text-muted-foreground font-medium">No payroll runs yet</p>
            <Button className="mt-4" onClick={() => setShowNew(true)}><Play className="w-4 h-4" /> Run First Payroll</Button>
          </div>
        )}
      </div>

      {/* New Payroll Run Dialog */}
      </>}
      <Dialog open={showNew} onOpenChange={setShowNew}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Run Payroll</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Week Selector */}
            <div>
              <p className="text-sm font-medium mb-2">Select Pay Period</p>
              <div className="flex gap-1 bg-muted rounded-xl p-1 w-fit">
                {[1, 2, 3].map(w => {
                  const ws = format(startOfWeek(subWeeks(new Date(), w), { weekStartsOn: 1 }), "MMM d");
                  const we = format(endOfWeek(subWeeks(new Date(), w), { weekStartsOn: 1 }), "MMM d");
                  return (
                    <button key={w} onClick={() => setSelectedWeek(w)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${selectedWeek === w ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}>
                      {ws} – {we}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-muted rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-foreground">{lineItems.length}</p>
                <p className="text-xs text-muted-foreground">Employees</p>
              </div>
              <div className="bg-muted rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-foreground">${totalGross.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">Gross Pay</p>
              </div>
              <div className="bg-muted rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-green-400">${totalNet.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">Net Pay</p>
              </div>
            </div>

            {/* Line Items Preview */}
            {lineItems.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-xs">
                  <thead className="bg-muted">
                    <tr>
                      <th className="text-left py-2 px-3">Employee</th>
                      <th className="text-right py-2 px-3">Hrs</th>
                      <th className="text-right py-2 px-3">OT</th>
                      <th className="text-right py-2 px-3">Tips</th>
                      <th className="text-right py-2 px-3">Gross</th>
                      <th className="text-right py-2 px-3">Net</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((li, i) => (
                      <tr key={i} className="border-t border-border">
                        <td className="py-2 px-3 font-medium">{li.employee_name}</td>
                        <td className="text-right py-2 px-3">{li.regular_hours}</td>
                        <td className={`text-right py-2 px-3 ${li.overtime_hours > 0 ? "text-red-400 font-medium" : ""}`}>{li.overtime_hours || "—"}</td>
                        <td className="text-right py-2 px-3">${li.tips.toFixed(2)}</td>
                        <td className="text-right py-2 px-3">${li.gross_pay.toFixed(2)}</td>
                        <td className="text-right py-2 px-3 text-green-400 font-semibold">${li.net_pay.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground text-sm">
                <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-muted-foreground/30" />
                No time entries found for this period. Employees must clock in/out first.
              </div>
            )}

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowNew(false)}>Cancel</Button>
              <Button className="flex-1" disabled={lineItems.length === 0 || createRun.isPending} onClick={handleCreateRun}>
                <Play className="w-4 h-4" /> {createRun.isPending ? "Creating..." : "Create Payroll Run"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Pay Stub Modal */}
      <PayStubModal
        open={!!payStub}
        onClose={() => setPayStub(null)}
        lineItem={payStub?.lineItem}
        run={payStub?.run}
      />
    </div>
  );
}