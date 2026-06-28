import { useState, useEffect, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, subDays, parseISO, isToday, isYesterday } from "date-fns";
import {
  BookOpen, Plus, Search, X, Filter, Pin,
  AlertCircle, CheckCircle2, BarChart2, TrendingUp, Users, Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import LogEntryCard from "@/components/logbook/LogEntryCard";
import NewLogEntry from "@/components/logbook/NewLogEntry";

const CATEGORY_CONFIG = {
  shift_notes:       { label: "Shift Notes",      emoji: "📋" },
  sales:             { label: "Sales",             emoji: "💰" },
  labor:             { label: "Labor",             emoji: "👥" },
  guest_incident:    { label: "Guest Incident",    emoji: "🚨" },
  equipment:         { label: "Equipment",         emoji: "🔧" },
  staff_performance: { label: "Staff",             emoji: "⭐" },
  maintenance:       { label: "Maintenance",       emoji: "🏗️" },
  follow_up:         { label: "Follow Up",         emoji: "🔔" },
  handoff:           { label: "Handoff",           emoji: "🤝" },
  general:           { label: "General",           emoji: "📌" },
};

const DATE_RANGES = [
  { label: "Today",    value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "7 Days",   value: "7days" },
  { label: "30 Days",  value: "30days" },
  { label: "All",      value: "all" },
];

function groupByDate(logs) {
  const groups = {};
  logs.forEach(log => {
    const d = log.date;
    if (!groups[d]) groups[d] = [];
    groups[d].push(log);
  });
  return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
}

function DateLabel({ dateStr }) {
  const date = parseISO(dateStr);
  if (isToday(date)) return <span>Today · {format(date, "EEEE, MMMM d")}</span>;
  if (isYesterday(date)) return <span>Yesterday · {format(date, "EEEE, MMMM d")}</span>;
  return <span>{format(date, "EEEE, MMMM d, yyyy")}</span>;
}

export default function ManagerLogbook() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("feed");
  const [showNew, setShowNew] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterUrgency, setFilterUrgency] = useState("all");
  const [filterShift, setFilterShift] = useState("all");
  const [filterResolved, setFilterResolved] = useState("open");
  const [dateRange, setDateRange] = useState("7days");
  const [showFilters, setShowFilters] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["manager-logs"],
    queryFn: () => base44.entities.ManagerLog.list("-date", 200),
  });

  const filtered = useMemo(() => {
    const today = new Date();
    return logs.filter(log => {
      // Date range
      if (dateRange !== "all") {
        const d = parseISO(log.date);
        const cutoff = dateRange === "today" ? format(today, "yyyy-MM-dd")
          : dateRange === "yesterday" ? format(subDays(today, 1), "yyyy-MM-dd")
          : dateRange === "7days" ? format(subDays(today, 7), "yyyy-MM-dd")
          : format(subDays(today, 30), "yyyy-MM-dd");
        if (log.date < cutoff) return false;
      }
      // Category
      if (filterCategory !== "all" && log.category !== filterCategory) return false;
      // Urgency
      if (filterUrgency !== "all" && log.urgency !== filterUrgency) return false;
      // Shift
      if (filterShift !== "all" && log.shift !== filterShift) return false;
      // Resolved
      if (filterResolved === "open" && log.is_resolved) return false;
      if (filterResolved === "resolved" && !log.is_resolved) return false;
      // Search
      if (search.trim()) {
        const q = search.toLowerCase();
        return (log.title || "").toLowerCase().includes(q)
          || (log.body || "").toLowerCase().includes(q)
          || (log.author_name || "").toLowerCase().includes(q);
      }
      return true;
    });
  }, [logs, dateRange, filterCategory, filterUrgency, filterShift, filterResolved, search]);

  const pinned = filtered.filter(l => l.is_pinned && !l.is_resolved);
  const unpinned = filtered.filter(l => !l.is_pinned);
  const grouped = groupByDate(unpinned);

  // Analytics
  const todayLogs = logs.filter(l => l.date === format(new Date(), "yyyy-MM-dd"));
  const openFollowUps = logs.filter(l => l.requires_followup && !l.is_resolved);
  const criticalOpen = logs.filter(l => (l.urgency === "critical" || l.urgency === "high") && !l.is_resolved);

  const handleUpdate = (updated) => {
    queryClient.setQueryData(["manager-logs"], (old = []) =>
      old.map(l => l.id === updated.id ? updated : l)
    );
  };

  const handleDelete = async (id) => {
    await base44.entities.ManagerLog.delete(id);
    queryClient.setQueryData(["manager-logs"], (old = []) => old.filter(l => l.id !== id));
  };

  const activeFilters = [filterCategory !== "all", filterUrgency !== "all", filterShift !== "all", filterResolved !== "open"].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border px-4 md:px-8 py-5">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2.5">
                <BookOpen className="w-7 h-7 text-primary" />
                Manager Logbook
              </h1>
              <p className="text-muted-foreground text-sm mt-1">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
            </div>
            <Button className="gap-2 shrink-0" onClick={() => setShowNew(true)}>
              <Plus className="w-4 h-4" /> Log Entry
            </Button>
          </div>

          {/* Stats strip */}
          <div className="flex items-center gap-4 flex-wrap text-sm">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <BookOpen className="w-3.5 h-3.5" />
              <span>{todayLogs.length} entries today</span>
            </div>
            {criticalOpen.length > 0 && (
              <div className="flex items-center gap-1.5 text-destructive">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{criticalOpen.length} urgent open</span>
              </div>
            )}
            {openFollowUps.length > 0 && (
              <div className="flex items-center gap-1.5 text-pink-400">
                <Zap className="w-3.5 h-3.5" />
                <span>{openFollowUps.length} follow ups pending</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-border bg-card sticky top-0 z-10 px-4 md:px-8">
        <div className="max-w-4xl mx-auto flex">
          {[
            { id: "feed",      label: "Log Feed" },
            { id: "followups", label: "Follow Ups", badge: openFollowUps.length },
            { id: "urgent",    label: "Urgent",     badge: criticalOpen.length },
            { id: "analytics", label: "Analytics" },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-3.5 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                tab === t.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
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

      <div className="max-w-4xl mx-auto px-4 md:px-8 py-5">

        {/* ─── FEED ─── */}
        {tab === "feed" && (
          <div className="space-y-5">
            {/* Search + Filters */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search entries…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9 h-10"
                />
                {search && (
                  <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2">
                    <X className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                )}
              </div>
              <button
                onClick={() => setShowFilters(f => !f)}
                className={`flex items-center gap-2 px-3 h-10 border rounded-lg text-sm transition-colors ${
                  showFilters || activeFilters > 0
                    ? "border-primary/50 text-primary bg-primary/5"
                    : "border-border text-muted-foreground hover:text-foreground hover:border-border/80"
                }`}
              >
                <Filter className="w-4 h-4" />
                {activeFilters > 0 && <span className="text-xs font-bold">{activeFilters}</span>}
              </button>
            </div>

            {/* Filter panel */}
            {showFilters && (
              <div className="bg-card border border-border rounded-xl p-4 grid grid-cols-2 md:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium">Date Range</p>
                  <Select value={dateRange} onValueChange={setDateRange}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DATE_RANGES.map(r => <SelectItem key={r.value} value={r.value} className="text-xs">{r.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium">Category</p>
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">All</SelectItem>
                      {Object.entries(CATEGORY_CONFIG).map(([k, v]) => (
                        <SelectItem key={k} value={k} className="text-xs">{v.emoji} {v.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium">Urgency</p>
                  <Select value={filterUrgency} onValueChange={setFilterUrgency}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">All</SelectItem>
                      <SelectItem value="low" className="text-xs">Low</SelectItem>
                      <SelectItem value="normal" className="text-xs">Normal</SelectItem>
                      <SelectItem value="high" className="text-xs">High</SelectItem>
                      <SelectItem value="critical" className="text-xs">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium">Shift</p>
                  <Select value={filterShift} onValueChange={setFilterShift}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">All</SelectItem>
                      <SelectItem value="AM" className="text-xs">AM</SelectItem>
                      <SelectItem value="PM" className="text-xs">PM</SelectItem>
                      <SelectItem value="overnight" className="text-xs">Overnight</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium">Status</p>
                  <Select value={filterResolved} onValueChange={setFilterResolved}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">All</SelectItem>
                      <SelectItem value="open" className="text-xs">Open</SelectItem>
                      <SelectItem value="resolved" className="text-xs">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <button
                    onClick={() => { setFilterCategory("all"); setFilterUrgency("all"); setFilterShift("all"); setFilterResolved("open"); setDateRange("7days"); }}
                    className="text-xs text-muted-foreground hover:text-foreground underline"
                  >
                    Clear filters
                  </button>
                </div>
              </div>
            )}

            {isLoading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => <div key={i} className="bg-card border border-border rounded-xl h-24 animate-pulse" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-20">
                <BookOpen className="w-14 h-14 text-muted-foreground/20 mx-auto mb-4" />
                <p className="font-semibold text-muted-foreground">No entries found</p>
                <p className="text-sm text-muted-foreground mt-1">Try adjusting filters or log a new entry</p>
                <Button className="mt-4 gap-2" onClick={() => setShowNew(true)}>
                  <Plus className="w-4 h-4" /> Log Entry
                </Button>
              </div>
            ) : (
              <>
                {/* Pinned */}
                {pinned.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold tracking-widest uppercase text-primary flex items-center gap-1.5">
                      <Pin className="w-3 h-3" /> Pinned
                    </p>
                    {pinned.map(log => (
                      <LogEntryCard key={log.id} log={log} onUpdate={handleUpdate} onDelete={handleDelete} />
                    ))}
                  </div>
                )}

                {/* Grouped by date */}
                {grouped.map(([dateStr, dateLogs]) => (
                  <div key={dateStr} className="space-y-2">
                    <p className="text-xs font-bold tracking-widest uppercase text-muted-foreground flex items-center gap-2">
                      <DateLabel dateStr={dateStr} />
                      <span className="text-muted-foreground/40 font-normal normal-case tracking-normal">
                        ({dateLogs.length} {dateLogs.length === 1 ? "entry" : "entries"})
                      </span>
                    </p>
                    {dateLogs.map(log => (
                      <LogEntryCard key={log.id} log={log} compact onUpdate={handleUpdate} onDelete={handleDelete} />
                    ))}
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* ─── FOLLOW UPS ─── */}
        {tab === "followups" && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{openFollowUps.length} open follow ups</p>
            {openFollowUps.length === 0 ? (
              <div className="text-center py-20">
                <CheckCircle2 className="w-14 h-14 text-green-500/30 mx-auto mb-4" />
                <p className="font-semibold text-muted-foreground">All caught up!</p>
                <p className="text-sm text-muted-foreground mt-1">No open follow ups</p>
              </div>
            ) : (
              openFollowUps.map(log => (
                <LogEntryCard key={log.id} log={log} onUpdate={handleUpdate} onDelete={handleDelete} />
              ))
            )}
          </div>
        )}

        {/* ─── URGENT ─── */}
        {tab === "urgent" && (
          <div className="space-y-3">
            {criticalOpen.length === 0 ? (
              <div className="text-center py-20">
                <CheckCircle2 className="w-14 h-14 text-green-500/30 mx-auto mb-4" />
                <p className="font-semibold text-muted-foreground">No urgent items</p>
              </div>
            ) : (
              <>
                {criticalOpen.filter(l => l.urgency === "critical").length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold tracking-widest uppercase text-red-400">🚨 Critical</p>
                    {criticalOpen.filter(l => l.urgency === "critical").map(log => (
                      <LogEntryCard key={log.id} log={log} onUpdate={handleUpdate} onDelete={handleDelete} />
                    ))}
                  </div>
                )}
                {criticalOpen.filter(l => l.urgency === "high").length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold tracking-widest uppercase text-amber-400">⚠️ High Priority</p>
                    {criticalOpen.filter(l => l.urgency === "high").map(log => (
                      <LogEntryCard key={log.id} log={log} onUpdate={handleUpdate} onDelete={handleDelete} />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ─── ANALYTICS ─── */}
        {tab === "analytics" && (
          <div className="space-y-5">
            {/* Summary cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Total Entries", value: logs.length, iconEl: <BookOpen className="w-4 h-4 text-blue-400" /> },
                { label: "Open Items",    value: logs.filter(l => !l.is_resolved).length, iconEl: <AlertCircle className="w-4 h-4 text-amber-400" /> },
                { label: "Follow Ups",    value: openFollowUps.length, iconEl: <Zap className="w-4 h-4 text-pink-400" /> },
                { label: "Resolved",      value: logs.filter(l => l.is_resolved).length, iconEl: <CheckCircle2 className="w-4 h-4 text-green-400" /> },
              ].map(({ label, value, iconEl }) => (
                <div key={label} className="bg-card border border-border rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    {iconEl}
                    <span className="text-xs text-muted-foreground">{label}</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground">{value}</p>
                </div>
              ))}
            </div>

            {/* By category breakdown */}
            <div className="bg-card border border-border rounded-xl p-5">
              <p className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-primary" /> Entries by Category
              </p>
              <div className="space-y-2">
                {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => {
                  const count = logs.filter(l => l.category === key).length;
                  const pct = logs.length ? (count / logs.length) * 100 : 0;
                  return (
                    <div key={key} className="flex items-center gap-3">
                      <span className="text-base w-6 shrink-0">{cfg.emoji}</span>
                      <span className="text-xs text-muted-foreground w-28 shrink-0">{cfg.label}</span>
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary/60 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs text-muted-foreground w-6 text-right shrink-0">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Urgency breakdown */}
            <div className="bg-card border border-border rounded-xl p-5">
              <p className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" /> Urgency Breakdown
              </p>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { key: "critical", label: "Critical", color: "text-red-400 bg-red-500/10 border-red-500/20" },
                  { key: "high",     label: "High",     color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
                  { key: "normal",   label: "Normal",   color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
                  { key: "low",      label: "Low",      color: "text-slate-400 bg-slate-500/10 border-slate-500/20" },
                ].map(({ key, label, color }) => (
                  <div key={key} className={`rounded-xl border p-3 text-center ${color}`}>
                    <p className="text-xl font-bold">{logs.filter(l => l.urgency === key).length}</p>
                    <p className="text-xs mt-0.5">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* New entry modal */}
      {showNew && (
        <NewLogEntry
          user={user}
          onClose={() => setShowNew(false)}
          onSaved={() => {
            queryClient.invalidateQueries({ queryKey: ["manager-logs"] });
            setShowNew(false);
          }}
        />
      )}
    </div>
  );
}