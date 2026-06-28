import { useState, useEffect } from "react";
import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Plus, CheckCircle2, Circle, Trash2, UserPlus, Phone, Users, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmployeeDirectory from "@/components/team/EmployeeDirectory";
import TeamMessaging from "@/components/team/TeamMessaging";

const DEFAULT_TASKS = [
  "Complete W-4 and tax forms", "Provide ID documents (I-9)", "Set up direct deposit",
  "Review employee handbook", "Complete food safety training", "Kitchen orientation walkthrough",
  "Set up uniform/equipment", "Review schedule and time tracking"
];

const EMPTY_EMP = { full_name: "", email: "", phone: "", role: "", venue_name: "", employment_type: "Full-Time", start_date: "", status: "Onboarding", emergency_contact: "" };
const EMPTY_TASK = { employee_name: "", task: "", category: "Documents", status: "Pending", due_date: "", notes: "" };

export default function Onboarding() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState("onboarding");
  const [empOpen, setEmpOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [empForm, setEmpForm] = useState(EMPTY_EMP);
  const [taskForm, setTaskForm] = useState(EMPTY_TASK);
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [selectedMessageUser, setSelectedMessageUser] = useState(null);
  const [showMessaging, setShowMessaging] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  React.useEffect(() => {
    base44.auth.me().then(user => setCurrentUser(user));
  }, []);

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: () => base44.entities.Employee.list("-created_date"),
  });

  const { data: venues = [] } = useQuery({
    queryKey: ["venues"],
    queryFn: () => base44.entities.Venue.list(),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ["onboarding-tasks"],
    queryFn: () => base44.entities.OnboardingTask.list("-created_date"),
  });

  const saveEmp = useMutation({
    mutationFn: (d) => base44.entities.Employee.create(d),
    onSuccess: async (emp) => {
      await Promise.all(DEFAULT_TASKS.map(t =>
        base44.entities.OnboardingTask.create({ employee_name: emp.full_name, task: t, category: "Documents", status: "Pending" })
      ));
      qc.invalidateQueries({ queryKey: ["employees"] });
      qc.invalidateQueries({ queryKey: ["onboarding-tasks"] });
      setEmpOpen(false);
      setEmpForm(EMPTY_EMP);
    },
  });

  const updateTask = useMutation({
    mutationFn: ({ id, data }) => base44.entities.OnboardingTask.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["onboarding-tasks"] }),
  });

  const addTask = useMutation({
    mutationFn: (d) => base44.entities.OnboardingTask.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["onboarding-tasks"] }); setTaskOpen(false); setTaskForm(EMPTY_TASK); },
  });

  const removeTask = useMutation({
    mutationFn: (id) => base44.entities.OnboardingTask.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["onboarding-tasks"] }),
  });

  const onboardingEmployees = employees.filter(e => e.status === "Onboarding");
  const displayEmp = selectedEmp || (onboardingEmployees[0] || null);
  const empTasks = displayEmp ? tasks.filter(t => t.employee_name === displayEmp.full_name) : [];
  const completed = empTasks.filter(t => t.status === "Completed").length;

  const toggleTask = (task) => {
    const next = task.status === "Completed" ? "Pending" : "Completed";
    updateTask.mutate({ id: task.id, data: { status: next } });
  };

  const handleMessageUser = (user) => {
    setSelectedMessageUser(user);
    setShowMessaging(true);
  };

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Team & Onboarding</h1>
          <p className="text-muted-foreground mt-1">Manage employees, directory, and team communication</p>
        </div>
        {activeTab === "onboarding" && (
          <Button onClick={() => setEmpOpen(true)} className="gap-2"><UserPlus className="w-4 h-4" /> Add New Hire</Button>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="onboarding" className="gap-2">
            <UserPlus className="w-4 h-4" /> Onboarding
          </TabsTrigger>
          <TabsTrigger value="directory" className="gap-2">
            <Users className="w-4 h-4" /> Directory
          </TabsTrigger>
          <TabsTrigger value="messages" className="gap-2">
            <MessageSquare className="w-4 h-4" /> Messages
          </TabsTrigger>
        </TabsList>

        <TabsContent value="onboarding">
          {onboardingEmployees.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-12 text-center">
              <UserPlus className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
              <p className="font-medium text-muted-foreground">No employees currently onboarding.</p>
              <Button onClick={() => setEmpOpen(true)} className="mt-4 gap-2"><Plus className="w-4 h-4" /> Add New Hire</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="space-y-3">
                <h2 className="font-heading font-semibold text-foreground text-sm uppercase tracking-wider text-muted-foreground">New Hires</h2>
                {onboardingEmployees.map(emp => {
                  const empT = tasks.filter(t => t.employee_name === emp.full_name);
                  const done = empT.filter(t => t.status === "Completed").length;
                  const pct = empT.length > 0 ? Math.round((done / empT.length) * 100) : 0;
                  return (
                    <button key={emp.id} onClick={() => setSelectedEmp(emp)} className={`w-full text-left bg-card border rounded-xl p-4 transition-all ${displayEmp?.id === emp.id ? "border-primary shadow-sm" : "border-border hover:border-primary/50"}`}>
                      <p className="font-medium text-foreground">{emp.full_name}</p>
                      <p className="text-xs text-muted-foreground">{emp.role} {emp.venue_name ? `· ${emp.venue_name}` : ""}</p>
                      <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{done}/{empT.length} tasks complete</p>
                    </button>
                  );
                })}
              </div>

              {displayEmp && (
                <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="font-heading font-semibold text-foreground">{displayEmp.full_name}</h2>
                      <p className="text-xs text-muted-foreground">{completed}/{empTasks.length} completed</p>
                    </div>
                    <Button variant="outline" size="sm" className="gap-1.5" onClick={() => { setTaskForm({ ...EMPTY_TASK, employee_name: displayEmp.full_name }); setTaskOpen(true); }}>
                      <Plus className="w-3.5 h-3.5" /> Add Task
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {empTasks.map(task => (
                      <div key={task.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 group">
                        <button onClick={() => toggleTask(task)} className="shrink-0">
                          {task.status === "Completed"
                            ? <CheckCircle2 className="w-5 h-5 text-green-500" />
                            : <Circle className="w-5 h-5 text-muted-foreground" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${task.status === "Completed" ? "line-through text-muted-foreground" : "text-foreground"}`}>{task.task}</p>
                          {task.notes && <p className="text-xs text-muted-foreground truncate">{task.notes}</p>}
                        </div>
                        <Badge variant="secondary" className="text-xs shrink-0">{task.category}</Badge>
                        <button onClick={() => removeTask.mutate(task.id)} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {empTasks.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No tasks yet.</p>}
                  </div>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="directory">
          <EmployeeDirectory onMessageUser={handleMessageUser} />
        </TabsContent>

        <TabsContent value="messages">
          <div className="bg-card border border-border rounded-2xl p-12 text-center">
            <MessageSquare className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
            <p className="font-medium text-foreground mb-2">Team Messaging</p>
            <p className="text-muted-foreground mb-4">Message managers and coordinate with your team</p>
            <Button onClick={() => setShowMessaging(true)} className="gap-2">
              <MessageSquare className="w-4 h-4" /> Open Messages
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={empOpen} onOpenChange={setEmpOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add New Hire</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Full name*" value={empForm.full_name} onChange={e => setEmpForm(f => ({ ...f, full_name: e.target.value }))} />
            <Input placeholder="Email" value={empForm.email} onChange={e => setEmpForm(f => ({ ...f, email: e.target.value }))} />
            <Input placeholder="Phone" value={empForm.phone} onChange={e => setEmpForm(f => ({ ...f, phone: e.target.value }))} />
            <Input placeholder="Role / Job title" value={empForm.role} onChange={e => setEmpForm(f => ({ ...f, role: e.target.value }))} />
            <Select value={empForm.venue_name} onValueChange={v => setEmpForm(f => ({ ...f, venue_name: v }))}>
              <SelectTrigger><SelectValue placeholder="Select venue" /></SelectTrigger>
              <SelectContent>
                {venues.map(v => <SelectItem key={v.id} value={v.name}>{v.name}</SelectItem>)}
                <SelectItem value="Main Location">Main Location</SelectItem>
              </SelectContent>
            </Select>
            <Select value={empForm.employment_type} onValueChange={v => setEmpForm(f => ({ ...f, employment_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["Full-Time","Part-Time","Seasonal","Contractor"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="date" placeholder="Start date" value={empForm.start_date} onChange={e => setEmpForm(f => ({ ...f, start_date: e.target.value }))} />
            <div className="pt-1 pb-0.5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 mb-2">
                <Phone className="w-3.5 h-3.5" /> Emergency Contact
              </p>
              <Input
                placeholder="Name, relationship & phone (e.g. Jane Doe – Spouse – 555-1234)"
                value={empForm.emergency_contact}
                onChange={e => setEmpForm(f => ({ ...f, emergency_contact: e.target.value }))}
              />
            </div>
            <Button onClick={() => saveEmp.mutate(empForm)} disabled={!empForm.full_name || saveEmp.isPending} className="w-full">
              {saveEmp.isPending ? "Adding..." : "Add & Generate Tasks"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={taskOpen} onOpenChange={setTaskOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Onboarding Task</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Task description*" value={taskForm.task} onChange={e => setTaskForm(f => ({ ...f, task: e.target.value }))} />
            <Select value={taskForm.category} onValueChange={v => setTaskForm(f => ({ ...f, category: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["Documents","Training","Equipment","Orientation","Compliance","Other"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="date" value={taskForm.due_date} onChange={e => setTaskForm(f => ({ ...f, due_date: e.target.value }))} />
            <Textarea placeholder="Notes" value={taskForm.notes} onChange={e => setTaskForm(f => ({ ...f, notes: e.target.value }))} />
            <Button onClick={() => addTask.mutate(taskForm)} disabled={!taskForm.task || addTask.isPending} className="w-full">
              {addTask.isPending ? "Adding..." : "Add Task"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showMessaging} onOpenChange={setShowMessaging}>
        <DialogContent className="max-w-4xl h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5" /> Team Messaging
            </DialogTitle>
          </DialogHeader>
          <TeamMessaging
            initialRecipient={selectedMessageUser}
            onClose={() => setShowMessaging(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}