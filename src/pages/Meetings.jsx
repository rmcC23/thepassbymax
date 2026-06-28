import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import {
  format, isPast, isFuture, isToday, parseISO,
  startOfWeek, addDays, startOfMonth, endOfMonth,
  eachDayOfInterval, isSameDay, isSameMonth
} from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Plus, Video, Calendar, Clock, Users, ChevronRight,
  Search, Play, Loader2, BookOpen, LayoutGrid, List,
  ChevronLeft, Mic, Circle, BarChart2
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import ScheduleMeetingDialog from "../components/meetings/ScheduleMeetingDialog";

const SCOPE_COLOR = {
  company:    "bg-purple-500/20 text-purple-300",
  region:     "bg-blue-500/20 text-blue-300",
  venue:      "bg-emerald-500/20 text-emerald-300",
  department: "bg-amber-500/20 text-amber-300",
};

// ── Sidebar nav items ──────────────────────────────────────────────
const SIDEBAR_ITEMS = [
  { id: "upcoming", label: "Upcoming", icon: Clock },
  { id: "calendar", label: "Calendar", icon: Calendar },
  { id: "past",     label: "Past",     icon: List },
];

// ── Meeting Card ───────────────────────────────────────────────────
function MeetingCard({ meeting, compact }) {
  const navigate = useNavigate();
  const isLive = meeting.status === "in_progress";
  const start = meeting.scheduled_start ? parseISO(meeting.scheduled_start) : null;

  return (
    <div
      onClick={() => navigate(`/meetings/${meeting.id}`)}
      className={cn(
        "group relative bg-card border rounded-xl cursor-pointer transition-all hover:border-primary/50 hover:shadow-md",
        isLive ? "border-emerald-500/60 bg-emerald-500/5" : "border-border",
        compact ? "p-3" : "p-4"
      )}
    >
      {isLive && (
        <span className="absolute top-3 right-3 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Live</span>
        </span>
      )}

      <div className={cn("flex items-start gap-3", compact ? "" : "mb-2")}>
        {/* Color bar */}
        <div className={cn("shrink-0 rounded-full mt-1",
          isLive ? "w-2 h-2 bg-emerald-400 mt-2" : "w-1 h-full min-h-[36px] bg-primary/40 rounded-full"
        )} />
        <div className="flex-1 min-w-0">
          <p className={cn("font-semibold text-foreground truncate", compact ? "text-sm" : "text-base")}>{meeting.title}</p>
          <p className="text-xs text-muted-foreground">{meeting.organizer_name}</p>
        </div>
      </div>

      {!compact && (
        <div className="flex flex-wrap gap-3 mt-2 text-xs text-muted-foreground pl-5">
          {start && (
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {isToday(start) ? `Today · ${format(start, "h:mm a")}` : format(start, "EEE MMM d · h:mm a")}
            </span>
          )}
          {meeting.duration_minutes && (
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {meeting.duration_minutes}m</span>
          )}
          {meeting.attendee_count > 0 && (
            <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {meeting.attendee_count}</span>
          )}
          {meeting.scope && (
            <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-medium", SCOPE_COLOR[meeting.scope] || "bg-muted text-muted-foreground")}>
              {meeting.scope}
            </span>
          )}
        </div>
      )}

      {compact && start && (
        <p className="text-[11px] text-muted-foreground mt-1 pl-5">
          {isToday(start) ? format(start, "h:mm a") : format(start, "MMM d, h:mm a")}
        </p>
      )}

      {/* Quick Join overlay */}
      {(isLive || (!isPast(start || new Date()) && meeting.daily_room_url)) && (
        <div className="absolute inset-0 rounded-xl bg-background/80 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
          <Button
            size="sm"
            className={cn("gap-2 font-semibold", isLive ? "bg-emerald-600 hover:bg-emerald-700" : "")}
            onClick={e => { e.stopPropagation(); navigate(`/meetings/${meeting.id}`); }}
          >
            <Video className="w-4 h-4" /> {isLive ? "Join Now" : "Open"}
          </Button>
        </div>
      )}
    </div>
  );
}

// ── Calendar Grid ──────────────────────────────────────────────────
function CalendarGrid({ meetings, onDayClick }) {
  const [month, setMonth] = useState(new Date());
  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calEnd = addDays(endOfMonth(monthEnd), 6 - monthEnd.getDay());
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  const meetingsByDay = {};
  meetings.forEach(m => {
    if (!m.scheduled_start) return;
    const key = format(parseISO(m.scheduled_start), "yyyy-MM-dd");
    if (!meetingsByDay[key]) meetingsByDay[key] = [];
    meetingsByDay[key].push(m);
  });

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      {/* Month nav */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <button onClick={() => setMonth(d => addDays(startOfMonth(d), -1))} className="p-1.5 hover:bg-muted rounded-lg">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="font-semibold text-sm">{format(month, "MMMM yyyy")}</span>
        <button onClick={() => setMonth(d => addDays(endOfMonth(d), 1))} className="p-1.5 hover:bg-muted rounded-lg">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      {/* Day headers */}
      <div className="grid grid-cols-7 border-b border-border">
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d => (
          <div key={d} className="text-center text-[10px] font-semibold text-muted-foreground py-2 uppercase">{d}</div>
        ))}
      </div>
      {/* Day cells */}
      <div className="grid grid-cols-7">
        {days.map(day => {
          const key = format(day, "yyyy-MM-dd");
          const dayMeetings = meetingsByDay[key] || [];
          const inMonth = isSameMonth(day, month);
          const today = isToday(day);
          return (
            <div
              key={key}
              onClick={() => dayMeetings.length && onDayClick(day, dayMeetings)}
              className={cn(
                "min-h-[60px] p-1 border-b border-r border-border/50 transition-colors",
                inMonth ? "bg-card" : "bg-muted/20",
                dayMeetings.length && "cursor-pointer hover:bg-muted/40"
              )}
            >
              <div className={cn(
                "w-6 h-6 text-xs flex items-center justify-center rounded-full mx-auto mb-1 font-medium",
                today ? "bg-primary text-primary-foreground" : inMonth ? "text-foreground" : "text-muted-foreground/50"
              )}>
                {format(day, "d")}
              </div>
              <div className="space-y-0.5">
                {dayMeetings.slice(0, 2).map(m => (
                  <div key={m.id} className={cn(
                    "text-[10px] px-1 rounded truncate font-medium leading-tight py-0.5",
                    m.status === "in_progress" ? "bg-emerald-500/20 text-emerald-300" : "bg-primary/15 text-primary"
                  )}>
                    {format(parseISO(m.scheduled_start), "h:mm")} {m.title}
                  </div>
                ))}
                {dayMeetings.length > 2 && (
                  <div className="text-[10px] text-muted-foreground px-1">+{dayMeetings.length - 2}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Day Detail Panel ───────────────────────────────────────────────
function DayPanel({ day, meetings, onClose }) {
  const navigate = useNavigate();
  return (
    <div className="fixed inset-0 z-40 flex items-end md:items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card border border-border rounded-t-2xl md:rounded-2xl w-full md:max-w-sm p-4 space-y-3 max-h-[70vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <p className="font-bold">{format(day, "EEEE, MMMM d")}</p>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm">✕</button>
        </div>
        {meetings.map(m => (
          <MeetingCard key={m.id} meeting={m} compact />
        ))}
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────
export default function Meetings() {
  const [view, setView] = useState("upcoming");
  const [showSchedule, setShowSchedule] = useState(false);
  const [search, setSearch] = useState("");
  const [dayPanel, setDayPanel] = useState(null); // { day, meetings }
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: meetings = [], isLoading } = useQuery({
    queryKey: ["meetings"],
    queryFn: () => base44.entities.Meeting.list("-scheduled_start", 200),
  });

  const { data: user } = useQuery({ queryKey: ["me"], queryFn: () => base44.auth.me() });

  const live = meetings.filter(m => m.status === "in_progress");
  const upcoming = meetings
    .filter(m => m.status !== "cancelled" && m.status !== "completed" && m.status !== "in_progress" && m.scheduled_start && isFuture(parseISO(m.scheduled_start)))
    .sort((a, b) => new Date(a.scheduled_start) - new Date(b.scheduled_start));
  const past = meetings
    .filter(m => m.status === "completed" || (m.scheduled_start && isPast(parseISO(m.scheduled_start)) && m.status !== "in_progress"))
    .sort((a, b) => new Date(b.scheduled_start) - new Date(a.scheduled_start));

  const todayMeetings = [...live, ...meetings.filter(m => m.scheduled_start && isToday(parseISO(m.scheduled_start)) && m.status !== "in_progress")]
    .sort((a, b) => new Date(a.scheduled_start) - new Date(b.scheduled_start));

  const filtered = (list) => {
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(m => m.title?.toLowerCase().includes(q) || m.organizer_name?.toLowerCase().includes(q));
  };

  const startInstant = useMutation({
    mutationFn: async () => {
      const res = await base44.functions.invoke("createMeetingRoom", { name: "Instant Meeting" });
      const { daily_room_name, daily_room_url } = res.data;
      return base44.entities.Meeting.create({
        title: "Instant Meeting",
        scheduled_start: new Date().toISOString(),
        status: "in_progress",
        meeting_type: "video",
        daily_room_name,
        daily_room_url,
        organizer_name: user?.full_name || "Unknown",
        organizer_id: user?.id,
        actual_start: new Date().toISOString(),
      });
    },
    onSuccess: (m) => navigate(`/meetings/${m.id}`),
  });

  const listForView = view === "past" ? filtered(past) : filtered(upcoming);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* ── Desktop Sidebar ── */}
      <aside className="hidden md:flex flex-col w-56 border-r border-border bg-card shrink-0 py-4">
        <div className="px-4 mb-4">
          <p className="font-brand text-xs tracking-widest text-muted-foreground/60 uppercase mb-1">Meetings</p>
          <Button className="w-full gap-2 rounded-xl" onClick={() => setShowSchedule(true)}>
            <Plus className="w-4 h-4" /> New Meeting
          </Button>
          <Button variant="outline" className="w-full gap-2 rounded-xl mt-2 text-sm"
            onClick={() => startInstant.mutate()} disabled={startInstant.isPending}>
            {startInstant.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
            Start Now
          </Button>
        </div>

        <nav className="flex-1 px-2 space-y-0.5">
          {SIDEBAR_ITEMS.map(item => {
            const Icon = item.icon;
            return (
              <button key={item.id} onClick={() => setView(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                  view === item.id ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}>
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
                {item.id === "upcoming" && upcoming.length > 0 && (
                  <span className="ml-auto text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">{upcoming.length}</span>
                )}
              </button>
            );
          })}

          <div className="pt-3 pb-1 px-3">
            <p className="text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-wider">Tools</p>
          </div>
          <Link to="/meeting-templates">
            <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
              <BookOpen className="w-4 h-4 shrink-0" /> Templates
            </button>
          </Link>
          <Link to="/meeting-analytics">
            <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
              <BarChart2 className="w-4 h-4 shrink-0" /> Analytics
            </button>
          </Link>
        </nav>

        {/* Today's meetings */}
        {todayMeetings.length > 0 && (
          <div className="px-3 pt-3 border-t border-border">
            <p className="text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wider mb-2 px-1">Today</p>
            <div className="space-y-1">
              {todayMeetings.slice(0, 3).map(m => (
                <button key={m.id} onClick={() => navigate(`/meetings/${m.id}`)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-muted transition-colors text-left">
                  {m.status === "in_progress"
                    ? <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    : <span className="w-2 h-2 rounded-full bg-primary/40 shrink-0" />
                  }
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{m.title}</p>
                    <p className="text-[10px] text-muted-foreground">{m.scheduled_start ? format(parseISO(m.scheduled_start), "h:mm a") : ""}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* ── Main Content ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <div className="shrink-0 border-b border-border bg-card/80 backdrop-blur px-4 md:px-6 py-3 flex items-center gap-3">
          {/* Mobile title */}
          <div className="flex-1 md:flex-none">
            <h1 className="font-bold text-foreground text-base md:text-lg capitalize">{view}</h1>
          </div>

          {/* Live badge */}
          {live.length > 0 && (
            <button onClick={() => navigate(`/meetings/${live[0].id}`)}
              className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 text-xs px-3 py-1.5 rounded-full font-semibold hover:bg-emerald-500/20 transition-colors">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              {live.length} Live · Join
            </button>
          )}

          {/* Search */}
          <div className="relative flex-1 max-w-xs hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input className="pl-8 h-8 text-sm rounded-xl" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          {/* Mobile actions */}
          <div className="flex items-center gap-2 md:hidden">
            <Button size="sm" variant="outline" className="gap-1.5 rounded-xl" onClick={() => startInstant.mutate()} disabled={startInstant.isPending}>
              {startInstant.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
            </Button>
            <Button size="sm" className="gap-1.5 rounded-xl" onClick={() => setShowSchedule(true)}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-20 bg-card border border-border rounded-xl animate-pulse" />)}
            </div>
          ) : view === "calendar" ? (
            <div className="p-4 md:p-6">
              <CalendarGrid meetings={meetings} onDayClick={(day, dayMs) => setDayPanel({ day, meetings: dayMs })} />
            </div>
          ) : (
            <div className="p-4 md:p-6 space-y-3">
              {/* Live banners */}
              {view === "upcoming" && live.map(m => (
                <div key={m.id} onClick={() => navigate(`/meetings/${m.id}`)}
                  className="bg-emerald-500/10 border border-emerald-500/50 rounded-xl px-4 py-3 flex items-center gap-3 cursor-pointer hover:bg-emerald-500/15 transition-colors">
                  <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-emerald-300 text-sm">{m.title}</p>
                    <p className="text-xs text-muted-foreground">{m.organizer_name} · {m.attendee_count || 0} invited</p>
                  </div>
                  <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 gap-1.5 shrink-0">
                    <Video className="w-3.5 h-3.5" /> Join
                  </Button>
                </div>
              ))}

              {listForView.length === 0 ? (
                <div className="text-center py-20">
                  <Calendar className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
                  <p className="font-semibold text-muted-foreground">{view === "upcoming" ? "No upcoming meetings" : "No past meetings"}</p>
                  {view === "upcoming" && (
                    <Button className="mt-4 gap-2" onClick={() => setShowSchedule(true)}>
                      <Plus className="w-4 h-4" /> Schedule Meeting
                    </Button>
                  )}
                </div>
              ) : (
                listForView.map(m => <MeetingCard key={m.id} meeting={m} />)
              )}
            </div>
          )}
        </div>

        {/* ── Mobile bottom nav ── */}
        <div className="md:hidden shrink-0 border-t border-border bg-card flex items-center justify-around px-2 py-2">
          {SIDEBAR_ITEMS.map(item => {
            const Icon = item.icon;
            return (
              <button key={item.id} onClick={() => setView(item.id)}
                className={cn("flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl transition-colors",
                  view === item.id ? "text-primary" : "text-muted-foreground"
                )}>
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
          <Link to="/meeting-templates">
            <button className="flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-muted-foreground">
              <BookOpen className="w-5 h-5" />
              <span className="text-[10px] font-medium">Templates</span>
            </button>
          </Link>
          <Link to="/meeting-analytics">
            <button className="flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-muted-foreground">
              <BarChart2 className="w-5 h-5" />
              <span className="text-[10px] font-medium">Analytics</span>
            </button>
          </Link>
        </div>
      </div>

      {dayPanel && <DayPanel day={dayPanel.day} meetings={dayPanel.meetings} onClose={() => setDayPanel(null)} />}
      {showSchedule && <ScheduleMeetingDialog open onOpenChange={setShowSchedule} />}
    </div>
  );
}