import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, parseISO, startOfMonth, endOfMonth, subMonths, isWithinInterval } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, BarChart2, Users, Video, CheckCircle2, Clock,
  MapPin, TrendingUp, Building2, Globe, Circle, AlertCircle
} from "lucide-react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { cn } from "@/lib/utils";
import { useRole } from "@/hooks/useRole";

const SCOPE_COLOR = {
  company:    { bg: "bg-purple-500/20", text: "text-purple-300", bar: "#a855f7" },
  region:     { bg: "bg-blue-500/20",   text: "text-blue-300",   bar: "#3b82f6" },
  venue:      { bg: "bg-emerald-500/20",text: "text-emerald-300",bar: "#10b981" },
  department: { bg: "bg-amber-500/20",  text: "text-amber-300",  bar: "#f59e0b" },
};

const PIE_COLORS = ["#e5323b", "#3b82f6", "#10b981", "#f59e0b", "#a855f7", "#ec4899"];

function StatCard({ label, value, sub, icon: Icon, highlight }) {
  return (
    <div className={cn("bg-card border rounded-xl p-4", highlight ? "border-primary/40" : "border-border")}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
          {sub && <p className="text-xs text-primary/70 mt-1">{sub}</p>}
        </div>
        {Icon && <Icon className={cn("w-5 h-5 mt-1", highlight ? "text-primary" : "text-muted-foreground")} />}
      </div>
    </div>
  );
}

export default function MeetingAnalytics() {
  const { isAdmin, isManager } = useRole();
  const [locationFilter, setLocationFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");
  const [dateRange, setDateRange] = useState("3m"); // 1m 3m 6m all

  const { data: meetings = [] } = useQuery({
    queryKey: ["meetings-analytics"],
    queryFn: () => base44.entities.Meeting.list("-scheduled_start", 500),
  });

  const { data: venues = [] } = useQuery({
    queryKey: ["venues"],
    queryFn: () => base44.entities.Venue.filter({ is_active: true }),
  });

  const { data: attendees = [] } = useQuery({
    queryKey: ["meeting-attendees-all"],
    queryFn: () => base44.entities.MeetingAttendee.list(),
  });

  // Date range filter
  const rangeStart = useMemo(() => {
    if (dateRange === "1m") return startOfMonth(subMonths(new Date(), 1));
    if (dateRange === "3m") return startOfMonth(subMonths(new Date(), 3));
    if (dateRange === "6m") return startOfMonth(subMonths(new Date(), 6));
    return new Date(0);
  }, [dateRange]);

  const filteredMeetings = useMemo(() => {
    return meetings.filter(m => {
      const start = m.scheduled_start ? parseISO(m.scheduled_start) : null;
      if (!start) return false;
      if (start < rangeStart) return false;
      if (scopeFilter !== "all" && m.scope !== scopeFilter) return false;
      if (locationFilter !== "all" && !m.location_ids?.includes(locationFilter)) return false;
      return true;
    });
  }, [meetings, rangeStart, scopeFilter, locationFilter]);

  // ── Stats ──
  const completed = filteredMeetings.filter(m => m.status === "completed");
  const totalAttendees = filteredMeetings.reduce((s, m) => s + (m.attendee_count || 0), 0);
  const totalPresent = filteredMeetings.reduce((s, m) => s + (m.present_count || 0), 0);
  const avgAttendRate = totalAttendees > 0 ? Math.round((totalPresent / totalAttendees) * 100) : 0;
  const totalDuration = filteredMeetings.reduce((s, m) => s + (m.duration_minutes || 0), 0);
  const totalActionItems = filteredMeetings.reduce((s, m) => s + (m.action_items_count || 0), 0);

  // ── Meetings by scope ──
  const byScope = useMemo(() => {
    const map = {};
    filteredMeetings.forEach(m => {
      const s = m.scope || "venue";
      map[s] = (map[s] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredMeetings]);

  // ── Meetings by month ──
  const byMonth = useMemo(() => {
    const map = {};
    filteredMeetings.forEach(m => {
      if (!m.scheduled_start) return;
      const key = format(parseISO(m.scheduled_start), "MMM yy");
      map[key] = (map[key] || 0) + 1;
    });
    return Object.entries(map).map(([month, count]) => ({ month, count }));
  }, [filteredMeetings]);

  // ── Attendance by location ──
  const attendanceByLocation = useMemo(() => {
    const venueMap = {};
    venues.forEach(v => { venueMap[v.id] = { name: v.name, meetings: 0, invited: 0, attended: 0 }; });

    filteredMeetings.forEach(m => {
      (m.location_ids || []).forEach(lid => {
        if (!venueMap[lid]) venueMap[lid] = { name: lid, meetings: 0, invited: 0, attended: 0 };
        venueMap[lid].meetings++;
      });
    });

    attendees.forEach(a => {
      const mid = a.meeting_id;
      const meeting = filteredMeetings.find(m => m.id === mid);
      if (!meeting || !a.location_id) return;
      if (!venueMap[a.location_id]) venueMap[a.location_id] = { name: a.location_name || a.location_id, meetings: 0, invited: 0, attended: 0 };
      venueMap[a.location_id].invited++;
      if (a.attended) venueMap[a.location_id].attended++;
    });

    return Object.values(venueMap)
      .filter(v => v.meetings > 0 || v.invited > 0)
      .map(v => ({
        ...v,
        rate: v.invited > 0 ? Math.round((v.attended / v.invited) * 100) : 0,
      }))
      .sort((a, b) => b.meetings - a.meetings);
  }, [filteredMeetings, attendees, venues]);

  // ── Meetings by scope chart data ──
  const byVenueChart = useMemo(() => {
    return attendanceByLocation.slice(0, 8).map(v => ({
      name: v.name.length > 12 ? v.name.slice(0, 12) + "…" : v.name,
      meetings: v.meetings,
      rate: v.rate,
    }));
  }, [attendanceByLocation]);

  // ── Role permissions for this page ──
  if (!isAdmin && !isManager) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="font-semibold text-muted-foreground">Access restricted</p>
          <p className="text-sm text-muted-foreground mt-1">Analytics are available to managers and admins.</p>
          <Link to="/meetings"><Button variant="outline" className="mt-4">Back to Meetings</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-card/95 backdrop-blur border-b border-border px-4 md:px-8 py-3">
        <div className="max-w-6xl mx-auto flex items-center gap-3">
          <Link to="/meetings">
            <Button variant="ghost" size="icon" className="rounded-xl h-8 w-8"><ArrowLeft className="w-4 h-4" /></Button>
          </Link>
          <div className="flex-1">
            <h1 className="font-bold text-base flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-primary" /> Meeting Analytics
            </h1>
            <p className="text-xs text-muted-foreground">Multi-location attendance and engagement</p>
          </div>
          {/* Date range */}
          <div className="flex gap-1">
            {["1m","3m","6m","all"].map(r => (
              <button key={r} onClick={() => setDateRange(r)}
                className={cn("text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors",
                  dateRange === r ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:text-foreground"
                )}>
                {r === "all" ? "All" : r.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 space-y-6">

        {/* Filters */}
        <div className="flex flex-wrap gap-2 items-center">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Globe className="w-3.5 h-3.5" /> Scope:
          </div>
          {["all","company","region","venue","department"].map(s => (
            <button key={s} onClick={() => setScopeFilter(s)}
              className={cn("text-xs px-3 py-1.5 rounded-xl border font-medium capitalize transition-colors",
                scopeFilter === s ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:text-foreground"
              )}>
              {s}
            </button>
          ))}

          {venues.length > 0 && (
            <>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground ml-2">
                <MapPin className="w-3.5 h-3.5" /> Location:
              </div>
              <select
                value={locationFilter}
                onChange={e => setLocationFilter(e.target.value)}
                className="text-xs bg-card border border-border rounded-xl px-3 py-1.5 text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="all">All Locations</option>
                {venues.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </>
          )}
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <StatCard label="Total Meetings" value={filteredMeetings.length} icon={Video} />
          <StatCard label="Completed" value={completed.length} icon={CheckCircle2} />
          <StatCard label="Total Invited" value={totalAttendees} icon={Users} />
          <StatCard label="Attend Rate" value={`${avgAttendRate}%`} icon={TrendingUp} highlight={avgAttendRate >= 70} />
          <StatCard label="Total Hours" value={`${Math.round(totalDuration / 60)}h`} icon={Clock} />
          <StatCard label="Action Items" value={totalActionItems} icon={CheckCircle2} />
        </div>

        {/* Scope breakdown + monthly trend */}
        <div className="grid md:grid-cols-2 gap-4">
          {/* By scope */}
          <div className="bg-card border border-border rounded-xl p-4">
            <p className="text-sm font-semibold mb-3">Meetings by Scope</p>
            {byScope.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">No data</p>
            ) : (
              <div className="space-y-2">
                {byScope.map(({ name, value }) => {
                  const pct = filteredMeetings.length > 0 ? Math.round((value / filteredMeetings.length) * 100) : 0;
                  const cfg = SCOPE_COLOR[name] || { bg: "bg-muted", text: "text-muted-foreground", bar: "#666" };
                  return (
                    <div key={name}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className={cn("text-xs px-2 py-0.5 rounded font-medium capitalize", cfg.bg, cfg.text)}>{name}</span>
                        </div>
                        <span className="text-sm font-bold">{value} <span className="text-xs text-muted-foreground font-normal">({pct}%)</span></span>
                      </div>
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: cfg.bar }} />
                      </div>
                    </div>
                  );
                })}

                {/* Scope legend */}
                <div className="pt-3 border-t border-border mt-3">
                  <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider mb-2">Scope Guide</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { scope: "company",    label: "Company-wide", desc: "All locations" },
                      { scope: "region",     label: "Region",       desc: "Multiple venues" },
                      { scope: "venue",      label: "Store",        desc: "Single location" },
                      { scope: "department", label: "Department",   desc: "FOH, BOH, etc." },
                    ].map(({ scope, label, desc }) => {
                      const cfg = SCOPE_COLOR[scope];
                      return (
                        <div key={scope} className="flex items-center gap-1.5">
                          <span className={cn("w-2 h-2 rounded-full shrink-0", cfg.bg.replace("/20", ""))} style={{ backgroundColor: cfg.bar }} />
                          <div>
                            <p className="text-[10px] font-medium">{label}</p>
                            <p className="text-[9px] text-muted-foreground">{desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Monthly trend */}
          <div className="bg-card border border-border rounded-xl p-4">
            <p className="text-sm font-semibold mb-3">Monthly Meeting Trend</p>
            {byMonth.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={byMonth} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#888" }} />
                  <YAxis tick={{ fontSize: 10, fill: "#888" }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4,4,0,0]} name="Meetings" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Location attendance table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" />
            <p className="text-sm font-semibold">Attendance by Location</p>
            <span className="text-xs text-muted-foreground ml-auto">{attendanceByLocation.length} locations</span>
          </div>

          {attendanceByLocation.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              No location data yet. Add location IDs to your meetings.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Location</th>
                    <th className="text-center px-3 py-2.5 text-xs font-semibold text-muted-foreground">Meetings</th>
                    <th className="text-center px-3 py-2.5 text-xs font-semibold text-muted-foreground">Invited</th>
                    <th className="text-center px-3 py-2.5 text-xs font-semibold text-muted-foreground">Attended</th>
                    <th className="text-center px-3 py-2.5 text-xs font-semibold text-muted-foreground">Rate</th>
                    <th className="px-4 py-2.5 text-xs font-semibold text-muted-foreground">Engagement</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceByLocation.map((loc, i) => (
                    <tr key={loc.name} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span className="font-medium">{loc.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center font-semibold">{loc.meetings}</td>
                      <td className="px-3 py-3 text-center text-muted-foreground">{loc.invited}</td>
                      <td className="px-3 py-3 text-center text-emerald-400 font-semibold">{loc.attended}</td>
                      <td className="px-3 py-3 text-center">
                        <span className={cn("px-2 py-0.5 rounded text-xs font-bold",
                          loc.rate >= 80 ? "bg-emerald-500/20 text-emerald-400" :
                          loc.rate >= 60 ? "bg-amber-500/20 text-amber-400" :
                          loc.invited === 0 ? "bg-muted text-muted-foreground" :
                          "bg-red-500/20 text-red-400"
                        )}>
                          {loc.invited === 0 ? "—" : `${loc.rate}%`}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden max-w-[120px]">
                            <div className="h-full rounded-full transition-all"
                              style={{
                                width: `${loc.rate}%`,
                                backgroundColor: loc.rate >= 80 ? "#10b981" : loc.rate >= 60 ? "#f59e0b" : "#e5323b"
                              }} />
                          </div>
                          <span className="text-[10px] text-muted-foreground">{loc.rate}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Meetings per venue bar chart */}
        {byVenueChart.length > 0 && (
          <div className="bg-card border border-border rounded-xl p-4">
            <p className="text-sm font-semibold mb-3">Meetings per Location</p>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={byVenueChart} margin={{ top: 0, right: 0, left: -20, bottom: 20 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#888" }} angle={-20} textAnchor="end" />
                <YAxis tick={{ fontSize: 10, fill: "#888" }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="meetings" fill="hsl(var(--primary))" radius={[4,4,0,0]} name="Meetings" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Recent meetings table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <p className="text-sm font-semibold">Recent Meetings</p>
          </div>
          <div className="divide-y divide-border/50">
            {filteredMeetings.slice(0, 15).map(m => {
              const scopeCfg = SCOPE_COLOR[m.scope] || { bg: "bg-muted", text: "text-muted-foreground" };
              const rate = m.attendee_count > 0 ? Math.round(((m.present_count || 0) / m.attendee_count) * 100) : null;
              return (
                <div key={m.id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/20 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{m.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.scheduled_start ? format(parseISO(m.scheduled_start), "MMM d, yyyy") : "—"}
                      {m.organizer_name ? ` · ${m.organizer_name}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={cn("text-[10px] px-2 py-0.5 rounded font-medium capitalize hidden sm:inline", scopeCfg.bg, scopeCfg.text)}>
                      {m.scope}
                    </span>
                    {m.location_names?.length > 0 && (
                      <span className="text-[10px] text-muted-foreground hidden md:flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {m.location_names.slice(0, 2).join(", ")}{m.location_names.length > 2 ? ` +${m.location_names.length - 2}` : ""}
                      </span>
                    )}
                    {rate !== null && (
                      <span className={cn("text-xs font-bold px-2 py-0.5 rounded",
                        rate >= 80 ? "text-emerald-400" : rate >= 60 ? "text-amber-400" : "text-red-400"
                      )}>{rate}%</span>
                    )}
                    <span className={cn("text-[10px] px-1.5 py-0.5 rounded",
                      m.status === "completed" ? "bg-muted text-muted-foreground" :
                      m.status === "in_progress" ? "bg-emerald-500/20 text-emerald-400" :
                      "bg-blue-500/20 text-blue-400"
                    )}>{m.status}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}