import { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { format, parseISO, isValid, isSameDay } from "date-fns";
import { CalendarDays, Clock, MapPin, RefreshCw, Link2, ChevronRight, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "banquets_ical_url";

function parseEventDate(str) {
  if (!str) return null;
  try {
    const d = parseISO(str);
    return isValid(d) ? d : null;
  } catch { return null; }
}

export default function TPPTodayWidget() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [icalUrl] = useState(() => localStorage.getItem(STORAGE_KEY) || "");

  const fetchEvents = useCallback(async () => {
    if (!icalUrl) return;
    setLoading(true);
    const res = await base44.functions.invoke("fetchIcalEvents", { ical_url: icalUrl });
    if (res.data?.events) setEvents(res.data.events);
    setLoading(false);
  }, [icalUrl]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const today = new Date();
  const todayEvents = events.filter(ev => {
    const start = parseEventDate(ev.start);
    if (!start) return false;
    if (ev.allDay) {
      const end = parseEventDate(ev.end);
      const endAdj = end ? new Date(end.getTime() - 86400000) : start;
      return today >= new Date(start.toDateString()) && today <= new Date(endAdj.toDateString());
    }
    return isSameDay(start, today);
  }).sort((a, b) => {
    const sa = parseEventDate(a.start);
    const sb = parseEventDate(b.start);
    if (!sa || !sb) return 0;
    return sa - sb;
  });

  return (
    <div className="bg-card border border-border rounded-2xl p-5 space-y-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <CalendarDays className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-sm text-foreground">Today's Events</p>
            <p className="text-xs text-muted-foreground">Total Party Planner</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {icalUrl && (
            <button onClick={fetchEvents} disabled={loading} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
              <RefreshCw className={cn("w-3.5 h-3.5 text-muted-foreground", loading && "animate-spin")} />
            </button>
          )}
          <Link to="/banquets" className="p-1.5 rounded-lg hover:bg-muted transition-colors">
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
          </Link>
        </div>
      </div>

      {/* Date */}
      <p className="text-xs font-medium text-muted-foreground">{format(today, "EEEE, MMMM d, yyyy")}</p>

      {/* Content */}
      {!icalUrl ? (
        <Link to="/banquets" className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 border border-dashed border-border hover:bg-muted transition-colors">
          <Link2 className="w-4 h-4 text-muted-foreground shrink-0" />
          <div>
            <p className="text-sm font-medium text-foreground">Connect Total Party Planner</p>
            <p className="text-xs text-muted-foreground">Add your iCal feed to see today's events</p>
          </div>
        </Link>
      ) : loading ? (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : todayEvents.length === 0 ? (
        <div className="text-center py-6">
          <CalendarDays className="w-8 h-8 mx-auto mb-2 text-muted-foreground/30" />
          <p className="text-sm text-muted-foreground font-medium">No events today</p>
          <p className="text-xs text-muted-foreground mt-0.5">Enjoy a quiet day!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {todayEvents.map((ev, i) => {
            const start = parseEventDate(ev.start);
            return (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-muted/50 border border-border">
                {/* Time badge */}
                <div className="text-center bg-primary/10 rounded-lg px-2 py-1 min-w-[44px] shrink-0">
                  {ev.allDay ? (
                    <p className="text-xs font-semibold text-primary">All Day</p>
                  ) : start ? (
                    <>
                      <p className="text-xs font-bold text-primary leading-none">{format(start, "h:mm")}</p>
                      <p className="text-xs text-muted-foreground leading-none">{format(start, "a")}</p>
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">TBD</p>
                  )}
                </div>
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{ev.title}</p>
                  {ev.location && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3 h-3 shrink-0" /> {ev.location}
                    </p>
                  )}
                  {ev.description && (
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{ev.description}</p>
                  )}
                </div>
              </div>
            );
          })}
          <Link to="/banquets" className="block text-center text-xs text-primary hover:underline pt-1">
            View full calendar →
          </Link>
        </div>
      )}
    </div>
  );
}