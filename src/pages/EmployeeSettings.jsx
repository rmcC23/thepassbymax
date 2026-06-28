import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { User, Bell, CalendarDays, ChevronRight, Check, LogOut, Gamepad2, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { ARCADE_AVATARS } from "@/lib/arcadeData";

function Toggle({ value, onChange }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className="relative w-11 h-6 rounded-full transition-colors shrink-0"
      style={{ background: value ? "#00E5FF" : "rgba(255,255,255,0.08)" }}
    >
      <span
        className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform shadow"
        style={{ transform: value ? "translateX(22px)" : "translateX(2px)" }}
      />
    </button>
  );
}

function Section({ title, children }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest font-semibold mb-2 px-1"
        style={{ color: "rgba(0,229,255,0.5)" }}>{title}</p>
      <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.1)" }}>
        {children}
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, sublabel, right, onClick, danger, noBorder }) {
  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-3.5 ${onClick ? "cursor-pointer hover:bg-white/5 transition-colors" : ""} ${!noBorder ? "border-b" : ""}`}
      style={{ borderColor: "rgba(56,189,248,0.07)" }}
    >
      {Icon && (
        <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: danger ? "rgba(255,77,122,0.12)" : "rgba(0,229,255,0.08)" }}>
          <Icon className="w-4 h-4" style={{ color: danger ? "#FF4D7A" : "#00E5FF" }} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium" style={{ color: danger ? "#FF4D7A" : "#E2F0FF" }}>{label}</p>
        {sublabel && <p className="text-xs mt-0.5" style={{ color: "rgba(148,185,230,0.45)" }}>{sublabel}</p>}
      </div>
      {right}
    </div>
  );
}

export default function EmployeeSettings() {
  const [user, setUser] = useState(null);
  const [notifShift, setNotifShift] = useState(true);
  const [notifAnnounce, setNotifAnnounce] = useState(true);
  const [notifArcade, setNotifArcade] = useState(true);
  const [saved, setSaved] = useState(false);
  const [putUpShift, setPutUpShift] = useState(false);
  const [shiftNote, setShiftNote] = useState("");
  const [postingShift, setPostingShift] = useState(false);
  const [shiftPosted, setShiftPosted] = useState(false);
  const queryClient = useQueryClient();

  const today = format(new Date(), "yyyy-MM-dd");
  const activeAvatarId = localStorage.getItem("maxAvatarId") || "neo";
  const activeAvatar = ARCADE_AVATARS.find(a => a.id === activeAvatarId);

  useEffect(() => {
    base44.auth.me().then(u => {
      setUser(u);
      if (u?.notifShift !== undefined) setNotifShift(u.notifShift !== false);
      if (u?.notifAnnounce !== undefined) setNotifAnnounce(u.notifAnnounce !== false);
      if (u?.notifArcade !== undefined) setNotifArcade(u.notifArcade !== false);
    }).catch(() => {});
  }, []);

  // Today's shift for the user
  const { data: todayShifts = [] } = useQuery({
    queryKey: ["settings-today-shifts", today, user?.id],
    queryFn: () => base44.entities.ScheduleShift.filter({ date: today, employee_id: user.id }),
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000,
  });

  const todayShift = todayShifts[0];

  async function saveNotifications() {
    await base44.auth.updateMe({ notifShift, notifAnnounce, notifArcade }).catch(() => {});
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function handlePostShift() {
    if (!todayShift) return;
    setPostingShift(true);
    await base44.entities.ShiftSwapRequest.create({
      requester_id: user.id,
      requester_name: user.full_name,
      shift_id: todayShift.id,
      shift_date: todayShift.date,
      shift_start: todayShift.start_time,
      shift_end: todayShift.end_time,
      position_name: todayShift.position_name || "",
      location_name: todayShift.location_name || "",
      notes: shiftNote,
      status: "open",
    }).catch(() => {});
    setPostingShift(false);
    setShiftPosted(true);
    setPutUpShift(false);
  }

  const firstName = user?.full_name?.split(" ")[0] || "there";

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-lg mx-auto space-y-5 pb-24">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#E2F0FF" }}>My Profile</h1>
        <p className="text-xs mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>Settings & preferences</p>
      </div>

      {/* Profile Card */}
      <div className="rounded-2xl p-4 flex items-center gap-4"
        style={{ background: "linear-gradient(135deg, rgba(0,229,255,0.08), rgba(56,189,248,0.04))", border: "1px solid rgba(0,229,255,0.15)" }}>
        {/* Avatar visual */}
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 relative"
          style={{
            background: activeAvatar?.gradient || "linear-gradient(135deg, #06182E, #0D2540)",
            boxShadow: `0 0 20px ${activeAvatar?.glow || "rgba(56,189,248,0.3)"}`,
            border: `1.5px solid ${activeAvatar?.color || "#38BDF8"}40`,
          }}>
          <span style={{ fontSize: 28 }}>{activeAvatar?.emoji || "🤖"}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-base font-bold" style={{ color: "#E2F0FF" }}>{user?.full_name || "—"}</p>
          <p className="text-xs truncate" style={{ color: "rgba(148,185,230,0.5)" }}>{user?.email}</p>
          <p className="text-[10px] mt-1 font-medium" style={{ color: activeAvatar?.color || "#38BDF8" }}>
            {activeAvatar?.name || "Neo Max"} skin active
          </p>
        </div>
        <Link to="/max-arcade">
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-semibold"
            style={{ background: "rgba(250,204,21,0.1)", color: "#FACC15", border: "1px solid rgba(250,204,21,0.2)" }}>
            <Gamepad2 className="w-3 h-3" />
            Arcade
          </div>
        </Link>
      </div>

      {/* Today's Shift — Put Up for Grabs */}
      <Section title="My Shift">
        {todayShift ? (
          <>
            <Row
              icon={CalendarDays}
              label={`Today: ${todayShift.start_time} – ${todayShift.end_time}`}
              sublabel={todayShift.position_name || todayShift.location_name || "Shift scheduled"}
              noBorder={!putUpShift && !shiftPosted}
            />
            {!shiftPosted ? (
              <>
                {!putUpShift ? (
                  <div className="px-4 py-3">
                    <button
                      onClick={() => setPutUpShift(true)}
                      className="w-full py-3 rounded-xl font-semibold text-sm transition-all hover:scale-[1.01]"
                      style={{ background: "rgba(255,77,122,0.1)", color: "#FF4D7A", border: "1px solid rgba(255,77,122,0.25)" }}
                    >
                      Put Shift Up for Grabs
                    </button>
                  </div>
                ) : (
                  <div className="px-4 pb-4 space-y-3">
                    <textarea
                      placeholder="Add a note (optional) — e.g. 'Need someone to cover, family emergency'"
                      value={shiftNote}
                      onChange={e => setShiftNote(e.target.value)}
                      rows={2}
                      className="w-full rounded-xl px-3 py-2.5 text-sm resize-none outline-none"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(56,189,248,0.15)", color: "#E2F0FF" }}
                    />
                    <div className="flex gap-2">
                      <button onClick={() => setPutUpShift(false)}
                        className="flex-1 py-2.5 rounded-xl text-sm font-medium"
                        style={{ background: "rgba(255,255,255,0.05)", color: "rgba(148,185,230,0.5)" }}>
                        Cancel
                      </button>
                      <button onClick={handlePostShift} disabled={postingShift}
                        className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all"
                        style={{ background: "linear-gradient(135deg, #FF4D7A, #ef4444)", color: "#fff" }}>
                        {postingShift ? "Posting…" : "Post Shift"}
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="px-4 py-3 flex items-center gap-2">
                <Check className="w-4 h-4" style={{ color: "#4ADE80" }} />
                <p className="text-sm font-medium" style={{ color: "#4ADE80" }}>Shift posted — your team can claim it</p>
              </div>
            )}
          </>
        ) : (
          <Row
            icon={CalendarDays}
            label="No shift today"
            sublabel="You're off the clock ☀️"
            noBorder
          />
        )}
      </Section>

      {/* Notifications */}
      <Section title="Notifications">
        <div className="px-4 py-2 space-y-0">
          {[
            { label: "Shift updates", sublabel: "New shifts, schedule changes, swap requests", value: notifShift, onChange: setNotifShift },
            { label: "Announcements", sublabel: "Team news and manager posts", value: notifAnnounce, onChange: setNotifAnnounce },
            { label: "Arcade & challenges", sublabel: "Daily challenge reminders and XP updates", value: notifArcade, onChange: setNotifArcade },
          ].map(({ label, sublabel, value, onChange }, i, arr) => (
            <div key={label}
              className={`flex items-center justify-between gap-3 py-3.5 ${i < arr.length - 1 ? "border-b" : ""}`}
              style={{ borderColor: "rgba(56,189,248,0.07)" }}>
              <div>
                <p className="text-sm font-medium" style={{ color: "#E2F0FF" }}>{label}</p>
                <p className="text-xs mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>{sublabel}</p>
              </div>
              <Toggle value={value} onChange={onChange} />
            </div>
          ))}
        </div>
        <div className="px-4 pb-3">
          <button
            onClick={saveNotifications}
            className="w-full py-3 rounded-xl text-sm font-bold transition-all hover:scale-[1.01]"
            style={{ background: saved ? "rgba(74,222,128,0.15)" : "rgba(0,229,255,0.1)", color: saved ? "#4ADE80" : "#00E5FF", border: `1px solid ${saved ? "rgba(74,222,128,0.3)" : "rgba(0,229,255,0.2)"}` }}>
            {saved ? "✓ Saved" : "Save Preferences"}
          </button>
        </div>
      </Section>

      {/* Quick Links */}
      <Section title="Quick Links">
        <Link to="/shift-swaps">
          <Row icon={CalendarDays} label="Shift Swap Board" sublabel="See open shifts & pending swaps" right={<ArrowUpRight className="w-4 h-4" style={{ color: "rgba(148,185,230,0.3)" }} />} />
        </Link>
        <Link to="/time-off">
          <Row icon={CalendarDays} label="Request Time Off" sublabel="Submit a time-off request" right={<ArrowUpRight className="w-4 h-4" style={{ color: "rgba(148,185,230,0.3)" }} />} noBorder />
        </Link>
      </Section>

      {/* Sign Out */}
      <Section title="Account">
        <Row
          icon={LogOut}
          label="Sign Out"
          sublabel="You'll need to log back in"
          danger
          noBorder
          onClick={() => base44.auth.logout()}
        />
      </Section>

    </div>
  );
}