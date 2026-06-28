import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Search, CheckCircle2, AlertCircle, Clock, ChevronRight, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";

function EmployeeOnboardingRow({ employee, tasks }) {
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === "Completed").length;
  const required = tasks.filter(t => t.is_required);
  const requiredDone = required.filter(t => t.status === "Completed").length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const allRequiredDone = requiredDone === required.length;
  const overdue = tasks.filter(t => t.status !== "Completed" && t.due_date && new Date(t.due_date) < new Date());

  return (
    <div className="flex items-center gap-3 p-4 rounded-xl transition-all hover:bg-muted/20"
      style={{ border: "1px solid rgba(56,189,248,0.08)" }}>
      {/* Avatar */}
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-sm font-bold"
        style={{ background: "rgba(56,189,248,0.1)", color: "#38bdf8" }}>
        {employee.charAt(0).toUpperCase()}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{employee}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <div className="w-24 h-1.5 rounded-full bg-muted overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: pct === 100 ? "#4ade80" : pct >= 60 ? "#facc15" : "#38bdf8" }} />
          </div>
          <span className="text-[10px] text-muted-foreground">{pct}% • {completed}/{total}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {overdue.length > 0 && (
          <Badge className="text-[10px] bg-destructive/10 text-destructive border-destructive/20 border">
            {overdue.length} overdue
          </Badge>
        )}
        {allRequiredDone
          ? <CheckCircle2 className="w-4 h-4 text-green-400" />
          : <AlertCircle className="w-4 h-4 text-amber-400" />}
        <span className="text-[10px] text-muted-foreground hidden sm:block">
          {allRequiredDone ? "Compliant" : `${required.length - requiredDone} req. pending`}
        </span>
      </div>
    </div>
  );
}

export default function OnboardingManagerView() {
  const [search, setSearch] = useState("");

  const { data: allTasks = [], isLoading } = useQuery({
    queryKey: ["all-onboarding-tasks"],
    queryFn: () => base44.entities.OnboardingTask.list("-created_date", 500),
  });

  // Group tasks by employee
  const byEmployee = allTasks.reduce((acc, task) => {
    const name = task.employee_name || "Unknown";
    if (!acc[name]) acc[name] = [];
    acc[name].push(task);
    return acc;
  }, {});

  const filtered = Object.entries(byEmployee).filter(([name]) =>
    !search || name.toLowerCase().includes(search.toLowerCase())
  );

  const totalEmployees = filtered.length;
  const compliant = filtered.filter(([, tasks]) => {
    const required = tasks.filter(t => t.is_required);
    return required.every(t => t.status === "Completed");
  }).length;

  if (isLoading) return <div className="flex justify-center py-10"><div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total Employees", value: totalEmployees, color: "#38bdf8", Icon: Users },
          { label: "Fully Compliant", value: compliant, color: "#4ade80", Icon: CheckCircle2 },
          { label: "Pending Compliance", value: totalEmployees - compliant, color: "#facc15", Icon: AlertCircle },
        ].map(({ label, value, color, Icon }) => (
          <div key={label} className="rounded-xl p-3 text-center" style={{ background: `${color}0e`, border: `1px solid ${color}20` }}>
            <Icon className="w-4 h-4 mx-auto mb-1" style={{ color }} />
            <p className="text-xl font-bold" style={{ color }}>{value}</p>
            <p className="text-[10px] text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search employee..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 rounded-xl" />
      </div>

      {/* Employee list */}
      <div className="space-y-2">
        {filtered.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No onboarding records found.</p>
        )}
        {filtered.map(([name, tasks]) => (
          <EmployeeOnboardingRow key={name} employee={name} tasks={tasks} />
        ))}
      </div>
    </div>
  );
}