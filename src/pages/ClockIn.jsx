import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Wifi, WifiOff, CheckCircle, XCircle, Loader2, LogIn, LogOut } from "lucide-react";
import ShiftReportDialog from "@/components/ShiftReportDialog";

export default function ClockIn() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [clientIp, setClientIp] = useState(null);
  const [venue, setVenue] = useState(null);
  const [todaySchedule, setTodaySchedule] = useState(null);
  const [activeEntry, setActiveEntry] = useState(null);
  const [status, setStatus] = useState(null); // 'success' | 'error'
  const [statusMsg, setStatusMsg] = useState("");
  const [showShiftReport, setShowShiftReport] = useState(false);
  const [clockedOutEntry, setClockedOutEntry] = useState(null);
  const [now, setNow] = useState(new Date());
  const todayStr = format(new Date(), "yyyy-MM-dd");

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    init();
  }, []);

  async function init() {
    setLoading(true);
    const me = await base44.auth.me().catch(() => null);
    setUser(me);
    if (!me) { setLoading(false); return; }

    const [ipRes, venues, schedules, entries] = await Promise.all([
      base44.functions.invoke("getClientIp", {}).catch(() => ({ data: { ip: "unknown" } })),
      base44.entities.Venue.filter({ is_active: true }),
      base44.entities.ScheduleShift.filter({ date: todayStr, employee_id: me.id }),
      base44.entities.TimeEntry.filter({ date: todayStr, employee_id: me.id }),
    ]);

    setClientIp(ipRes.data?.ip || "unknown");

    // Use first active venue with an allowed_wifi_ip set
    const v = venues.find(v => v.allowed_wifi_ip) || venues[0] || null;
    setVenue(v);

    const sched = schedules.filter(s => s.status !== "cancelled")[0] || null;
    setTodaySchedule(sched);

    const open = entries.find(e => e.clock_in && !e.clock_out) || null;
    setActiveEntry(open);

    setLoading(false);
  }

  const isOnWifi = venue?.allowed_wifi_ip
    ? clientIp === venue.allowed_wifi_ip
    : true; // If no IP is configured, don't block

  const isScheduled = !!todaySchedule;

  async function handleClockIn() {
    if (!isOnWifi) {
      setStatus("error");
      setStatusMsg("You must be connected to the business WiFi to clock in.");
      return;
    }
    if (!isScheduled) {
      setStatus("error");
      setStatusMsg("You are not scheduled to work today.");
      return;
    }
    setChecking(true);
    const timeStr = format(now, "HH:mm");
    const entry = await base44.entities.TimeEntry.create({
      employee_name: user.full_name,
      employee_id: user.id,
      role: todaySchedule.position_name || todaySchedule.role || "",
      date: todayStr,
      clock_in: timeStr,
      schedule_id: todaySchedule.id,
      clock_in_ip: clientIp,
      hourly_rate: todaySchedule.hourly_rate || 0,
    });
    setActiveEntry(entry);
    setStatus("success");
    setStatusMsg(`Clocked in at ${timeStr}. Have a great shift!`);
    setChecking(false);
  }

  async function handleClockOut() {
    setChecking(true);
    const timeStr = format(now, "HH:mm");

    // Calculate hours worked
    const [inH, inM] = activeEntry.clock_in.split(":").map(Number);
    const [outH, outM] = timeStr.split(":").map(Number);
    const hoursWorked = Math.round(((outH * 60 + outM) - (inH * 60 + inM)) / 60 * 100) / 100;

    const updated = await base44.entities.TimeEntry.update(activeEntry.id, {
      clock_out: timeStr,
      clock_out_ip: clientIp,
      hours_worked: hoursWorked,
    });
    setClockedOutEntry({ ...activeEntry, clock_out: timeStr, hours_worked: hoursWorked });
    setActiveEntry(null);
    setStatus("success");
    setStatusMsg(`Clocked out at ${timeStr}. You worked ${hoursWorked} hours.`);
    setChecking(false);
    setShowShiftReport(true);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
      {/* Live Clock */}
      <div className="text-center mb-8">
        <p className="text-muted-foreground text-sm uppercase tracking-widest mb-1">{format(now, "EEEE, MMMM d, yyyy")}</p>
        <p className="font-display text-6xl md:text-7xl font-bold text-foreground tabular-nums">
          {format(now, "hh:mm")}
          <span className="text-primary">{format(now, ":ss")}</span>
        </p>
        <p className="text-muted-foreground text-lg mt-1">{format(now, "a")}</p>
      </div>

      <div className="w-full max-w-md space-y-4">
        {/* WiFi Status */}
        <Card className={`border ${isOnWifi ? "border-green-500/40 bg-green-500/5" : "border-destructive/40 bg-destructive/5"}`}>
          <CardContent className="flex items-center gap-3 py-4">
            {isOnWifi ? <Wifi className="w-5 h-5 text-green-400" /> : <WifiOff className="w-5 h-5 text-destructive" />}
            <div>
              <p className="text-sm font-medium text-foreground">
                {venue?.allowed_wifi_ip
                  ? isOnWifi ? "Connected to business WiFi" : "Not on business WiFi"
                  : "Clock in from anywhere — no WiFi restriction set"}
              </p>
              {clientIp && venue?.allowed_wifi_ip && <p className="text-xs text-muted-foreground">Your IP: {clientIp}</p>}
            </div>
            <Badge className={`ml-auto ${isOnWifi ? "bg-green-500/20 text-green-400" : "bg-destructive/20 text-destructive"}`}>
              {isOnWifi ? "OK" : "Blocked"}
            </Badge>
          </CardContent>
        </Card>

        {/* Schedule Status */}
        <Card className={`border ${isScheduled ? "border-primary/40 bg-primary/5" : "border-border"}`}>
          <CardContent className="flex items-center gap-3 py-4">
            <Clock className="w-5 h-5 text-primary" />
            <div>
              {isScheduled ? (
                <>
                  <p className="text-sm font-medium text-foreground">Scheduled today</p>
                  <p className="text-xs text-muted-foreground">
                    {todaySchedule.start_time} – {todaySchedule.end_time}
                    {todaySchedule.role ? ` · ${todaySchedule.role}` : ""}
                  </p>
                </>
              ) : (
                <p className="text-sm font-medium text-muted-foreground">No shift scheduled for today</p>
              )}
            </div>
            <Badge className={`ml-auto ${isScheduled ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
              {isScheduled ? "Scheduled" : "Off"}
            </Badge>
          </CardContent>
        </Card>

        {/* Active Entry */}
        {activeEntry && (
          <Card className="border border-amber-500/40 bg-amber-500/5">
            <CardContent className="flex items-center gap-3 py-4">
              <CheckCircle className="w-5 h-5 text-amber-400" />
              <div>
                <p className="text-sm font-medium text-foreground">Currently clocked in</p>
                <p className="text-xs text-muted-foreground">Since {activeEntry.clock_in}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Status Message */}
        {status && (
          <Card className={`border ${status === "success" ? "border-green-500/40 bg-green-500/5" : "border-destructive/40 bg-destructive/5"}`}>
            <CardContent className="flex items-center gap-3 py-4">
              {status === "success"
                ? <CheckCircle className="w-5 h-5 text-green-400 shrink-0" />
                : <XCircle className="w-5 h-5 text-destructive shrink-0" />}
              <p className="text-sm text-foreground">{statusMsg}</p>
            </CardContent>
          </Card>
        )}

        {/* Action Button */}
        <div>
          {!activeEntry ? (
            <Button
              className="w-full h-16 text-lg gap-3 rounded-xl"
              onClick={handleClockIn}
              disabled={checking || !isScheduled || !isOnWifi}
            >
              {checking ? <Loader2 className="w-5 h-5 animate-spin" /> : <LogIn className="w-5 h-5" />}
              Clock In
            </Button>
          ) : (
            <Button
              variant="outline"
              className="w-full h-16 text-lg gap-3 rounded-xl border-destructive text-destructive hover:bg-destructive/10"
              onClick={handleClockOut}
              disabled={checking}
            >
              {checking ? <Loader2 className="w-5 h-5 animate-spin" /> : <LogOut className="w-5 h-5" />}
              Clock Out
            </Button>
          )}
        </div>

        {/* Greyed out hint if blocked */}
        {(!isOnWifi || !isScheduled) && !activeEntry && (
          <p className="text-center text-xs text-muted-foreground">
            {!isOnWifi && !isScheduled
              ? "You must be on business WiFi and scheduled today to clock in."
              : !isOnWifi
              ? "Connect to the business WiFi to enable clock-in."
              : "You have no scheduled shift today."}
          </p>
        )}
      </div>
    </div>

    <ShiftReportDialog
      open={showShiftReport}
      onClose={() => setShowShiftReport(false)}
      entry={clockedOutEntry}
      user={user}
    />
    </>
  );
}