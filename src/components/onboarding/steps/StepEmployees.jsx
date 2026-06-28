import { useState, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Upload, CheckCircle2, Trash2, Users, FileText } from "lucide-react";
import { toast } from "sonner";
import StepShell from "../StepShell";
import { STEPS } from "../OnboardingProgress";


const ROLES = ["Server","Bartender","Host","Cook","Prep Cook","Dishwasher","Line Cook","Sous Chef","Chef","Manager","General Manager","Barista","Cashier","Other"];
const EMPTY = { first_name: "", last_name: "", email: "", role: "", status: "active" };

export default function StepEmployees({ onComplete }) {
  const step = STEPS.find(s => s.id === "employees");
  const qc = useQueryClient();
  const fileRef = useRef();
  const [form, setForm] = useState(EMPTY);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);

  const { data: venues = [] } = useQuery({ queryKey: ["venues"], queryFn: () => base44.entities.Venue.list() });
  const { data: employees = [] } = useQuery({ queryKey: ["employees"], queryFn: () => base44.entities.Employee.list() });

  const createEmp = useMutation({
    mutationFn: (d) => base44.entities.Employee.create(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      setForm(EMPTY);
      setAdding(false);
    },
  });

  const deleteEmp = useMutation({
    mutationFn: (id) => base44.entities.Employee.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });

  const f = (key) => (e) => setForm(p => ({ ...p, [key]: typeof e === "string" ? e : e.target.value }));

  const handleCSV = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    const text = await file.text();
    const lines = text.trim().split("\n");
    const headers = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/\s+/g, "_").replace(/"/g, ""));
    const rows = lines.slice(1).map(line => {
      const vals = line.split(",").map(v => v.trim().replace(/"/g, ""));
      return Object.fromEntries(headers.map((h, i) => [h, vals[i] || ""]));
    }).filter(r => r.first_name || r.name || r.full_name);

    let created = 0;
    for (const row of rows) {
      const fullName = row.full_name || row.name || `${row.first_name || ""} ${row.last_name || ""}`.trim();
      const parts = fullName.split(" ");
      await base44.entities.Employee.create({
        first_name: row.first_name || parts[0] || fullName,
        last_name: row.last_name || parts.slice(1).join(" ") || "",
        email: row.email || "",
        role: row.role || row.position || row.job_title || "employee",
        status: "active",
      });
      created++;
    }
    qc.invalidateQueries({ queryKey: ["employees"] });
    toast.success(`Imported ${created} employees`);
    setImporting(false);
    e.target.value = "";
  };

  const canSave = form.first_name.trim().length > 0;

  return (
    <StepShell
      step={step}
      title="Import your team"
      subtitle="Add employees manually or upload a CSV from your existing system."
      maxTip="You need at least one employee to create schedules. Add 3–5 key staff to get started fast."
      onNext={() => onComplete(employees)}
      nextDisabled={employees.length === 0}
      nextLabel={employees.length > 0 ? `Continue with ${employees.length} employee${employees.length !== 1 ? "s" : ""}` : "Add someone first"}
    >
      <Tabs defaultValue="manual" className="space-y-4">
        <TabsList className="grid grid-cols-2 w-full max-w-xs">
          <TabsTrigger value="manual" className="text-xs gap-1.5"><Plus className="w-3 h-3" />Manual</TabsTrigger>
          <TabsTrigger value="csv" className="text-xs gap-1.5"><FileText className="w-3 h-3" />CSV Import</TabsTrigger>
        </TabsList>

        <TabsContent value="manual" className="space-y-3 mt-0">
          {/* Employee list */}
          {employees.length > 0 && (
            <div className="space-y-2 max-h-44 overflow-y-auto">
              {employees.map(emp => (
                <div key={emp.id} className="flex items-center gap-3 bg-card border border-emerald-500/20 rounded-xl px-3 py-2">
                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                    {(emp.first_name?.[0] || "?").toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{emp.first_name} {emp.last_name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{emp.role}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="w-6 h-6 text-muted-foreground hover:text-destructive"
                    onClick={() => deleteEmp.mutate(emp.id)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {adding ? (
            <div className="border border-border rounded-xl p-4 space-y-3 bg-muted/10">
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="First name *" value={form.first_name} onChange={f("first_name")} autoFocus className="text-base" />
                <Input placeholder="Last name" value={form.last_name} onChange={f("last_name")} />
              </div>
              <Input placeholder="Email (optional)" value={form.email} onChange={f("email")} type="email" />
              <Select value={form.role} onValueChange={f("role")}>
                <SelectTrigger><SelectValue placeholder="Role / Position" /></SelectTrigger>
                <SelectContent>
                  {ROLES.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => setAdding(false)}>Cancel</Button>
                <Button size="sm" className="flex-1" disabled={!canSave || createEmp.isPending}
                  onClick={() => createEmp.mutate(form)}>
                  {createEmp.isPending ? "Adding…" : "Add Employee"}
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="outline" className="w-full gap-2 border-dashed" onClick={() => setAdding(true)}>
              <Plus className="w-4 h-4" /> Add Employee
            </Button>
          )}
        </TabsContent>

        <TabsContent value="csv" className="space-y-3 mt-0">
          <div className="border border-dashed border-border rounded-xl p-6 text-center space-y-3">
            <Upload className="w-8 h-8 mx-auto text-muted-foreground/40" />
            <div>
              <p className="text-sm font-medium">Upload a CSV file</p>
              <p className="text-xs text-muted-foreground mt-1">Columns: <code className="bg-muted px-1 rounded text-[11px]">first_name, last_name, email, role</code></p>
              <p className="text-xs text-muted-foreground">Also accepts: <code className="bg-muted px-1 rounded text-[11px]">full_name, name, position</code></p>
            </div>
            <Button variant="outline" className="gap-2" onClick={() => fileRef.current?.click()} disabled={importing}>
              <Upload className="w-4 h-4" /> {importing ? "Importing…" : "Choose CSV File"}
            </Button>
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleCSV} />
          </div>
          {employees.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              {employees.length} employee{employees.length !== 1 ? "s" : ""} in system
            </div>
          )}
        </TabsContent>
      </Tabs>
    </StepShell>
  );
}