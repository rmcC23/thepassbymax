import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Sparkles, ClipboardList, Users, LayoutTemplate, ChevronRight } from "lucide-react";
import OnboardingProgress from "@/components/onboarding/OnboardingProgress";
import OnboardingTaskCard from "@/components/onboarding/OnboardingTaskCard";
import OnboardingManagerView from "@/components/onboarding/OnboardingManagerView";
import OnboardingTemplateManager from "@/components/onboarding/OnboardingTemplateManager";

const TABS = [
  { id: "my", label: "My Onboarding", icon: ClipboardList },
  { id: "team", label: "Team Status", icon: Users, managerOnly: true },
  { id: "templates", label: "Templates", icon: LayoutTemplate, managerOnly: true },
];

const CATEGORY_ORDER = ["Documents", "Policy", "Compliance", "Video", "Training", "SOP", "Quiz", "Orientation", "Equipment", "Other"];

export default function EmployeeOnboarding() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("my");
  const qc = useQueryClient();

  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);

  const isManager = user?.role && ["owner", "director", "general_manager", "kitchen_manager", "foh_manager", "admin"].includes(user.role);

  const { data: myTasks = [], isLoading } = useQuery({
    queryKey: ["my-onboarding", user?.id],
    queryFn: async () => {
      const emp = await base44.entities.Employee.filter({ user_id: user.id });
      if (!emp.length) return [];
      const empName = `${emp[0].first_name} ${emp[0].last_name}`;
      return base44.entities.OnboardingTask.filter({ employee_id: emp[0].id })
        .catch(() => base44.entities.OnboardingTask.filter({ employee_name: empName }));
    },
    enabled: !!user,
  });

  const completeTask = useMutation({
    mutationFn: ({ id, extra }) => base44.entities.OnboardingTask.update(id, {
      status: "Completed",
      completed_at: new Date().toISOString(),
      completed_by: user?.full_name,
      ...extra,
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-onboarding"] }),
  });

  // Sort tasks by category order, then by order field
  const sortedTasks = [...myTasks].sort((a, b) => {
    const ai = CATEGORY_ORDER.indexOf(a.category);
    const bi = CATEGORY_ORDER.indexOf(b.category);
    if (ai !== bi) return ai - bi;
    return (a.order || 0) - (b.order || 0);
  });

  const tabs = TABS.filter(t => !t.managerOnly || isManager);

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">Onboarding</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          {tab === "my" ? "Complete your onboarding checklist to get started." : tab === "team" ? "Track your team's onboarding compliance." : "Create and assign onboarding templates."}
        </p>
      </div>

      {/* Tabs */}
      {tabs.length > 1 && (
        <div className="flex gap-1 mb-6 p-1 rounded-xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.1)" }}>
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition-all ${tab === id ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              style={tab === id ? { background: "hsl(var(--primary))" } : {}}>
              <Icon className="w-3.5 h-3.5" />{label}
            </button>
          ))}
        </div>
      )}

      {/* My Onboarding */}
      {tab === "my" && (
        <>
          {isLoading ? (
            <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
          ) : myTasks.length === 0 ? (
            <div className="text-center py-16 rounded-2xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.1)" }}>
              <ClipboardList className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-base font-semibold text-foreground mb-1">No onboarding tasks yet</p>
              <p className="text-sm text-muted-foreground">Your manager will assign your onboarding checklist soon.</p>
            </div>
          ) : (
            <div className="space-y-5">
              <OnboardingProgress tasks={myTasks} />

              {/* Group tasks by category */}
              {CATEGORY_ORDER.map(cat => {
                const catTasks = sortedTasks.filter(t => t.category === cat);
                if (!catTasks.length) return null;
                return (
                  <div key={cat}>
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">{cat}</p>
                    <div className="space-y-2">
                      {catTasks.map(task => (
                        <OnboardingTaskCard
                          key={task.id}
                          task={task}
                          onComplete={(id, extra) => completeTask.mutate({ id, extra })}
                          disabled={completeTask.isPending}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Manager: Team Status */}
      {tab === "team" && <OnboardingManagerView />}

      {/* Manager: Templates */}
      {tab === "templates" && <OnboardingTemplateManager />}
    </div>
  );
}