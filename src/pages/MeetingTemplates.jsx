import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Plus, BookOpen, Edit2, Trash2, Calendar, ChevronRight,
  Clock, Users, Repeat2, Star, ArrowLeft, Loader2, Check
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const CATEGORIES = ["operations", "finance", "team", "training", "safety", "executive", "custom"];
const SCOPES = ["company", "region", "venue", "department"];
const ROLES = ["owner", "director", "general_manager", "kitchen_manager", "foh_manager", "employee"];
const DURATIONS = [15, 30, 45, 60, 90, 120];
const RECURRENCES = ["none", "daily", "weekly", "biweekly", "monthly"];

const CATEGORY_COLOR = {
  operations: "bg-emerald-500/20 text-emerald-300",
  finance:    "bg-blue-500/20 text-blue-300",
  team:       "bg-purple-500/20 text-purple-300",
  training:   "bg-amber-500/20 text-amber-300",
  safety:     "bg-red-500/20 text-red-300",
  executive:  "bg-primary/20 text-primary",
  custom:     "bg-muted text-muted-foreground",
};

const SYSTEM_TEMPLATES = [
  {
    name: "Weekly Manager Meeting",
    description: "Weekly touchpoint for all location managers",
    category: "operations",
    scope: "venue",
    default_duration_minutes: 30,
    default_invited_roles: ["general_manager", "kitchen_manager", "foh_manager"],
    suggested_recurrence: "weekly",
    agenda_template: `## Agenda
1. Last week recap — wins and misses
2. Sales review — actual vs. budget
3. Labor cost review
4. This week schedule and staffing
5. Open issues and follow-ups
6. Action items`,
    is_system: true,
  },
  {
    name: "Daily Standup",
    description: "Quick daily sync — what's happening today",
    category: "operations",
    scope: "venue",
    default_duration_minutes: 15,
    default_invited_roles: ["general_manager", "kitchen_manager", "foh_manager"],
    suggested_recurrence: "daily",
    agenda_template: `## Daily Standup
- Today's reservations and events
- Staffing status
- 86 items and prep needs
- Open issues from yesterday`,
    is_system: true,
  },
  {
    name: "Monthly P&L Review",
    description: "Financial performance review with leadership",
    category: "finance",
    scope: "company",
    default_duration_minutes: 60,
    default_invited_roles: ["owner", "director", "general_manager"],
    suggested_recurrence: "monthly",
    agenda_template: `## Monthly P&L Review
1. Revenue summary — food, beverage, liquor
2. Prime cost analysis
3. Labor cost vs. budget
4. Vendor cost review
5. Action items for next month`,
    is_system: true,
  },
  {
    name: "New Employee Orientation",
    description: "Onboarding meeting for new team members",
    category: "training",
    scope: "venue",
    default_duration_minutes: 90,
    default_invited_roles: ["general_manager", "employee"],
    suggested_recurrence: "none",
    agenda_template: `## New Employee Orientation
1. Welcome and introductions
2. Company culture and values
3. Location overview and tour
4. Systems and tools walkthrough
5. Schedule and expectations
6. Q&A`,
    is_system: true,
  },
  {
    name: "Safety Review",
    description: "Monthly safety and compliance review",
    category: "safety",
    scope: "venue",
    default_duration_minutes: 30,
    default_invited_roles: ["general_manager", "kitchen_manager"],
    suggested_recurrence: "monthly",
    agenda_template: `## Safety Review
1. Incident reports from last month
2. Temperature log compliance
3. HACCP checklist status
4. Equipment maintenance status
5. Staff certification status
6. Corrective actions`,
    is_system: true,
  },
  {
    name: "Cross-Location Directors Meeting",
    description: "Multi-site leadership sync",
    category: "executive",
    scope: "region",
    default_duration_minutes: 60,
    default_invited_roles: ["owner", "director", "general_manager"],
    suggested_recurrence: "biweekly",
    agenda_template: `## Cross-Location Meeting
1. Each location: KPI summary (3 min each)
2. Shared challenges
3. Best practices to share
4. Labor and scheduling coordination
5. Upcoming events and impacts
6. Action items by location`,
    is_system: true,
  },
];

function TemplateCard({ template, onEdit, onDelete, onUse }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-4 hover:border-primary/40 transition-all group">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <p className="font-bold text-foreground">{template.name}</p>
            {template.is_system && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
          </div>
          {template.description && <p className="text-xs text-muted-foreground">{template.description}</p>}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        <Badge className={cn("text-xs capitalize", CATEGORY_COLOR[template.category] || "bg-muted text-muted-foreground")}>
          {template.category}
        </Badge>
        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <Clock className="w-3 h-3" /> {template.default_duration_minutes}m
        </span>
        <span className="text-xs text-muted-foreground capitalize flex items-center gap-1">
          <Repeat2 className="w-3 h-3" /> {template.suggested_recurrence}
        </span>
        <span className="text-xs text-muted-foreground capitalize">
          {template.scope}
        </span>
      </div>

      {template.default_invited_roles?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {template.default_invited_roles.map(r => (
            <span key={r} className="text-[10px] bg-primary/10 text-primary/80 px-1.5 py-0.5 rounded capitalize">{r.replace("_", " ")}</span>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <Button size="sm" className="flex-1 rounded-xl gap-1.5" onClick={() => onUse(template)}>
          <Calendar className="w-3.5 h-3.5" /> Use Template
        </Button>
        {!template.is_system && (
          <>
            <Button size="sm" variant="outline" className="rounded-xl px-2.5" onClick={() => onEdit(template)}>
              <Edit2 className="w-3.5 h-3.5" />
            </Button>
            <Button size="sm" variant="ghost" className="rounded-xl px-2.5 text-destructive" onClick={() => onDelete(template.id)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

const BLANK = {
  name: "", description: "", category: "operations", scope: "venue",
  default_duration_minutes: 30, agenda_template: "", default_invited_roles: [],
  suggested_recurrence: "none",
};

function TemplateFormDialog({ open, onOpenChange, template }) {
  const qc = useQueryClient();
  const [form, setForm] = useState(template || BLANK);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const save = async () => {
    setSaving(true);
    if (template?.id) {
      await base44.entities.MeetingTemplate.update(template.id, form);
      toast.success("Template updated");
    } else {
      await base44.entities.MeetingTemplate.create(form);
      toast.success("Template created");
    }
    qc.invalidateQueries({ queryKey: ["meeting-templates"] });
    setSaving(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{template ? "Edit Template" : "New Template"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-1">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Template Name</p>
            <Input value={form.name} onChange={e => set("name", e.target.value)} placeholder="e.g. Weekly Manager Meeting" className="rounded-xl" autoFocus />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Description</p>
            <Input value={form.description} onChange={e => set("description", e.target.value)} placeholder="What is this meeting for?" className="rounded-xl" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-2">Category</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map(c => (
                <button key={c} onClick={() => set("category", c)}
                  className={cn("px-3 py-1.5 rounded-xl border text-xs font-medium capitalize",
                    form.category === c ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground"
                  )}>{c}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-2">Scope</p>
            <div className="flex gap-2 flex-wrap">
              {SCOPES.map(s => (
                <button key={s} onClick={() => set("scope", s)}
                  className={cn("px-3 py-1.5 rounded-xl border text-xs font-medium capitalize",
                    form.scope === s ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground"
                  )}>{s}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-2">Default Duration</p>
            <div className="flex flex-wrap gap-2">
              {DURATIONS.map(d => (
                <button key={d} onClick={() => set("default_duration_minutes", d)}
                  className={cn("px-3 py-1.5 rounded-xl border text-xs font-medium",
                    form.default_duration_minutes === d ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground"
                  )}>{d < 60 ? `${d}m` : `${d / 60}h`}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-2">Default Invite Roles</p>
            <div className="flex flex-wrap gap-2">
              {ROLES.map(r => {
                const sel = (form.default_invited_roles || []).includes(r);
                return (
                  <button key={r} onClick={() => set("default_invited_roles", sel ? (form.default_invited_roles || []).filter(x => x !== r) : [...(form.default_invited_roles || []), r])}
                    className={cn("px-3 py-1.5 rounded-xl border text-xs font-medium capitalize",
                      sel ? "bg-primary/20 text-primary border-primary/40" : "border-border text-muted-foreground"
                    )}>{r.replace("_", " ")}</button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-2">Suggested Recurrence</p>
            <div className="flex flex-wrap gap-2">
              {RECURRENCES.map(r => (
                <button key={r} onClick={() => set("suggested_recurrence", r)}
                  className={cn("px-3 py-1.5 rounded-xl border text-xs font-medium capitalize",
                    form.suggested_recurrence === r ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground"
                  )}>{r}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Agenda Template</p>
            <textarea
              value={form.agenda_template}
              onChange={e => set("agenda_template", e.target.value)}
              placeholder="## Agenda&#10;1. Topic one&#10;2. Topic two"
              rows={6}
              className="w-full bg-input border border-border rounded-xl px-3 py-2 text-sm text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring font-mono"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1 rounded-xl" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button className="flex-1 rounded-xl gap-2" onClick={save} disabled={!form.name || saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {template ? "Save Changes" : "Create Template"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function MeetingTemplates() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [editTemplate, setEditTemplate] = useState(null);
  const [filterCategory, setFilterCategory] = useState("all");
  const [seeded, setSeeded] = useState(false);

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ["meeting-templates"],
    queryFn: () => base44.entities.MeetingTemplate.list(),
  });

  const seedTemplates = useMutation({
    mutationFn: async () => {
      for (const t of SYSTEM_TEMPLATES) {
        await base44.entities.MeetingTemplate.create(t);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["meeting-templates"] });
      toast.success("System templates loaded!");
    },
  });

  const deleteTemplate = useMutation({
    mutationFn: (id) => base44.entities.MeetingTemplate.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["meeting-templates"] }),
  });

  const filtered = filterCategory === "all" ? templates : templates.filter(t => t.category === filterCategory);

  const handleUse = (template) => {
    navigate("/meetings", { state: { openSchedule: true, template } });
  };

  return (
    <div className="min-h-screen bg-background px-4 md:px-8 py-6 max-w-5xl mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link to="/meetings">
            <Button variant="ghost" size="icon" className="rounded-xl"><ArrowLeft className="w-4 h-4" /></Button>
          </Link>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2.5">
              <BookOpen className="w-7 h-7 text-primary" /> Meeting Templates
            </h1>
            <p className="text-muted-foreground text-sm mt-1">Reusable agendas for every meeting type</p>
          </div>
        </div>
        <div className="flex gap-2">
          {templates.filter(t => t.is_system).length === 0 && (
            <Button variant="outline" className="gap-1.5 rounded-xl text-sm" onClick={() => seedTemplates.mutate()} disabled={seedTemplates.isPending}>
              {seedTemplates.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className="w-4 h-4" />}
              Load System Templates
            </Button>
          )}
          <Button className="gap-1.5 rounded-xl text-sm" onClick={() => { setEditTemplate(null); setShowForm(true); }}>
            <Plus className="w-4 h-4" /> New Template
          </Button>
        </div>
      </div>

      {/* Category filter */}
      <div className="flex gap-2 flex-wrap mb-5">
        {["all", ...CATEGORIES].map(c => (
          <button key={c} onClick={() => setFilterCategory(c)}
            className={cn("text-xs px-3 py-1.5 rounded-xl border font-medium capitalize transition-colors",
              filterCategory === c ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:text-foreground"
            )}>
            {c}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => <div key={i} className="h-48 bg-card border border-border rounded-2xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen className="w-14 h-14 text-muted-foreground/20 mx-auto mb-4" />
          <p className="font-semibold text-muted-foreground text-lg">No templates yet</p>
          <p className="text-sm text-muted-foreground mb-5">Load system templates or create your own</p>
          <Button className="gap-2" onClick={() => seedTemplates.mutate()} disabled={seedTemplates.isPending}>
            <Star className="w-4 h-4" /> Load System Templates
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(t => (
            <TemplateCard
              key={t.id}
              template={t}
              onEdit={(t) => { setEditTemplate(t); setShowForm(true); }}
              onDelete={(id) => deleteTemplate.mutate(id)}
              onUse={handleUse}
            />
          ))}
        </div>
      )}

      {showForm && (
        <TemplateFormDialog
          open
          onOpenChange={setShowForm}
          template={editTemplate}
        />
      )}
    </div>
  );
}