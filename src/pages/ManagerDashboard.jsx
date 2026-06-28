import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, isToday, parseISO } from "date-fns";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CheckSquare, Star, Users, AlertTriangle, Clock, ChevronRight,
  ClipboardList, UserCheck, TrendingUp, Bell, ArrowRight
} from "lucide-react";

const todayStr = format(new Date(), "yyyy-MM-dd");

function StatusBadge({ status }) {
  const map = {
    Pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    "In Progress": "bg-blue-500/20 text-blue-400 border-blue-500/30",
    Complete: "bg-green-500/20 text-green-400 border-green-500/30",
    New: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    Reviewing: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    "Phone Screen": "bg-purple-500/20 text-purple-400 border-purple-500/30",
    Interview: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    Offer: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    Hired: "bg-green-500/20 text-green-400 border-green-500/30",
    Rejected: "bg-red-500/20 text-red-400 border-red-500/30",
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded border font-medium ${map[status] || "bg-muted text-muted-foreground border-border"}`}>
      {status}
    </span>
  );
}

function StarRating({ value }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star key={s} className={`w-3 h-3 ${s <= value ? "text-amber-400 fill-amber-400" : "text-muted-foreground"}`} />
      ))}
    </div>
  );
}

function SectionHeader({ icon: Icon, title, count, linkTo, linkLabel }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-primary" />
        </div>
        <h2 className="font-heading text-lg font-semibold text-foreground">{title}</h2>
        {count !== undefined && (
          <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full font-medium">{count}</span>
        )}
      </div>
      {linkTo && (
        <Link to={linkTo}>
          <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground hover:text-foreground text-xs">
            {linkLabel || "View all"} <ArrowRight className="w-3 h-3" />
          </Button>
        </Link>
      )}
    </div>
  );
}

// ── Checklists Panel ──────────────────────────────────────────────
function ChecklistsPanel() {
  const { data: checklists = [], isLoading } = useQuery({
    queryKey: ["checklists-today"],
    queryFn: () => base44.entities.DailyChecklist.filter({ date: todayStr }),
  });

  const pending = checklists.filter(c => c.status !== "Complete");
  const completed = checklists.filter(c => c.status === "Complete");

  return (
    <Card>
      <CardHeader className="pb-3">
        <SectionHeader
          icon={CheckSquare}
          title="Today's Checklists"
          count={pending.length > 0 ? `${pending.length} pending` : undefined}
          linkTo="/daily-checklists"
          linkLabel="Manage"
        />
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : checklists.length === 0 ? (
          <div className="text-center py-6">
            <CheckSquare className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-50" />
            <p className="text-sm text-muted-foreground">No checklists for today</p>
            <Link to="/daily-checklists">
              <Button variant="outline" size="sm" className="mt-3">Create Checklist</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {checklists.map(c => {
              const total = c.tasks?.length || 0;
              const done = c.tasks?.filter(t => t.completed).length || 0;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <div key={c.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 hover:bg-muted/70 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-foreground truncate">{c.title}</span>
                      <StatusBadge status={c.status || "Pending"} />
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{done}/{total}</span>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs shrink-0">{c.type}</Badge>
                </div>
              );
            })}
            {completed.length > 0 && (
              <p className="text-xs text-green-400 text-right pt-1">✓ {completed.length} completed today</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Shift Reports Panel ───────────────────────────────────────────
function ShiftReportsPanel() {
  const { data: reports = [], isLoading } = useQuery({
    queryKey: ["shift-reports-today"],
    queryFn: () => base44.entities.ShiftReport.filter({ date: todayStr }),
  });

  const flagged = reports.filter(r => r.would_flag_manager);

  return (
    <Card>
      <CardHeader className="pb-3">
        <SectionHeader
          icon={ClipboardList}
          title="Today's Shift Reports"
          count={flagged.length > 0 ? `${flagged.length} flagged` : undefined}
          linkTo="/shift-reports"
          linkLabel="View"
        />
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : reports.length === 0 ? (
          <div className="text-center py-6">
            <ClipboardList className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-50" />
            <p className="text-sm text-muted-foreground">No shift reports submitted yet today</p>
          </div>
        ) : (
          <div className="space-y-2">
            {flagged.length > 0 && (
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 mb-3">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span className="text-sm text-red-400 font-medium">{flagged.length} report{flagged.length > 1 ? "s" : ""} flagged for manager attention</span>
              </div>
            )}
            {reports.map(r => (
              <div key={r.id} className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${r.would_flag_manager ? "bg-red-500/5 border border-red-500/20" : "bg-muted/40 hover:bg-muted/70"}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-foreground">{r.employee_name}</span>
                    {r.would_flag_manager && <AlertTriangle className="w-3.5 h-3.5 text-red-400" />}
                  </div>
                  {r.overall_rating && (
                    <div className="mt-1"><StarRating value={r.overall_rating} /></div>
                  )}
                  {r.shift_start && r.shift_end && (
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {r.shift_start} – {r.shift_end}
                    </p>
                  )}
                  {r.flag_details && (
                    <p className="text-xs text-red-400/80 mt-1 truncate">{r.flag_details}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Applicants Panel ──────────────────────────────────────────────
function ApplicantsPanel() {
  const { data: applicants = [], isLoading } = useQuery({
    queryKey: ["applicants-active"],
    queryFn: () => base44.entities.Applicant.list("-created_date", 50),
  });

  const activeStages = ["New", "Reviewing", "Phone Screen", "Interview", "Offer"];
  const active = applicants.filter(a => activeStages.includes(a.stage));

  const stageCounts = activeStages.reduce((acc, stage) => {
    acc[stage] = active.filter(a => a.stage === stage).length;
    return acc;
  }, {});

  const stageColors = {
    New: "bg-blue-500/20 text-blue-400",
    Reviewing: "bg-yellow-500/20 text-yellow-400",
    "Phone Screen": "bg-purple-500/20 text-purple-400",
    Interview: "bg-orange-500/20 text-orange-400",
    Offer: "bg-emerald-500/20 text-emerald-400",
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <SectionHeader
          icon={Users}
          title="Applicant Pipeline"
          count={active.length > 0 ? `${active.length} active` : undefined}
          linkTo="/applicant-tracking"
          linkLabel="Open ATS"
        />
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : active.length === 0 ? (
          <div className="text-center py-6">
            <Users className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-50" />
            <p className="text-sm text-muted-foreground">No active applicants</p>
            <Link to="/applicant-tracking">
              <Button variant="outline" size="sm" className="mt-3">View ATS</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Stage summary pills */}
            <div className="flex flex-wrap gap-2 pb-2 border-b border-border">
              {activeStages.map(stage => stageCounts[stage] > 0 && (
                <div key={stage} className={`text-xs px-2.5 py-1 rounded-full font-medium ${stageColors[stage]}`}>
                  {stageCounts[stage]} {stage}
                </div>
              ))}
            </div>
            {/* Recent applicants */}
            {active.slice(0, 6).map(a => (
              <div key={a.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/40 hover:bg-muted/70 transition-colors">
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-xs font-semibold text-primary">{a.first_name?.[0]}{a.last_name?.[0]}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{a.first_name} {a.last_name}</p>
                  <p className="text-xs text-muted-foreground truncate">{a.job_title}</p>
                </div>
                <StatusBadge status={a.stage} />
              </div>
            ))}
            {active.length > 6 && (
              <Link to="/applicant-tracking" className="block text-center text-xs text-primary hover:underline pt-1">
                +{active.length - 6} more applicants →
              </Link>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Quick Stats Bar ───────────────────────────────────────────────
function QuickStats() {
  const { data: checklists = [] } = useQuery({
    queryKey: ["checklists-today"],
    queryFn: () => base44.entities.DailyChecklist.filter({ date: todayStr }),
  });
  const { data: reports = [] } = useQuery({
    queryKey: ["shift-reports-today"],
    queryFn: () => base44.entities.ShiftReport.filter({ date: todayStr }),
  });
  const { data: applicants = [] } = useQuery({
    queryKey: ["applicants-active"],
    queryFn: () => base44.entities.Applicant.list("-created_date", 50),
  });

  const pendingChecklists = checklists.filter(c => c.status !== "Complete").length;
  const flaggedReports = reports.filter(r => r.would_flag_manager).length;
  const newApplicants = applicants.filter(a => a.stage === "New").length;
  const interviewsToday = applicants.filter(a => {
    if (!a.interview_date) return false;
    return isToday(parseISO(a.interview_date));
  }).length;

  const stats = [
    { label: "Pending Checklists", value: pendingChecklists, icon: CheckSquare, alert: pendingChecklists > 0, link: "/daily-checklists" },
    { label: "Flagged Reports", value: flaggedReports, icon: AlertTriangle, alert: flaggedReports > 0, link: "/clock-in" },
    { label: "New Applicants", value: newApplicants, icon: UserCheck, alert: false, link: "/applicant-tracking" },
    { label: "Interviews Today", value: interviewsToday, icon: Clock, alert: false, link: "/applicant-tracking" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {stats.map(({ label, value, icon: Icon, alert, link }) => (
        <Link key={label} to={link}>
          <div className={`rounded-xl p-4 border flex items-center gap-3 transition-all hover:scale-[1.02] cursor-pointer ${alert && value > 0 ? "border-red-500/40 bg-red-500/5" : "border-border bg-card"}`}>
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${alert && value > 0 ? "bg-red-500/15" : "bg-primary/10"}`}>
              <Icon className={`w-4 h-4 ${alert && value > 0 ? "text-red-400" : "text-primary"}`} />
            </div>
            <div>
              <p className={`text-2xl font-bold font-heading ${alert && value > 0 ? "text-red-400" : "text-foreground"}`}>{value}</p>
              <p className="text-xs text-muted-foreground leading-tight">{label}</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────
export default function ManagerDashboard() {
  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Bell className="w-4 h-4 text-primary" />
          <span className="text-sm text-muted-foreground">{format(new Date(), "EEEE, MMMM d, yyyy")}</span>
        </div>
        <h1 className="font-heading text-3xl font-bold text-foreground">Operations Center</h1>
        <p className="text-muted-foreground mt-1">Daily overview for owners & managers</p>
      </div>

      {/* Quick Stats */}
      <QuickStats />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        <ChecklistsPanel />
        <ShiftReportsPanel />
        <ApplicantsPanel />
      </div>
    </div>
  );
}