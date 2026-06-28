import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Plus, Search, FileText, Star, ChevronRight,
  Calendar, Users, DollarSign, AlertTriangle, Clock
} from "lucide-react";
import { Link } from "react-router-dom";
import { format, parseISO } from "date-fns";

const PRIORITY_COLOR = {
  critical: "bg-red-500/20 text-red-400 border-red-500/30",
  high:     "bg-orange-500/20 text-orange-400 border-orange-500/30",
  normal:   "bg-muted text-muted-foreground border-border",
  low:      "bg-muted/50 text-muted-foreground/60 border-border/50",
};

const STATUS_CONFIG = {
  sent:      { color: "text-emerald-400", label: "Sent" },
  submitted: { color: "text-blue-400",    label: "Submitted" },
  draft:     { color: "text-amber-400",   label: "Draft" },
};

function ReportCard({ report }) {
  const cfg = STATUS_CONFIG[report.status] || STATUS_CONFIG.draft;
  const pcc = PRIORITY_COLOR[report.priority_for_next_shift] || PRIORITY_COLOR.normal;

  return (
    <Link to={`/shift-reports/${report.id}`}>
      <div className="bg-card border border-border rounded-xl p-4 hover:border-primary/40 transition-all hover:shadow-md group">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-sm font-bold text-foreground">{report.shift} Shift</span>
              <span className="text-xs text-muted-foreground">
                {report.date && format(parseISO(report.date), "EEE, MMM d")}
              </span>
              {report.priority_for_next_shift && report.priority_for_next_shift !== "normal" && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium capitalize ${pcc}`}>
                  {report.priority_for_next_shift}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {report.manager_name} · {report.location_name || "Main"}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-xs font-medium ${cfg.color}`}>{cfg.label}</span>
            <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          {report.total_sales && (
            <span className="flex items-center gap-1">
              <DollarSign className="w-3 h-3" />
              ${parseFloat(report.total_sales).toLocaleString()}
            </span>
          )}
          {(report.staff_scheduled || report.staff_actual) && (
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              {report.staff_actual || "?"}/{report.staff_scheduled || "?"} staff
            </span>
          )}
          {report.guest_incidents?.length > 0 && (
            <span className="flex items-center gap-1 text-amber-400">
              <AlertTriangle className="w-3 h-3" />
              {report.guest_incidents.length} incident{report.guest_incidents.length > 1 ? "s" : ""}
            </span>
          )}
          {report.tasks_missed?.length > 0 && (
            <span className="flex items-center gap-1 text-red-400">
              {report.tasks_missed.length} missed task{report.tasks_missed.length > 1 ? "s" : ""}
            </span>
          )}
          {report.overall_rating > 0 && (
            <span className="flex items-center gap-1 text-amber-400">
              <Star className="w-3 h-3 fill-amber-400" /> {report.overall_rating}/5
            </span>
          )}
        </div>

        {report.ai_summary && (
          <p className="text-xs text-muted-foreground mt-2 line-clamp-2 italic border-t border-border pt-2">
            "{report.ai_summary.slice(0, 120)}..."
          </p>
        )}

        {report.handoff_notes && !report.ai_summary && (
          <p className="text-xs text-muted-foreground mt-2 line-clamp-2 border-t border-border pt-2">
            {report.handoff_notes.slice(0, 120)}
          </p>
        )}
      </div>
    </Link>
  );
}

export default function ShiftReports() {
  const [search, setSearch] = useState("");
  const [filterShift, setFilterShift] = useState("all");

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ["shift-reports"],
    queryFn: () => base44.entities.ShiftReport.list("-date", 60),
  });

  const filtered = reports.filter(r => {
    if (filterShift !== "all" && r.shift !== filterShift) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        r.manager_name?.toLowerCase().includes(q) ||
        r.location_name?.toLowerCase().includes(q) ||
        r.date?.includes(q) ||
        r.handoff_notes?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openIncidents = reports.filter(r =>
    r.guest_incidents?.some(i => !i.resolved)
  ).length;

  const now = new Date();
  const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7);
  const thisWeek = reports.filter(r => new Date(r.date) >= weekAgo);
  const avgRating = thisWeek.length > 0
    ? (thisWeek.reduce((sum, r) => sum + (r.overall_rating || 0), 0) / thisWeek.length).toFixed(1)
    : "—";

  return (
    <div className="min-h-screen bg-background px-4 md:px-8 py-6 max-w-4xl mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2.5">
            <Clock className="w-7 h-7 text-primary" /> Shift Reports
          </h1>
          <p className="text-muted-foreground text-sm mt-1">End-of-shift summaries and manager handoffs</p>
        </div>
        <Link to="/end-of-shift">
          <Button className="gap-2 shrink-0">
            <Plus className="w-4 h-4" /> New Report
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-foreground">{reports.length}</p>
          <p className="text-xs text-muted-foreground">Total Reports</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-foreground">{thisWeek.length}</p>
          <p className="text-xs text-muted-foreground">This Week</p>
        </div>
        <div className={`bg-card border rounded-xl p-3 text-center ${openIncidents > 0 ? "border-amber-500/30" : "border-border"}`}>
          <p className={`text-2xl font-bold ${openIncidents > 0 ? "text-amber-400" : "text-foreground"}`}>{openIncidents}</p>
          <p className="text-xs text-muted-foreground">Open Incidents</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-amber-400">{avgRating}</p>
          <p className="text-xs text-muted-foreground">Avg Rating (7d)</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search reports..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1.5">
          {["all", "AM", "PM", "overnight"].map(s => (
            <button
              key={s}
              onClick={() => setFilterShift(s)}
              className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                filterShift === s ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {s === "all" ? "All Shifts" : s}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex flex-col gap-3">
          {[1,2,3].map(i => <div key={i} className="h-28 bg-card border border-border rounded-xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <FileText className="w-14 h-14 text-muted-foreground/20 mx-auto mb-4" />
          <p className="font-semibold text-muted-foreground text-lg">No shift reports yet</p>
          <p className="text-sm text-muted-foreground mt-1 mb-5">Complete your first end-of-shift report to get started</p>
          <Link to="/end-of-shift">
            <Button className="gap-2"><Plus className="w-4 h-4" /> Start Report</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(r => <ReportCard key={r.id} report={r} />)}
        </div>
      )}
    </div>
  );
}