import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Heart, Plus, CheckCircle2, XCircle, DollarSign, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const PLAN_TYPES = ["Health Insurance", "Dental", "Vision", "Life Insurance", "401k", "FSA", "HSA", "PTO", "Meal Allowance", "Other"];
const TYPE_ICONS = { "Health Insurance": "🏥", "Dental": "🦷", "Vision": "👁️", "Life Insurance": "🛡️", "401k": "💰", "FSA": "💳", "HSA": "🏦", "PTO": "🌴", "Meal Allowance": "🍽️", "Other": "📋" };
const EMPTY_PLAN = { name: "", type: "Health Insurance", provider: "", description: "", employee_cost_monthly: 0, employer_cost_monthly: 0, eligibility: "All Employees", is_active: true };
const EMPTY_ENROLLMENT = { employee_name: "", benefit_plan_name: "", venue_name: "", status: "Pending", enrollment_date: "", effective_date: "", notes: "" };

export default function Benefits() {
  const qc = useQueryClient();
  const [planOpen, setPlanOpen] = useState(false);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [planForm, setPlanForm] = useState(EMPTY_PLAN);
  const [enrollForm, setEnrollForm] = useState(EMPTY_ENROLLMENT);
  const [editingPlan, setEditingPlan] = useState(null);

  const { data: plans = [] } = useQuery({ queryKey: ["benefit-plans"], queryFn: () => base44.entities.BenefitPlan.list() });
  const { data: enrollments = [] } = useQuery({ queryKey: ["benefit-enrollments"], queryFn: () => base44.entities.BenefitEnrollment.list("-created_date") });
  const { data: employees = [] } = useQuery({ queryKey: ["employees"], queryFn: () => base44.entities.Employee.list() });

  const savePlan = useMutation({
    mutationFn: (d) => editingPlan ? base44.entities.BenefitPlan.update(editingPlan, d) : base44.entities.BenefitPlan.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["benefit-plans"] }); setPlanOpen(false); setEditingPlan(null); setPlanForm(EMPTY_PLAN); },
  });

  const deletePlan = useMutation({
    mutationFn: (id) => base44.entities.BenefitPlan.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["benefit-plans"] }),
  });

  const saveEnrollment = useMutation({
    mutationFn: (d) => base44.entities.BenefitEnrollment.create({ ...d, enrollment_date: new Date().toISOString().split("T")[0] }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["benefit-enrollments"] }); setEnrollOpen(false); setEnrollForm(EMPTY_ENROLLMENT); },
  });

  const updateEnrollment = useMutation({
    mutationFn: ({ id, status }) => base44.entities.BenefitEnrollment.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["benefit-enrollments"] }),
  });

  const activePlans = plans.filter(p => p.is_active);

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Benefits Marketplace</h1>
          <p className="text-muted-foreground mt-1">Manage benefit plans and employee enrollments</p>
        </div>
      </div>

      <Tabs defaultValue="plans">
        <TabsList>
          <TabsTrigger value="plans">Benefit Plans</TabsTrigger>
          <TabsTrigger value="enrollments">Enrollments</TabsTrigger>
        </TabsList>

        <TabsContent value="plans" className="space-y-4 mt-4">
          <div className="flex justify-end">
            <Button onClick={() => { setPlanForm(EMPTY_PLAN); setEditingPlan(null); setPlanOpen(true); }} className="gap-2">
              <Plus className="w-4 h-4" /> Add Plan
            </Button>
          </div>
          {activePlans.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-12 text-center">
              <Heart className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
              <p className="font-medium text-muted-foreground">No benefit plans yet. Add your first plan.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activePlans.map(plan => (
                <div key={plan.id} className="bg-card border border-border rounded-2xl p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{TYPE_ICONS[plan.type] || "📋"}</span>
                      <div>
                        <h3 className="font-heading font-semibold text-foreground">{plan.name}</h3>
                        <p className="text-xs text-muted-foreground">{plan.type}</p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => { setPlanForm(plan); setEditingPlan(plan.id); setPlanOpen(true); }}><Pencil className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="text-destructive" onClick={() => deletePlan.mutate(plan.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </div>
                  {plan.description && <p className="text-sm text-muted-foreground mb-3">{plan.description}</p>}
                  <div className="space-y-1.5 text-sm">
                    {plan.provider && <p className="text-muted-foreground">Provider: <span className="text-foreground font-medium">{plan.provider}</span></p>}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Employee cost:</span>
                      <span className="font-medium text-foreground">${plan.employee_cost_monthly || 0}/mo</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Employer covers:</span>
                      <span className="font-medium text-green-600">${plan.employer_cost_monthly || 0}/mo</span>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-xs mt-3">{plan.eligibility}</Badge>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="enrollments" className="space-y-4 mt-4">
          <div className="flex justify-end">
            <Button onClick={() => { setEnrollForm(EMPTY_ENROLLMENT); setEnrollOpen(true); }} className="gap-2">
              <Plus className="w-4 h-4" /> Enroll Employee
            </Button>
          </div>
          {enrollments.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-12 text-center">
              <p className="font-medium text-muted-foreground">No enrollments yet.</p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-2xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Employee</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Plan</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Venue</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {enrollments.map(en => (
                    <tr key={en.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium text-foreground">{en.employee_name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{en.benefit_plan_name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{en.venue_name || "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${en.status === "Enrolled" ? "bg-green-100 text-green-700" : en.status === "Waived" ? "bg-muted text-muted-foreground" : "bg-yellow-100 text-yellow-700"}`}>{en.status}</span>
                      </td>
                      <td className="px-4 py-3 flex gap-2">
                        {en.status === "Pending" && <>
                          <Button size="sm" variant="outline" onClick={() => updateEnrollment.mutate({ id: en.id, status: "Enrolled" })}>Enroll</Button>
                          <Button size="sm" variant="ghost" onClick={() => updateEnrollment.mutate({ id: en.id, status: "Waived" })}>Waive</Button>
                        </>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Plan dialog */}
      <Dialog open={planOpen} onOpenChange={setPlanOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingPlan ? "Edit Plan" : "Add Benefit Plan"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Plan name*" value={planForm.name} onChange={e => setPlanForm(f => ({ ...f, name: e.target.value }))} />
            <Select value={planForm.type} onValueChange={v => setPlanForm(f => ({ ...f, type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{PLAN_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
            <Input placeholder="Provider" value={planForm.provider} onChange={e => setPlanForm(f => ({ ...f, provider: e.target.value }))} />
            <Textarea placeholder="Description" value={planForm.description} onChange={e => setPlanForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            <div className="grid grid-cols-2 gap-2">
              <Input type="number" placeholder="Employee cost/mo $" value={planForm.employee_cost_monthly} onChange={e => setPlanForm(f => ({ ...f, employee_cost_monthly: Number(e.target.value) }))} />
              <Input type="number" placeholder="Employer cost/mo $" value={planForm.employer_cost_monthly} onChange={e => setPlanForm(f => ({ ...f, employer_cost_monthly: Number(e.target.value) }))} />
            </div>
            <Select value={planForm.eligibility} onValueChange={v => setPlanForm(f => ({ ...f, eligibility: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["All Employees","Full-Time Only","Part-Time Only","Management Only"].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
            </Select>
            <Button onClick={() => savePlan.mutate(planForm)} disabled={!planForm.name || savePlan.isPending} className="w-full">
              {savePlan.isPending ? "Saving..." : editingPlan ? "Save Changes" : "Add Plan"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Enrollment dialog */}
      <Dialog open={enrollOpen} onOpenChange={setEnrollOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Enroll Employee</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Select value={enrollForm.employee_name} onValueChange={v => setEnrollForm(f => ({ ...f, employee_name: v }))}>
              <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
              <SelectContent>{employees.map(e => <SelectItem key={e.id} value={e.full_name}>{e.full_name}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={enrollForm.benefit_plan_name} onValueChange={v => setEnrollForm(f => ({ ...f, benefit_plan_name: v }))}>
              <SelectTrigger><SelectValue placeholder="Select plan" /></SelectTrigger>
              <SelectContent>{plans.filter(p => p.is_active).map(p => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
            <Input type="date" placeholder="Effective date" value={enrollForm.effective_date} onChange={e => setEnrollForm(f => ({ ...f, effective_date: e.target.value }))} />
            <Button onClick={() => saveEnrollment.mutate(enrollForm)} disabled={!enrollForm.employee_name || !enrollForm.benefit_plan_name || saveEnrollment.isPending} className="w-full">
              {saveEnrollment.isPending ? "Enrolling..." : "Submit Enrollment"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}