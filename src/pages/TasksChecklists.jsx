import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import {
  ClipboardList, Plus, Clock, AlertCircle, Check,
  ChevronRight, Users, BarChart2, Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ChecklistRunner from "@/components/checklists/ChecklistRunner";
import TemplateEditor from "@/components/checklists/TemplateEditor";

const TYPE_CONFIG = {
  opening:    { label: "Opening",    emoji: "🌅", color: "text-amber-400 border-amber-500/30 bg-amber-500/10" },
  closing:    { label: "Closing",    emoji: "🌙", color: "text-blue-400 border-blue-500/30 bg-blue-500/10" },
  line_check: { label: "Line Check", emoji: "🍳", color: "text-orange-400 border-orange-500/30 bg-orange-500/10" },
  cleaning:   { label: "Cleaning",   emoji: "🧹", color: "text-teal-400 border-teal-500/30 bg-teal-500/10" },
  recurring:  { label: "Recurring",  emoji: "🔄", color: "text-purple-400 border-purple-500/30 bg-purple-500/10" },
  custom:     { label: "Custom",     emoji: "📋", color: "text-slate-400 border-slate-500/30 bg-slate-500/10" },
};

const TYPE_ORDER = ["opening", "line_check", "closing", "cleaning", "recurring", "custom"];

export default function TasksChecklists() {
  const [tab, setTab] = useState("today");
  const [activeRun, setActiveRun] = useState(null);
  const [showEditor, setShowEditor] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [user, setUser] = useState(null);
  const queryClient = useQueryClient();
  const todayStr = format(new Date(), "yyyy-MM-dd");

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: todayRuns = [], isLoading: runsLoading } = useQuery({
    queryKey: ["checklist-runs-today", todayStr],
    queryFn: () => base44.entities.ChecklistRun.filter({ date: todayStr }),
  });

  const { data: templates = [], isLoading: tmplLoading } = useQuery({
    queryKey: ["checklist-templates"],
    queryFn: () => base44.entities.ChecklistTemplate.list("-created_date"),
  });

  const { data: historyRuns = [], isLoading: historyLoading } = useQuery({
    queryKey: ["checklist-runs-history"],
    queryFn: () => base44.entities.ChecklistRun.list("-date", 60),
    enabled: tab === "history",
  });

  const createRunMutation = useMutation({
    mutationFn: (template) =>
      base44.entities.ChecklistRun.create({
        template_id: template.id,
        template_name: template.name,
        checklist_type: template.checklist_type,
        location_id: template.location_ids?.[0] || "",
        date: todayStr,
        shift: template.shift || "any",
        due_time: template.due_time || "",
        status: "in_progress",
        items: (template.items || []).map(item => ({
          ...item,
          completed: false,
          completed_at: null,
          completed_by_name: null,
          photo_url: null,
          notes: null,
        })),
        started_at: new Date().toISOString(),
        completion_pct: 0,
      }),
    onSuccess: (newRun) => {
      queryClient.invalidateQueries({ queryKey: ["checklist-runs-today"] });
      setActiveRun(newRun);
    },
  });

  const handleStart = (template) => {
    const existing = todayRuns.find(r => r.template_id === template.id);
    if (existing) {
      setActiveRun(existing);
    } else {
      createRunMutation.mutate(template);
    }
  };

  const isOverdue = (run) => {
    if (!run.due_time || run.status === "completed") return false;
    const [h, m] = run.due_time.split(":").map(Number);
    const due = new Date();
    due.setHours(h, m, 0, 0);
    return new Date() > due;
  };

  const activeTemplates = templates.filter(t => t.is_active !== false);
  const completedToday = todayRuns.filter(r => r.status === "completed").length;
  const overdueRuns = todayRuns.filter(r => isOverdue(r));
  const overdueCount = overdueRuns.length;

  const groupedTemplates = TYPE_ORDER.reduce((acc, type) => {
    const group = activeTemplates.filter(t => t.checklist_type === type);
    if (group.length) acc[type] = group;
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border px-4 md:px-8 py-5">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2.5">
                <ClipboardList className="w-7 h-7 text-primary" />
                Checklists
              </h1>
              <p className="text-muted-foreground text-sm mt-1">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
            </div>
            <Button
              className="gap-2 shrink-0"
              onClick={() => { setEditingTemplate(null); setShowEditor(true); }}
            >
              <Plus className="w-4 h-4" /> New
            </Button>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-5 flex-wrap text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-muted-foreground">{completedToday}/{todayRuns.length} done today</span>
            </div>
            {overdueCount > 0 && (
              <div className="flex items-center gap-1.5 text-destructive">
                <AlertCircle className="w-4 h-4" />
                <span>{overdueCount} overdue</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-muted-foreground">
              <ClipboardList className="w-4 h-4" />
              <span>{activeTemplates.length} active checklists</span>
            </div>
          </div>

          {todayRuns.length > 0 && (
            <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-700"
                style={{ width: `${(completedToday / todayRuns.length) * 100}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-border bg-card sticky top-0 z-10 px-4 md:px-8">
        <div className="max-w-5xl mx-auto flex">
          {[
            { id: "today", label: "Today", badge: overdueCount },
            { id: "templates", label: "Templates" },
            { id: "history", label: "History" },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative px-4 py-3.5 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                tab === t.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
              {t.badge > 0 && (
                <span className="bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center leading-none">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 md:px-8 py-6">

        {/* TODAY */}
        {tab === "today" && (
          <div className="space-y-6">
            {overdueCount > 0 && (
              <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-destructive text-sm">Overdue Checklists</p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {overdueRuns.map(r => r.template_name).join(", ")} — past due
                  </p>
                </div>
              </div>
            )}

            {runsLoading || tmplLoading ? (
              <div className="grid gap-3">
                {[1,2,3].map(i => <div key={i} className="bg-card border border-border rounded-xl h-20 animate-pulse" />)}
              </div>
            ) : activeTemplates.length === 0 ? (
              <div className="text-center py-24">
                <ClipboardList className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
                <p className="font-semibold text-muted-foreground text-lg">No checklists yet</p>
                <p className="text-muted-foreground text-sm mt-1 mb-5">Create a template to get started</p>
                <Button className="gap-2" onClick={() => { setEditingTemplate(null); setShowEditor(true); }}>
                  <Plus className="w-4 h-4" /> Create First Checklist
                </Button>
              </div>
            ) : (
              Object.entries(groupedTemplates).map(([type, tmplts]) => {
                const cfg = TYPE_CONFIG[type];
                return (
                  <div key={type}>
                    <h2 className="text-xs font-bold tracking-widest uppercase text-muted-foreground mb-3 flex items-center gap-2">
                      {cfg.emoji} {cfg.label}
                    </h2>
                    <div className="grid gap-3">
                      {tmplts.map(template => {
                        const run = todayRuns.find(r => r.template_id === template.id);
                        const overdue = run && isOverdue(run);
                        const done = run?.status === "completed";
                        const pct = run?.completion_pct || 0;

                        return (
                          <div
                            key={template.id}
                            onClick={() => handleStart(template)}
                            className={`bg-card border rounded-xl p-4 flex items-center gap-4 cursor-pointer hover:shadow-md transition-all active:scale-[0.99] ${
                              done ? "border-green-500/30 bg-green-500/5"
                              : overdue ? "border-destructive/40"
                              : "border-border hover:border-primary/30"
                            }`}
                          >
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl shrink-0 ${
                              done ? "bg-green-500/20"
                              : overdue ? "bg-destructive/15"
                              : "bg-muted"
                            }`}>
                              {done
                                ? <Check className="w-6 h-6 text-green-500" />
                                : overdue
                                ? <AlertCircle className="w-5 h-5 text-destructive" />
                                : cfg.emoji}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className={`font-semibold text-sm ${done ? "line-through text-muted-foreground" : "text-foreground"}`}>
                                  {template.name}
                                </p>
                                {overdue && <Badge variant="destructive" className="text-[10px] px-1.5 py-0.5">Overdue</Badge>}
                                {done && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/20 text-green-500 border border-green-500/30 font-medium">
                                    Done
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-3 mt-1 flex-wrap">
                                <span className="text-xs text-muted-foreground">{template.items?.length || 0} tasks</span>
                                {template.due_time && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> Due {template.due_time}
                                  </span>
                                )}
                                {template.assigned_roles?.length > 0 && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Users className="w-3 h-3" /> {template.assigned_roles.join(", ")}
                                  </span>
                                )}
                              </div>

                              {run && !done && pct > 0 && (
                                <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden w-32">
                                  <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                                </div>
                              )}
                            </div>

                            <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TEMPLATES */}
        {tab === "templates" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-muted-foreground">{templates.length} templates</p>
              <Button size="sm" className="gap-2" onClick={() => { setEditingTemplate(null); setShowEditor(true); }}>
                <Plus className="w-4 h-4" /> New
              </Button>
            </div>

            {tmplLoading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => <div key={i} className="bg-card border border-border rounded-xl h-16 animate-pulse" />)}
              </div>
            ) : templates.length === 0 ? (
              <div className="text-center py-20">
                <ClipboardList className="w-14 h-14 text-muted-foreground/20 mx-auto mb-4" />
                <p className="text-muted-foreground">No templates yet</p>
                <Button className="mt-4 gap-2" onClick={() => { setEditingTemplate(null); setShowEditor(true); }}>
                  <Plus className="w-4 h-4" /> Create Template
                </Button>
              </div>
            ) : (
              templates.map(template => {
                const cfg = TYPE_CONFIG[template.checklist_type] || TYPE_CONFIG.custom;
                return (
                  <div key={template.id} className="bg-card border border-border rounded-xl p-4 flex items-center gap-4">
                    <div className="text-2xl shrink-0">{cfg.emoji}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm text-foreground">{template.name}</p>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${cfg.color}`}>
                          {cfg.label}
                        </span>
                        {template.is_active === false && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full border border-border text-muted-foreground">Inactive</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <span className="text-xs text-muted-foreground">{template.items?.length || 0} tasks</span>
                        <span className="text-xs text-muted-foreground capitalize">{template.frequency}</span>
                        {template.due_time && <span className="text-xs text-muted-foreground">Due {template.due_time}</span>}
                        {template.assigned_roles?.length > 0 && (
                          <span className="text-xs text-muted-foreground">{template.assigned_roles.join(", ")}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button variant="ghost" size="sm" onClick={() => { setEditingTemplate(template); setShowEditor(true); }}>
                        Edit
                      </Button>
                      <Button size="sm" onClick={() => { setTab("today"); handleStart(template); }}>
                        Start
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* HISTORY */}
        {tab === "history" && (
          <div className="space-y-3">
            {historyLoading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => <div key={i} className="bg-card border border-border rounded-xl h-16 animate-pulse" />)}
              </div>
            ) : historyRuns.length === 0 ? (
              <div className="text-center py-20">
                <BarChart2 className="w-14 h-14 text-muted-foreground/20 mx-auto mb-4" />
                <p className="text-muted-foreground">No history yet</p>
              </div>
            ) : (
              historyRuns.map(run => {
                const cfg = TYPE_CONFIG[run.checklist_type] || TYPE_CONFIG.custom;
                return (
                  <div
                    key={run.id}
                    className="bg-card border border-border rounded-xl p-4 flex items-center gap-4 cursor-pointer hover:border-primary/30 transition-colors"
                    onClick={() => setActiveRun(run)}
                  >
                    <div className="text-2xl shrink-0">{cfg.emoji}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground">{run.template_name}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {format(parseISO(run.date), "MMM d, yyyy")}
                        </span>
                        <span className="text-xs text-muted-foreground">{run.completion_pct || 0}% complete</span>
                        {run.completed_by_name && (
                          <span className="text-xs text-muted-foreground">by {run.completed_by_name}</span>
                        )}
                      </div>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium border ${
                      run.status === "completed"
                        ? "bg-green-500/20 text-green-500 border-green-500/30"
                        : run.status === "overdue"
                        ? "bg-destructive/20 text-destructive border-destructive/30"
                        : "bg-muted text-muted-foreground border-border"
                    }`}>
                      {run.status === "completed" ? "Complete"
                       : run.status === "overdue" ? "Overdue"
                       : run.status === "in_progress" ? "In Progress"
                       : "Pending"}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Checklist Runner overlay */}
      {activeRun && (
        <ChecklistRunner
          run={activeRun}
          user={user}
          onClose={() => setActiveRun(null)}
          onUpdate={(updated) => {
            setActiveRun(updated);
            queryClient.invalidateQueries({ queryKey: ["checklist-runs-today"] });
            queryClient.invalidateQueries({ queryKey: ["checklist-runs-history"] });
          }}
        />
      )}

      {/* Template Editor */}
      {showEditor && (
        <TemplateEditor
          template={editingTemplate}
          onClose={() => { setShowEditor(false); setEditingTemplate(null); }}
          onSave={() => {
            queryClient.invalidateQueries({ queryKey: ["checklist-templates"] });
            setShowEditor(false);
            setEditingTemplate(null);
          }}
        />
      )}
    </div>
  );
}