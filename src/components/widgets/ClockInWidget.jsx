import { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Clock, LogIn, LogOut, Loader2, CheckCircle, XCircle, Wifi, WifiOff
} from "lucide-react";
import { Link } from "react-router-dom";

export default function ClockInWidget() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [clientIp, setClientIp] = useState(null);
  const [venue, setVenue] = useState(null);
  const [todaySchedule, setTodaySchedule] = useState(null);
  const [activeEntry, setActiveEntry] = useState(null);
  const [status, setStatus] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [now, setNow] = useState(new Date());
  const todayStr = format(new Date(), "yyyy-MM-dd");

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => { init(); }, []);

  async function init() {
    setLoading(true);
    const me = await base44.auth.me().catch(() => null);
    setUser(me);
    if (!me) { setLoading(false); return; }

    const [ipRes, venues, schedules, entries] = await Promise.all([
      base44.functions.invoke("getClientIp", {}).catch(() => ({ data: { ip: "unknown" } })),
      base44.entities.Venue.filter({ is_active: true }),
      base44.entities.Schedule.filter({ date: todayStr, employee_name: me.full_name }),
      base44.entities.TimeEntry.filter({ date: todayStr, employee_id: me.id }),
    ]);

    setClientIp(ipRes.data?.ip || "unknown");
    const v = venues.find(v => v.allowed_wifi_ip) || venues[0] || null;
    setVenue(v);
    setTodaySchedule(schedules.filter(s => !s.is_archived)[0] || null);
    setActiveEntry(entries.find(e => e.clock_in && !e.clock_out) || null);
    setLoading(false);
  }

  const isOnWifi = venue?.allowed_wifi_ip ? clientIp === venue.allowed_wifi_ip : true;
  const isScheduled = !!todaySchedule;

  async function handleClockIn() {
    if (!isOnWifi) { setStatus("error"); setStatusMsg("Must be on business WiFi."); return; }
    if (!isScheduled) { setStatus("error"); setStatusMsg("Not scheduled today."); return; }
    setChecking(true);
    const timeStr = format(now, "HH:mm");
    const entry = await base44.entities.TimeEntry.create({
      employee_name: user.full_name,
      employee_id: user.id,
      role: todaySchedule.role || "",
      date: todayStr,
      clock_in: timeStr,
      schedule_id: todaySchedule.id,
      clock_in_ip: clientIp,
      hourly_rate: todaySchedule.hourly_rate || 0,
    });
    setActiveEntry(entry);
    setStatus("success");
    setStatusMsg(`Clocked in at ${timeStr}`);
    setChecking(false);
  }

  async function handleClockOut() {
    setChecking(true);
    const timeStr = format(now, "HH:mm");
    const [inH, inM] = activeEntry.clock_in.split(":").map(Number);
    const [outH, outM] = timeStr.split(":").map(Number);
    const hoursWorked = Math.round(((outH * 60 + outM) - (inH * 60 + inM)) / 60 * 100) / 100;
    await base44.entities.TimeEntry.update(activeEntry.id, {
      clock_out: timeStr,
      clock_out_ip: clientIp,
      hours_worked: hoursWorked,
    });
    setActiveEntry(null);
    setStatus("success");
    setStatusMsg(`Clocked out — ${hoursWorked}h worked`);
    setChecking(false);
  }

  return (
    <Card className="border-border h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-heading flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" /> Clock In / Out
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : !user ? (
          <p className="text-sm text-muted-foreground text-center py-4">Please log in to clock in.</p>
        ) : (
          <>
            {/* Live Clock */}
            <div className="text-center py-2">
              <p className="font-mono text-4xl font-bold text-foreground tabular-nums">
                {format(now, "hh:mm")}
                <span className="text-primary text-2xl">{format(now, ":ss")}</span>
                <span className="text-muted-foreground text-sm ml-1">{format(now, "a")}</span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">{format(now, "EEEE, MMMM d")}</p>
            </div>

            {/* Status badges row */}
            <div className="flex gap-2 flex-wrap">
              <Badge variant="outline" className={`gap-1 text-xs ${isOnWifi ? "border-green-500/40 text-green-400" : "border-destructive/40 text-destructive"}`}>
                {isOnWifi ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                {isOnWifi ? "WiFi OK" : "No WiFi"}
              </Badge>
              <Badge variant="outline" className={`text-xs ${isScheduled ? "border-primary/40 text-primary" : "border-border text-muted-foreground"}`}>
                {isScheduled ? `Shift: ${todaySchedule.start_time}–${todaySchedule.end_time}` : "Not Scheduled"}
              </Badge>
              {activeEntry && (
                <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-xs gap-1">
                  <CheckCircle className="w-3 h-3" /> In since {activeEntry.clock_in}
                </Badge>
              )}
            </div>

            {/* Status message */}
            {status && (
              <div className={`flex items-center gap-2 text-sm rounded-lg p-2.5 ${status === "success" ? "bg-green-500/10 text-green-400" : "bg-destructive/10 text-destructive"}`}>
                {status === "success"
                  ? <CheckCircle className="w-4 h-4 shrink-0" />
                  : <XCircle className="w-4 h-4 shrink-0" />}
                {statusMsg}
              </div>
            )}

            {/* Action Button - Mobile Only */}
            <div className="md:hidden">
              {!activeEntry ? (
                <Button
                  className="w-full gap-2"
                  onClick={handleClockIn}
                  disabled={checking || !isScheduled || !isOnWifi}
                >
                  {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                  Clock In
                </Button>
              ) : (
                <Button
                  variant="outline"
                  className="w-full gap-2 border-destructive text-destructive hover:bg-destructive/10"
                  onClick={handleClockOut}
                  disabled={checking}
                >
                  {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                  Clock Out
                </Button>
              )}
            </div>

            {/* Desktop message */}
            <div className="hidden md:block text-center text-sm text-muted-foreground py-4">
              Clock in/out is only available on mobile devices
            </div>

            <Link to="/clock-in" className="block text-center text-xs text-primary hover:underline">
              Open full clock-in page →
            </Link>
          </>
        )}
      </CardContent>
    </Card>
  );
}