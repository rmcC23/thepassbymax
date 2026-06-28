import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval,
  isSameDay, parseISO, isValid, addMonths, subMonths, isToday, startOfWeek, endOfWeek
} from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ChevronLeft, ChevronRight, CalendarDays, RefreshCw,
  Settings, MapPin, FileText, Loader2, Link2, List, Calendar,
  Users, Clock, AlertCircle, Upload, BarChart2, DollarSign
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import TPPImportDialog from "@/components/banquets/TPPImportDialog";
import BanquetReportList from "@/components/banquets/BanquetReportList";
import VenueShowcase from "@/components/banquets/VenueShowcase";
import CollaborativeTools from "@/components/banquets/CollaborativeTools";

const STORAGE_KEY = "banquets_ical_url";

function parseEventDate(str) {
  if (!str) return null;
  try {
    const d = parseISO(str);
    return isValid(d) ? d : null;
  } catch { return null; }
}

// Color-code day by event load
function loadColor(count) {
  if (count === 0) return "";
  if (count === 1) return "bg-blue-500/10 border-blue-500/20";
  if (count === 2) return "bg-amber-500/10 border-amber-500/20";
  return "bg-red-500/10 border-red-500/20";
}

function loadDot(count) {
  if (count === 0) return "";
  if (count === 1) return "bg-blue-400";
  if (count === 2) return "bg-amber-400";
  return "bg-red-400";
}

export default function Banquets() {
  const [icalUrl, setIcalUrl] = useState(() => localStorage.getItem(STORAGE_KEY) || "");
  const [pendingUrl, setPendingUrl] = useState(() => localStorage.getItem(STORAGE_KEY) || "");
  const [showSettings, setShowSettings] = useState(!localStorage.getItem(STORAGE_KEY));
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [view, setView] = useState("calendar"); // "calendar" | "list" | "reports"
  const [showImport, setShowImport] = useState(false);
  const [importedEvents, setImportedEvents] = useState([]);
  const [activeSection, setActiveSection] = useState("bookings"); // "bookings" | "showcase" | "collaborate"

  const { data: banquetReports = [] } = useQuery({
    queryKey: ["banquet-reports"],
    queryFn: () => base44.entities.BanquetReport.list("-event_date"),
  });

  // Find a matching report for a given event title
  const getReportForEvent = (ev) => {
    if (!ev) return null;
    return banquetReports.find(r =>
      r.event_title?.toLowerCase().trim() === ev.title?.toLowerCase().trim()
    ) || null;
  };

  const fetchEvents = useCallback(async (url) => {
    if (!url) return;
    setLoading(true);
    setError("");
    const res = await base44.functions.invoke("fetchIcalEvents", { ical_url: url });
    if (res.data?.events) {
      setEvents(res.data.events);
    } else {
      setError(res.data?.error || "Failed to load calendar events.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (icalUrl) fetchEvents(icalUrl);
  }, [icalUrl]);

  const saveUrl = () => {
    const trimmed = pendingUrl.trim().replace(/^webcal:\/\//, "https://");
    localStorage.setItem(STORAGE_KEY, trimmed);
    setIcalUrl(trimmed);
    setShowSettings(false);
    if (trimmed) fetchEvents(trimmed);
  };

  // Calendar grid — full 6-week grid
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const gridStart = startOfWeek(monthStart);
  const gridEnd = endOfWeek(monthEnd);
  const gridDays = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const today = new Date();

  // Declare allEvents first before any derived values
  const allEvents = [...events, ...importedEvents];

  // Upcoming 60 days sorted
  const upcomingEvents = allEvents
    .filter(ev => {
      const start = parseEventDate(ev.start);
      if (!start) return false;
      const diff = (start - today) / (1000 * 60 * 60 * 24);
      return diff >= -1 && diff <= 60;
    })
    .sort((a, b) => parseEventDate(a.start) - parseEventDate(b.start));

  // This month stats
  const thisMonthEvents = allEvents.filter(ev => {
    const start = parseEventDate(ev.start);
    return start && start.getMonth() === currentMonth.getMonth() && start.getFullYear() === currentMonth.getFullYear();
  });

  const getEventsForDayAll = (day) => {
    return allEvents.filter(ev => {
      const start = parseEventDate(ev.start);
      const end = parseEventDate(ev.end);
      if (!start) return false;
      if (ev.allDay) {
        const endAdj = end ? new Date(end.getTime() - 86400000) : start;
        return day >= new Date(start.toDateString()) && day <= new Date(endAdj.toDateString());
      }
      return isSameDay(start, day);
    });
  };

  const selectedDayEvents = selectedDay ? getEventsForDayAll(selectedDay) : [];

  return (
    <div className="p-6 md:p-10 space-y-6 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Banquets & Events</h1>
          <p className="text-muted-foreground mt-1">Manage bookings, showcase venues, and collaborate on events</p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex rounded-xl border border-border overflow-hidden mb-6 bg-muted/30 p-1">
        <Button
          variant={activeSection === "bookings" ? "default" : "ghost"}
          className="rounded-lg gap-2 flex-1"
          onClick={() => setActiveSection("bookings")}
        >
          <Calendar className="w-4 h-4" /> Bookings
        </Button>
        <Button
          variant={activeSection === "showcase" ? "default" : "ghost"}
          className="rounded-lg gap-2 flex-1"
          onClick={() => setActiveSection("showcase")}
        >
          <Users className="w-4 h-4" /> Venue Showcase
        </Button>
        <Button
          variant={activeSection === "collaborate" ? "default" : "ghost"}
          className="rounded-lg gap-2 flex-1"
          onClick={() => setActiveSection("collaborate")}
        >
          <FileText className="w-4 h-4" /> Collaborative Tools
        </Button>
      </div>

      {/* Bookings Section */}
      {activeSection === "bookings" && (
        <>
          <div className="flex gap-2 flex-wrap mb-6">
            {icalUrl && (
              <>
                <div className="flex rounded-xl border border-border overflow-hidden">
                  <Button
                    variant={view === "calendar" ? "default" : "ghost"}
                    size="sm"
                    className="rounded-none gap-1.5"
                    onClick={() => setView("calendar")}
                  >
                    <Calendar className="w-3.5 h-3.5" /> Calendar
                  </Button>
                  <Button
                     variant={view === "list" ? "default" : "ghost"}
                     size="sm"
                     className="rounded-none gap-1.5"
                     onClick={() => setView("list")}
                   >
                     <List className="w-3.5 h-3.5" /> List
                   </Button>
                   <Button
                     variant={view === "reports" ? "default" : "ghost"}
                     size="sm"
                     className="rounded-none gap-1.5"
                     onClick={() => setView("reports")}
                   >
                     <BarChart2 className="w-3.5 h-3.5" /> Reports
                   </Button>
                  </div>
                <Button variant="outline" size="icon" onClick={() => fetchEvents(icalUrl)} disabled={loading}>
                  <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                </Button>
              </>
            )}
            <Button variant="outline" className="gap-2" onClick={() => setShowImport(true)}>
              <Upload className="w-4 h-4" /> Import CSV
            </Button>
            <Button variant="outline" className="gap-2" onClick={() => setShowSettings(true)}>
              <Settings className="w-4 h-4" /> iCal Feed
            </Button>
          </div>
        </>
      )}

      {/* iCal Settings Dialog */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Link2 className="w-4 h-4" /> Connect Total Party Planner Calendar
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-muted rounded-xl p-4 text-sm text-muted-foreground space-y-2">
              <p className="font-medium text-foreground">How to get your iCal link from TPP:</p>
              <ol className="list-decimal list-inside space-y-1.5">
                <li>Log in to <strong>Total Party Planner</strong></li>
                <li>Go to <strong>Calendar</strong> in the main navigation</li>
                <li>Look for <strong>Export</strong>, <strong>Subscribe</strong>, or the <strong>iCal</strong> option</li>
                <li>Copy the URL — it may start with <code className="bg-background px-1 rounded text-xs">webcal://</code> or <code className="bg-background px-1 rounded text-xs">https://</code></li>
                <li>Paste it below (we'll convert webcal:// automatically)</li>
              </ol>
              <p className="text-xs mt-2 border-t border-border pt-2">
                Can't find it? Contact TPP support at <strong>support@totalpartyplanner.com</strong> and ask for your <em>iCal subscription feed URL</em>.
              </p>
            </div>
            <Input
              placeholder="webcal:// or https://app.totalpartyplanner.com/ical/..."
              value={pendingUrl}
              onChange={e => setPendingUrl(e.target.value)}
              className="font-mono text-xs"
            />
            {error && (
              <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-lg p-3">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}
            <div className="flex gap-2 justify-end">
              {icalUrl && <Button variant="outline" onClick={() => setShowSettings(false)}>Cancel</Button>}
              <Button onClick={saveUrl} disabled={!pendingUrl.trim()}>Save & Sync</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Section Content */}
      {activeSection === "showcase" && <VenueShowcase />}
      {activeSection === "collaborate" && <CollaborativeTools />}

      {/* No URL - Show only for bookings section */}
      {activeSection === "bookings" && !icalUrl && (
        <Card className="border-border">
          <CardContent className="py-20 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
              <CalendarDays className="w-8 h-8 text-primary" />
            </div>
            <div>
              <p className="font-heading text-xl font-semibold text-foreground">No calendar connected</p>
              <p className="text-muted-foreground mt-1 text-sm">Connect your Total Party Planner iCal feed to see all your banquet bookings here.</p>
            </div>
            <Button onClick={() => setShowSettings(true)} className="gap-2">
              <Link2 className="w-4 h-4" /> Connect Total Party Planner
            </Button>
          </CardContent>
        </Card>
      )}

      {activeSection === "bookings" && icalUrl && (
        <>
          {/* Stats bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Total Events", value: allEvents.length, icon: CalendarDays },
                { label: `${format(currentMonth, "MMM")} Events`, value: thisMonthEvents.length, icon: Calendar },
                { label: "Upcoming (60d)", value: upcomingEvents.length, icon: Clock },
                { label: "Today", value: getEventsForDayAll(today).length, icon: Users },
            ].map(({ label, value, icon: Icon }) => (
              <Card key={label} className="border-border">
                <CardContent className="py-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-foreground">{value}</p>
                    <p className="text-xs text-muted-foreground">{label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-32">
              <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
          ) : view === "calendar" ? (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              {/* Full Calendar */}
              <div className="xl:col-span-2">
                <Card className="border-border">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CardTitle className="font-heading text-xl">{format(currentMonth, "MMMM yyyy")}</CardTitle>
                        <Button variant="outline" size="sm" className="text-xs h-7 px-2" onClick={() => setCurrentMonth(new Date())}>Today</Button>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(m => subMonths(m, 1))}>
                          <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(m => addMonths(m, 1))}>
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    {/* Legend */}
                    <div className="flex items-center gap-4 pt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-400 inline-block" /> 1 event</span>
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> 2 events</span>
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-400 inline-block" /> 3+ events</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {/* Day headers */}
                    <div className="grid grid-cols-7 mb-1">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
                        <div key={d} className="text-center text-xs font-semibold text-muted-foreground py-2">{d}</div>
                      ))}
                    </div>
                    {/* Grid — 6 weeks */}
                    <div className="grid grid-cols-7 gap-px bg-border rounded-xl overflow-hidden border border-border">
                      {gridDays.map(day => {
                        const dayEvents = getEventsForDayAll(day);
                        const count = dayEvents.length;
                        const inMonth = day.getMonth() === currentMonth.getMonth();
                        const todayDay = isToday(day);
                        const isSelected = selectedDay && isSameDay(day, selectedDay);

                        return (
                          <div
                            key={day.toISOString()}
                            onClick={() => setSelectedDay(isSameDay(day, selectedDay) ? null : day)}
                            className={cn(
                              "bg-card min-h-[90px] p-1.5 cursor-pointer transition-all border",
                              inMonth ? "border-transparent" : "border-transparent opacity-40",
                              count > 0 && inMonth ? loadColor(count) : "",
                              isSelected ? "ring-2 ring-primary ring-inset" : "",
                              "hover:bg-muted/50"
                            )}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className={cn(
                                "text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full",
                                todayDay ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                              )}>
                                {format(day, "d")}
                              </span>
                              {count > 0 && (
                                <span className={cn("w-2 h-2 rounded-full shrink-0", loadDot(count))} />
                              )}
                            </div>
                            <div className="space-y-0.5">
                              {dayEvents.slice(0, 2).map((ev, i) => (
                                <div
                                  key={i}
                                  onClick={e => { e.stopPropagation(); setSelectedEvent(ev); }}
                                  className="text-xs bg-primary/20 text-primary px-1 py-0.5 rounded truncate hover:bg-primary/40 transition-colors"
                                  title={ev.title}
                                >
                                  {ev.allDay ? "" : (parseEventDate(ev.start) ? format(parseEventDate(ev.start), "h:mma ") : "")}
                                  {ev.title}
                                </div>
                              ))}
                              {count > 2 && (
                                <div className="text-xs text-muted-foreground px-1 font-medium">+{count - 2} more</div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right sidebar */}
              <div className="space-y-4">
                {/* Selected day panel */}
                {selectedDay && (
                  <Card className="border-primary/30 bg-primary/5">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base font-heading">
                        {format(selectedDay, "EEEE, MMM d")}
                        <Badge className="ml-2 text-xs" variant="secondary">{selectedDayEvents.length} event{selectedDayEvents.length !== 1 ? "s" : ""}</Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {selectedDayEvents.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No events this day.</p>
                      ) : (
                        selectedDayEvents.map((ev, i) => (
                          <button
                            key={i}
                            onClick={() => setSelectedEvent(ev)}
                            className="w-full text-left p-3 rounded-xl bg-card border border-border hover:bg-muted transition-colors"
                          >
                            <p className="text-sm font-medium text-foreground truncate">{ev.title}</p>
                            {!ev.allDay && parseEventDate(ev.start) && (
                              <p className="text-xs text-muted-foreground">{format(parseEventDate(ev.start), "h:mm a")}</p>
                            )}
                            {ev.location && <p className="text-xs text-muted-foreground truncate">{ev.location}</p>}
                          </button>
                        ))
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Upcoming */}
                <Card className="border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base font-heading flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary" /> Upcoming Events
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 max-h-[420px] overflow-y-auto">
                    {upcomingEvents.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No upcoming events in the next 60 days.</p>
                    ) : (
                      upcomingEvents.map((ev, i) => {
                        const start = parseEventDate(ev.start);
                        return (
                          <button
                            key={i}
                            onClick={() => setSelectedEvent(ev)}
                            className="w-full text-left p-3 rounded-xl border border-border hover:bg-muted transition-colors"
                          >
                            <div className="flex items-start gap-3">
                              <div className="text-center bg-primary/10 rounded-lg px-2 py-1 min-w-[44px] shrink-0">
                                <p className="text-xs text-muted-foreground font-medium leading-tight">{start ? format(start, "MMM") : ""}</p>
                                <p className="text-lg font-bold text-primary leading-none">{start ? format(start, "d") : "?"}</p>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">{ev.title}</p>
                                {ev.location && <p className="text-xs text-muted-foreground truncate">{ev.location}</p>}
                                {!ev.allDay && start && <p className="text-xs text-muted-foreground">{format(start, "h:mm a")}</p>}
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : view === "reports" ? (
            <BanquetReportList events={upcomingEvents} />
          ) : (
            /* List View */
            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="font-heading">All Events — Sorted by Date</CardTitle>
              </CardHeader>
              <CardContent>
                {upcomingEvents.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No upcoming events found.</p>
                ) : (
                  <div className="space-y-2">
                    {upcomingEvents.map((ev, i) => {
                      const start = parseEventDate(ev.start);
                      return (
                        <button
                          key={i}
                          onClick={() => setSelectedEvent(ev)}
                          className="w-full text-left p-4 rounded-xl border border-border hover:bg-muted transition-colors grid grid-cols-[80px_1fr] gap-4 items-start"
                        >
                          <div className="text-center bg-primary/10 rounded-xl p-2">
                            <p className="text-xs font-semibold text-muted-foreground uppercase">{start ? format(start, "EEE") : ""}</p>
                            <p className="text-2xl font-bold text-primary leading-none">{start ? format(start, "d") : "?"}</p>
                            <p className="text-xs text-muted-foreground">{start ? format(start, "MMM yyyy") : ""}</p>
                          </div>
                          <div className="flex-1 min-w-0 pt-1">
                            <p className="font-semibold text-foreground truncate">{ev.title}</p>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {!ev.allDay && start && (
                                <Badge variant="outline" className="text-xs gap-1">
                                  <Clock className="w-3 h-3" /> {format(start, "h:mm a")}
                                </Badge>
                              )}
                              {ev.allDay && <Badge variant="secondary" className="text-xs">All Day</Badge>}
                              {ev.location && (
                                <Badge variant="outline" className="text-xs gap-1">
                                  <MapPin className="w-3 h-3" /> {ev.location}
                                </Badge>
                              )}
                            </div>
                            {ev.description && (
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{ev.description}</p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* TPP Import Dialog */}
      <TPPImportDialog
        open={showImport}
        onClose={() => setShowImport(false)}
        onImport={(newEvents) => setImportedEvents(prev => [...prev, ...newEvents])}
      />

      {/* Event Detail Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl leading-tight">{selectedEvent?.title}</DialogTitle>
          </DialogHeader>
          {selectedEvent && (() => {
            const start = parseEventDate(selectedEvent.start);
            const end = parseEventDate(selectedEvent.end);
            const report = getReportForEvent(selectedEvent);
            return (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="gap-1">
                    <CalendarDays className="w-3 h-3" />
                    {start ? format(start, "EEEE, MMMM d, yyyy") : ""}
                  </Badge>
                  {selectedEvent.allDay
                    ? <Badge variant="secondary">All Day</Badge>
                    : start && <Badge variant="secondary" className="gap-1"><Clock className="w-3 h-3" />{format(start, "h:mm a")}{end ? ` – ${format(end, "h:mm a")}` : ""}</Badge>
                  }
                </div>

                {/* Report data: guest count + total sales */}
                {report ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-muted rounded-xl p-3 text-center">
                      <Users className="w-4 h-4 text-primary mx-auto mb-1" />
                      <p className="text-xl font-bold text-foreground">{report.guest_count || "—"}</p>
                      <p className="text-xs text-muted-foreground">Guest Count</p>
                    </div>
                    <div className="bg-muted rounded-xl p-3 text-center">
                      <DollarSign className="w-4 h-4 text-green-400 mx-auto mb-1" />
                      <p className="text-xl font-bold text-green-400">
                        ${Number(report.total_sales || 0).toLocaleString("en-US", { minimumFractionDigits: 0 })}
                      </p>
                      <p className="text-xs text-muted-foreground">Total Sales</p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-muted/50 rounded-xl p-3 text-center text-xs text-muted-foreground">
                    No report linked yet. Add one in the <strong>Reports</strong> tab.
                  </div>
                )}

                {selectedEvent.location && (
                  <div className="flex items-start gap-2 text-sm text-foreground bg-muted rounded-lg p-3">
                    <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                    <span>{selectedEvent.location}</span>
                  </div>
                )}
                {selectedEvent.description && (
                  <div className="flex items-start gap-2 text-sm text-muted-foreground">
                    <FileText className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                    <p className="whitespace-pre-line leading-relaxed">{selectedEvent.description}</p>
                  </div>
                )}
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}