import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2, ChevronDown, ChevronUp, Wand2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const CATEGORIES = ["Documents", "Training", "Video", "SOP", "Quiz", "Policy", "Equipment", "Orientation", "Compliance", "Other"];

function TaskRow({ task, onChange, onDelete }) {
  return (
    <div className="flex items-start gap-2 p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid hsl(var(--border))" }}>
      <div className="flex-1 grid grid-cols-2 gap-2">
        <Input placeholder="Task name" value={task.task || ""} onChange={e => onChange({ ...task, task: e.target.value })} className="rounded-lg text-xs h-8" />
        <Select value={task.category || "Other"} onValueChange={v => onChange({ ...task, category: v })}>
          <SelectTrigger className="rounded-lg text-xs h-8"><SelectValue /></SelectTrigger>
          <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
        </Select>
        <Input placeholder="Description (optional)" value={task.description || ""} onChange={e => onChange({ ...task, description: e.target.value })} className="rounded-lg text-xs h-8 col-span-2" />
        <Input placeholder="Resource URL (video/doc link)" value={task.resource_url || ""} onChange={e => onChange({ ...task, resource_url: e.target.value })} className="rounded-lg text-xs h-8" />
        <Input type="number" placeholder="Due days after hire" value={task.due_days_after_hire || ""} onChange={e => onChange({ ...task, due_days_after_hire: Number(e.target.value) })} className="rounded-lg text-xs h-8" />
      </div>
      <button onClick={onDelete} className="p-1.5 rounded text-destructive hover:bg-destructive/10 mt-0.5">
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default function OnboardingTemplateManager() {
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState(null);
  const [newName, setNewName] = useState("");
  const [newDept, setNewDept] = useState("All");

  const { data: templates = [] } = useQuery({
    queryKey: ["onboarding-templates"],
    queryFn: () => base44.entities.OnboardingTemplate.list(),
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees-list"],
    queryFn: () => base44.entities.Employee.filter({ status: "active" }),
  });

  const createTemplate = useMutation({
    mutationFn: (data) => base44.entities.OnboardingTemplate.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["onboarding-templates"] }),
  });

  const updateTemplate = useMutation({
    mutationFn: ({ id, data }) => base44.entities.OnboardingTemplate.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["onboarding-templates"] }),
  });

  const deleteTemplate = useMutation({
    mutationFn: (id) => base44.entities.OnboardingTemplate.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["onboarding-templates"] }),
  });

  // Assign template to employee — creates OnboardingTask records
  const assignTemplate = useMutation({
    mutationFn: async ({ template, employee }) => {
      const hireDate = employee.hire_date ? new Date(employee.hire_date) : new Date();
      const taskPromises = (template.tasks || []).map((t, i) => {
        const dueDate = new Date(hireDate);
        dueDate.setDate(dueDate.getDate() + (t.due_days_after_hire || 7));
        return base44.entities.OnboardingTask.create({
          employee_id: employee.id,
          employee_name: `${employee.first_name} ${employee.last_name}`,
          task: t.task,
          category: t.category || "Other",
          description: t.description,
          resource_url: t.resource_url,
          resource_type: t.resource_type,
          requires_signature: t.requires_signature || false,
          signature_text: t.signature_text,
          quiz_questions: t.quiz_questions,
          quiz_pass_score: t.quiz_pass_score,
          due_date: dueDate.toISOString().split("T")[0],
          order: i,
          is_required: t.is_required !== false,
          status: "Pending",
        });
      });
      return Promise.all(taskPromises);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["all-onboarding-tasks"] }),
  });

  const [assignModal, setAssignModal] = useState(null);
  const [assignEmployee, setAssignEmployee] = useState("");

  const handleAddTask = (template) => {
    const newTask = { task: "", category: "Other", order: (template.tasks || []).length };
    updateTemplate.mutate({ id: template.id, data: { tasks: [...(template.tasks || []), newTask] } });
  };

  const handleUpdateTask = (template, idx, updated) => {
    const tasks = [...(template.tasks || [])];
    tasks[idx] = updated;
    updateTemplate.mutate({ id: template.id, data: { tasks } });
  };

  const handleDeleteTask = (template, idx) => {
    const tasks = (template.tasks || []).filter((_, i) => i !== idx);
    updateTemplate.mutate({ id: template.id, data: { tasks } });
  };

  return (
    <div className="space-y-4">
      {/* Create new template */}
      <div className="flex gap-2">
        <Input placeholder="Template name (e.g. FOH Server)" value={newName} onChange={e => setNewName(e.target.value)} className="rounded-xl flex-1" />
        <Select value={newDept} onValueChange={setNewDept}>
          <SelectTrigger className="w-32 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            {["FOH", "BOH", "Bar", "Management", "All"].map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button className="rounded-xl gap-2" disabled={!newName.trim()} onClick={() => { createTemplate.mutate({ name: newName, department: newDept, tasks: [] }); setNewName(""); }}>
          <Plus className="w-4 h-4" /> Create
        </Button>
      </div>

      {/* Template list */}
      {templates.map(template => (
        <div key={template.id} className="rounded-2xl overflow-hidden" style={{ border: "1px solid hsl(var(--border))", background: "rgba(255,255,255,0.02)" }}>
          <div className="flex items-center gap-3 p-4 cursor-pointer" onClick={() => setExpanded(expanded === template.id ? null : template.id)}>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">{template.name}</p>
              <p className="text-xs text-muted-foreground">{template.department} · {(template.tasks || []).length} tasks</p>
            </div>
            <Button size="sm" variant="outline" className="rounded-xl gap-1 text-xs" onClick={e => { e.stopPropagation(); setAssignModal(template); }}>
              <Users className="w-3.5 h-3.5" /> Assign
            </Button>
            <button onClick={e => { e.stopPropagation(); deleteTemplate.mutate(template.id); }} className="p-1.5 text-destructive hover:bg-destructive/10 rounded">
              <Trash2 className="w-4 h-4" />
            </button>
            {expanded === template.id ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </div>

          {expanded === template.id && (
            <div className="px-4 pb-4 space-y-2 border-t border-border">
              <p className="text-xs text-muted-foreground pt-3">Tasks in this template:</p>
              {(template.tasks || []).map((task, idx) => (
                <TaskRow key={idx} task={task}
                  onChange={updated => handleUpdateTask(template, idx, updated)}
                  onDelete={() => handleDeleteTask(template, idx)} />
              ))}
              <Button size="sm" variant="outline" className="rounded-xl gap-2 text-xs mt-1" onClick={() => handleAddTask(template)}>
                <Plus className="w-3.5 h-3.5" /> Add Task
              </Button>
            </div>
          )}
        </div>
      ))}

      {/* Assign modal */}
      {assignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }}>
          <div className="w-full max-w-sm rounded-2xl p-6 space-y-4" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>
            <h3 className="font-semibold text-foreground">Assign "{assignModal.name}"</h3>
            <Select value={assignEmployee} onValueChange={setAssignEmployee}>
              <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select employee..." /></SelectTrigger>
              <SelectContent>
                {employees.map(e => (
                  <SelectItem key={e.id} value={e.id}>{e.first_name} {e.last_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" size="sm" className="rounded-xl" onClick={() => setAssignModal(null)}>Cancel</Button>
              <Button size="sm" className="rounded-xl gap-2" disabled={!assignEmployee || assignTemplate.isPending}
                onClick={() => {
                  const emp = employees.find(e => e.id === assignEmployee);
                  assignTemplate.mutate({ template: assignModal, employee: emp }, {
                    onSuccess: () => { setAssignModal(null); setAssignEmployee(""); }
                  });
                }}>
                <Wand2 className="w-3.5 h-3.5" /> Assign & Create Tasks
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}