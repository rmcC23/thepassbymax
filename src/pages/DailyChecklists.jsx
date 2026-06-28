import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Plus, CheckCircle2, Circle, ClipboardList, Trash2, Copy, History, User, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

const TYPE_COLORS = {
  Opening: "bg-green-500/20 text-green-400 border border-green-500/30",
  Closing: "bg-blue-500/20 text-blue-400 border border-blue-500/30",
  "Mid-Shift": "bg-amber-500/20 text-amber-400 border border-amber-500/30",
  Weekly: "bg-purple-500/20 text-purple-400 border border-purple-500/30"
};

const DEPT_COLORS = {
  FOH: "bg-cyan-500/10 text-cyan-400",
  BOH: "bg-orange-500/10 text-orange-400",
  Bar: "bg-pink-500/10 text-pink-400",
  Management: "bg-indigo-500/10 text-indigo-400",
  All: "bg-muted text-muted-foreground"
};

export default function DailyChecklists() {
  const today = format(new Date(), "yyyy-MM-dd");
  const [showNew, setShowNew] = useState(false);
  const [viewChecklist, setViewChecklist] = useState(null);
  const [completerName, setCompleterName] = useState("");
  const [pendingToggle, setPendingToggle] = useState(null); // { checklist, idx }
  const [form, setForm] = useState({ title: "", type: "Opening", department: "BOH", date: today, tasks: [] });
  const [newTask, setNewTask] = useState("");
  const [historyDate, setHistoryDate] = useState(today);
  const qc = useQueryClient();

  const { data: checklists = [], isLoading } = useQuery({
    queryKey: ["checklists"],
    queryFn: () => base44.entities.DailyChecklist.list("-date", 300),
  });

  const create = useMutation({
    mutationFn: (d) => base44.entities.DailyChecklist.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["checklists"] }); setShowNew(false); toast.success("Checklist created!"); }
  });
  const update = useMutation({
    mutationFn: ({ id, data }) => base44.entities.DailyChecklist.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["checklists"] })
  });
  const remove = useMutation({
    mutationFn: (id) => base44.entities.DailyChecklist.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["checklists"] })
  });

  const todayLists = checklists.filter(c => c.date === today);
  const pastLists = checklists.filter(c => c.date !== today);

  // Templates = unique checklist titles that have appeared more than once
  const templateCandidates = Object.values(
    checklists.reduce((acc, c) => {
      const key = `${c.title}__${c.type}__${c.department}`;
      if (!acc[key]) acc[key] = c;
      return acc;
    }, {})
  );

  const confirmToggle = () => {
    if (!pendingToggle) return;
    const { checklist, idx } = pendingToggle;
    const tasks = [...(checklist.tasks || [])];
    const completing = !tasks[idx].completed;
    tasks[idx] = {
      ...tasks[idx],
      completed: completing,
      completed_by: completing ? (completerName || "Staff") : null,
      completed_at: completing ? new Date().toISOString() : null,
    };
    const allDone = tasks.every(t => t.completed);
    update.mutate({ id: checklist.id, data: { tasks, status: allDone ? "Complete" : "In Progress", completed_by: allDone ? (completerName || "Staff") : checklist.completed_by } });
    setPendingToggle(null);
    setCompleterName("");
  };

  const addTask = () => {
    if (!newTask.trim()) return;
    setForm(p => ({ ...p, tasks: [...p.tasks, { task: newTask.trim(), completed: false }] }));
    setNewTask("");
  };

  // History: all completions grouped by date
  const historyLists = pastLists.filter(c => c.date === historyDate);

  // Build audit trail: all tasks with completed_by across all checklists
  const auditRows = checklists
    .flatMap(c => (c.tasks || []).filter(t => t.completed && t.completed_by).map(t => ({
      date: c.date,
      checklist: c.title,
      department: c.department,
      task: t.task,
      completed_by: t.completed_by,
      completed_at: t.completed_at,
    })))
    .sort((a, b) => (b.completed_at || "").localeCompare(a.completed_at || ""))
    .slice(0, 100);

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Task Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Create task lists by location, department, or role — with full records of who did what and when.</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => { setForm({ title: "", type: "Opening", department: "BOH", date: today, tasks: [] }); setShowNew(true); }}>
          <Plus className="w-4 h-4" /> New Checklist
        </Button>
      </div>

      <Tabs defaultValue="today">
        <TabsList className="rounded-xl">
          <TabsTrigger value="today">Today</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="audit">Who Did What</TabsTrigger>
        </TabsList>

        {/* ── TODAY TAB ── */}
        <TabsContent value="today" className="mt-4 space-y-3">
          <h2 className="font-semibold text-foreground">{format(new Date(), "EEEE, MMMM d, yyyy")}</h2>
          {isLoading ? <div className="h-20 bg-muted rounded-2xl animate-pulse" /> :
            todayLists.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl p-8 text-center text-muted-foreground">
                <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="font-medium">No checklists for today.</p>
                <p className="text-sm mt-1">Create a new one or use a template below.</p>
              </div>
            ) : (
              todayLists.map(cl => {
                const done = (cl.tasks || []).filter(t => t.completed).length;
                const total = (cl.tasks || []).length;
                return (
                  <div key={cl.id} className="bg-card border border-border rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_COLORS[cl.type]}`}>{cl.type}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${DEPT_COLORS[cl.department] || "bg-muted text-muted-foreground"}`}>{cl.department}</span>
                        <h3 className="font-semibold text-foreground">{cl.title}</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-mono">{done}/{total}</span>
                        {done === total && total > 0 && <Badge className="bg-green-500/20 text-green-400 border border-green-500/30 text-xs">Complete ✓</Badge>}
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove.mutate(cl.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5">
                      <div className="bg-primary h-1.5 rounded-full transition-all duration-300" style={{ width: total > 0 ? `${(done / total) * 100}%` : "0%" }} />
                    </div>
                    <div className="space-y-1">
                      {(cl.tasks || []).map((task, i) => (
                        <button key={i} onClick={() => setPendingToggle({ checklist: cl, idx: i })}
                          className="flex items-center gap-3 w-full text-left hover:bg-muted/50 rounded-xl px-2 py-2 transition-colors group">
                          {task.completed
                            ? <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                            : <Circle className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-primary" />}
                          <span className={`text-sm flex-1 ${task.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>{task.task}</span>
                          {task.completed_by && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0">
                              <User className="w-3 h-3" />{task.completed_by}
                              {task.completed_at && <><Clock className="w-3 h-3 ml-1" />{format(new Date(task.completed_at), "h:mm a")}</>}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })
            )
          }
        </TabsContent>

        {/* ── TEMPLATES TAB ── */}
        <TabsContent value="templates" className="mt-4 space-y-3">
          <p className="text-sm text-muted-foreground">Reuse any past checklist as a template for today.</p>
          {templateCandidates.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-8 text-center text-muted-foreground">
              <p>Create checklists first — they'll appear here as reusable templates.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {templateCandidates.map((t, i) => (
                <div key={i} className="bg-card border border-border rounded-2xl p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_COLORS[t.type]}`}>{t.type}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${DEPT_COLORS[t.department] || "bg-muted text-muted-foreground"}`}>{t.department}</span>
                      </div>
                      <p className="font-semibold text-foreground">{t.title}</p>
                      <p className="text-xs text-muted-foreground">{(t.tasks || []).length} tasks</p>
                    </div>
                    <Button size="sm" variant="outline" className="gap-1.5 rounded-xl shrink-0" onClick={() => {
                      setForm({ title: t.title, type: t.type, department: t.department, date: today, tasks: (t.tasks || []).map(task => ({ task: task.task, completed: false })) });
                      setShowNew(true);
                    }}>
                      <Copy className="w-3.5 h-3.5" /> Use Today
                    </Button>
                  </div>
                  <div className="space-y-0.5">
                    {(t.tasks || []).slice(0, 4).map((task, j) => (
                      <p key={j} className="text-xs text-muted-foreground pl-1">• {task.task}</p>
                    ))}
                    {(t.tasks || []).length > 4 && <p className="text-xs text-muted-foreground pl-1">+ {(t.tasks || []).length - 4} more...</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ── HISTORY TAB ── */}
        <TabsContent value="history" className="mt-4 space-y-3">
          <div className="flex items-center gap-3">
            <label className="text-xs text-muted-foreground font-medium">Select Date</label>
            <input type="date" value={historyDate} onChange={e => setHistoryDate(e.target.value)}
              className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" />
          </div>
          {historyLists.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-8 text-center text-muted-foreground">
              <History className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No checklists found for {historyDate}.</p>
            </div>
          ) : (
            historyLists.map(cl => {
              const done = (cl.tasks || []).filter(t => t.completed).length;
              const total = (cl.tasks || []).length;
              return (
                <div key={cl.id} className="bg-card border border-border rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_COLORS[cl.type]}`}>{cl.type}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${DEPT_COLORS[cl.department] || "bg-muted text-muted-foreground"}`}>{cl.department}</span>
                      <h3 className="font-semibold text-foreground">{cl.title}</h3>
                    </div>
                    <span className="text-xs text-muted-foreground">{done}/{total} completed</span>
                  </div>
                  <div className="space-y-1">
                    {(cl.tasks || []).map((task, i) => (
                      <div key={i} className="flex items-center gap-3 px-2 py-2 rounded-xl bg-muted/40">
                        {task.completed ? <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" /> : <Circle className="w-4 h-4 text-muted-foreground shrink-0" />}
                        <span className={`text-sm flex-1 ${task.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>{task.task}</span>
                        {task.completed_by && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0">
                            <User className="w-3 h-3" />{task.completed_by}
                            {task.completed_at && <><Clock className="w-3 h-3 ml-1" />{format(new Date(task.completed_at), "h:mm a")}</>}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </TabsContent>

        {/* ── AUDIT / WHO DID WHAT TAB ── */}
        <TabsContent value="audit" className="mt-4 space-y-3">
          <p className="text-sm text-muted-foreground">Full record of who completed each task and when.</p>
          {auditRows.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-8 text-center text-muted-foreground">
              <User className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No completion records yet. Complete tasks with your name to see records here.</p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    {["Date", "Checklist", "Dept", "Task", "Completed By", "Time"].map(h => (
                      <th key={h} className="text-left px-4 py-3 font-medium text-muted-foreground text-xs whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {auditRows.map((row, i) => (
                    <tr key={i} className="hover:bg-muted/30">
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{row.date}</td>
                      <td className="px-4 py-2.5 font-medium text-foreground text-xs">{row.checklist}</td>
                      <td className="px-4 py-2.5 text-xs"><span className={`px-2 py-0.5 rounded-full text-xs ${DEPT_COLORS[row.department] || "bg-muted text-muted-foreground"}`}>{row.department}</span></td>
                      <td className="px-4 py-2.5 text-xs text-foreground">{row.task}</td>
                      <td className="px-4 py-2.5 text-xs font-medium text-foreground flex items-center gap-1"><User className="w-3 h-3 text-primary" />{row.completed_by}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{row.completed_at ? format(new Date(row.completed_at), "MMM d, h:mm a") : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ── WHO IS COMPLETING THIS TASK? DIALOG ── */}
      <Dialog open={!!pendingToggle} onOpenChange={() => { setPendingToggle(null); setCompleterName(""); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Who completed this?</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">"{pendingToggle?.checklist?.tasks?.[pendingToggle?.idx]?.task}"</p>
            <Input placeholder="Enter your name (optional)" value={completerName} onChange={e => setCompleterName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && confirmToggle()} className="rounded-xl" autoFocus />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => { setPendingToggle(null); setCompleterName(""); }}>Cancel</Button>
              <Button className="flex-1 rounded-xl" onClick={confirmToggle}>
                <CheckCircle2 className="w-4 h-4" /> Mark Complete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── VIEW PAST CHECKLIST DIALOG ── */}
      <Dialog open={!!viewChecklist} onOpenChange={() => setViewChecklist(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{viewChecklist?.title}</DialogTitle>
            <p className="text-sm text-muted-foreground">{viewChecklist?.date} · {viewChecklist?.department}</p>
          </DialogHeader>
          {viewChecklist && (
            <div className="space-y-2">
              {(viewChecklist.tasks || []).map((task, i) => (
                <div key={i} className="flex items-center gap-3 px-2 py-1.5 rounded-xl bg-muted/40">
                  {task.completed ? <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" /> : <Circle className="w-4 h-4 text-muted-foreground shrink-0" />}
                  <span className={`text-sm flex-1 ${task.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>{task.task}</span>
                  {task.completed_by && <span className="text-xs text-muted-foreground shrink-0 flex items-center gap-1"><User className="w-3 h-3" />{task.completed_by}</span>}
                  {task.completed_at && <span className="text-xs text-muted-foreground shrink-0">{format(new Date(task.completed_at), "h:mm a")}</span>}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── NEW CHECKLIST DIALOG ── */}
      <Dialog open={showNew} onOpenChange={setShowNew}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-xl">New Checklist</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Checklist title (e.g. BOH Opening)" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className="rounded-xl" />
            <div className="grid grid-cols-2 gap-3">
              <Select value={form.type} onValueChange={v => setForm(p => ({ ...p, type: v }))}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{["Opening", "Closing", "Mid-Shift", "Weekly"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={form.department} onValueChange={v => setForm(p => ({ ...p, department: v }))}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{["FOH", "BOH", "Bar", "Management", "All"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} className="rounded-xl" />
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">Tasks</p>
              <div className="space-y-1.5 mb-2">
                {form.tasks.map((t, i) => (
                  <div key={i} className="flex items-center gap-2 bg-muted rounded-lg px-3 py-1.5 text-sm">
                    <Circle className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <span className="flex-1">{t.task}</span>
                    <button onClick={() => setForm(p => ({ ...p, tasks: p.tasks.filter((_, j) => j !== i) }))} className="text-destructive text-xs">✕</button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input placeholder="Add a task..." value={newTask} onChange={e => setNewTask(e.target.value)} onKeyDown={e => e.key === "Enter" && addTask()} className="rounded-xl" />
                <Button variant="outline" size="sm" onClick={addTask} className="rounded-xl shrink-0">Add</Button>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowNew(false)}>Cancel</Button>
              <Button className="rounded-xl" onClick={() => create.mutate({ ...form, status: "Pending" })} disabled={!form.title || form.tasks.length === 0}>
                Create Checklist
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}