import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft, Bell, BellOff, Calendar, ClipboardList, AlertTriangle,
  GraduationCap, ThumbsUp, Megaphone, MessageSquare, Sparkles,
  Mail, Smartphone, Monitor, Moon, Loader2, Check
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

const NOTIF_TYPES = [
  { key: "schedule_change", icon: Calendar, label: "Schedule Changes", desc: "Shift assignments, swaps, cancellations" },
  { key: "task_reminder", icon: ClipboardList, label: "Task Reminders", desc: "Tasks assigned to you" },
  { key: "checklist_overdue", icon: AlertTriangle, label: "Checklist Overdue", desc: "When checklists miss their deadline" },
  { key: "training_due", icon: GraduationCap, label: "Training Due", desc: "Training modules and quizzes due soon" },
  { key: "approval_needed", icon: ThumbsUp, label: "Approvals Needed", desc: "Shift swaps, time-off requests awaiting you" },
  { key: "announcement", icon: Megaphone, label: "Announcements", desc: "Company-wide news and updates" },
  { key: "manager_message", icon: MessageSquare, label: "Manager Messages", desc: "Direct messages from leadership" },
  { key: "ai_recommendation", icon: Sparkles, label: "AI Recommendations", desc: "Max insights and cost-saving tips" },
];

const DEFAULT_PREFS = {
  schedule_change:   { in_app: true,  email: true,  push: true,  muted: false },
  task_reminder:     { in_app: true,  email: false, push: true,  muted: false },
  checklist_overdue: { in_app: true,  email: true,  push: true,  muted: false },
  training_due:      { in_app: true,  email: true,  push: false, muted: false },
  approval_needed:   { in_app: true,  email: true,  push: true,  muted: false },
  announcement:      { in_app: true,  email: false, push: false, muted: false },
  manager_message:   { in_app: true,  email: true,  push: true,  muted: false },
  ai_recommendation: { in_app: true,  email: false, push: false, muted: false },
};

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-5.5 rounded-full transition-colors shrink-0 ${checked ? "bg-primary" : "bg-muted border border-border"}`}
      style={{ height: "22px" }}
    >
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
  );
}

function ChannelToggle({ icon: Icon, label, checked, onChange, disabled }) {
  return (
    <button
      onClick={() => !disabled && onChange(!checked)}
      className={`flex flex-col items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-medium transition-all ${
        disabled ? "opacity-30 cursor-not-allowed" :
        checked
          ? "bg-primary/10 border-primary/30 text-primary"
          : "border-border text-muted-foreground hover:border-primary/20"
      }`}
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  );
}

export default function NotificationPreferences() {
  const qc = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ["me"],
    queryFn: () => base44.auth.me(),
  });

  const { data: existingPrefs = [] } = useQuery({
    queryKey: ["notif-prefs", user?.id],
    queryFn: () => base44.entities.NotificationPreference.filter({ user_id: user.id }),
    enabled: !!user?.id,
  });

  const existing = existingPrefs[0];

  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [globalMute, setGlobalMute] = useState(false);
  const [quietHours, setQuietHours] = useState(false);
  const [quietStart, setQuietStart] = useState("22:00");
  const [quietEnd, setQuietEnd] = useState("07:00");
  const [saved, setSaved] = useState(false);

  // Load existing prefs
  useEffect(() => {
    if (!existing) return;
    const loaded = { ...DEFAULT_PREFS };
    NOTIF_TYPES.forEach(t => {
      if (existing[t.key]) loaded[t.key] = { ...DEFAULT_PREFS[t.key], ...existing[t.key] };
    });
    setPrefs(loaded);
    setGlobalMute(existing.global_mute || false);
    setQuietHours(existing.quiet_hours_enabled || false);
    setQuietStart(existing.quiet_hours_start || "22:00");
    setQuietEnd(existing.quiet_hours_end || "07:00");
  }, [existing]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const data = {
        user_id: user.id,
        ...prefs,
        global_mute: globalMute,
        quiet_hours_enabled: quietHours,
        quiet_hours_start: quietStart,
        quiet_hours_end: quietEnd,
      };
      if (existing) {
        return base44.entities.NotificationPreference.update(existing.id, data);
      }
      return base44.entities.NotificationPreference.create(data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notif-prefs"] });
      setSaved(true);
      toast.success("Preferences saved");
      setTimeout(() => setSaved(false), 2000);
    },
  });

  const updatePref = (type, channel, value) => {
    setPrefs(p => ({ ...p, [type]: { ...p[type], [channel]: value } }));
  };

  const muteAll = () => {
    const muted = {};
    NOTIF_TYPES.forEach(t => { muted[t.key] = { ...prefs[t.key], muted: true }; });
    setPrefs(muted);
  };

  return (
    <div className="min-h-screen bg-background max-w-2xl mx-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-card/95 backdrop-blur border-b border-border px-4 py-4 flex items-center gap-3">
        <Link to="/notifications">
          <Button variant="ghost" size="icon" className="rounded-xl"><ArrowLeft className="w-4 h-4" /></Button>
        </Link>
        <div className="flex-1">
          <h1 className="font-bold text-foreground">Notification Preferences</h1>
          <p className="text-xs text-muted-foreground">Control how and when you're notified</p>
        </div>
        <Button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          size="sm"
          className="gap-1.5"
        >
          {saveMutation.isPending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : saved ? (
            <Check className="w-3.5 h-3.5" />
          ) : null}
          {saved ? "Saved" : "Save"}
        </Button>
      </div>

      <div className="px-4 py-5 space-y-6">

        {/* Global controls */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/30">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Global Settings</p>
          </div>

          <div className="divide-y divide-border">
            {/* Global mute */}
            <div className="flex items-center justify-between px-4 py-4">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${globalMute ? "bg-muted" : "bg-primary/10"}`}>
                  {globalMute ? <BellOff className="w-4 h-4 text-muted-foreground" /> : <Bell className="w-4 h-4 text-primary" />}
                </div>
                <div>
                  <p className="text-sm font-semibold">Mute All Notifications</p>
                  <p className="text-xs text-muted-foreground">Silence everything temporarily</p>
                </div>
              </div>
              <Toggle checked={globalMute} onChange={setGlobalMute} />
            </div>

            {/* Quiet hours */}
            <div className="px-4 py-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                    <Moon className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Quiet Hours</p>
                    <p className="text-xs text-muted-foreground">No push notifications during these hours</p>
                  </div>
                </div>
                <Toggle checked={quietHours} onChange={setQuietHours} />
              </div>
              {quietHours && (
                <div className="flex items-center gap-3 ml-11">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">From</label>
                    <input
                      type="time"
                      value={quietStart}
                      onChange={e => setQuietStart(e.target.value)}
                      className="border border-border rounded-lg px-2 py-1 text-sm bg-background text-foreground"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">To</label>
                    <input
                      type="time"
                      value={quietEnd}
                      onChange={e => setQuietEnd(e.target.value)}
                      className="border border-border rounded-lg px-2 py-1 text-sm bg-background text-foreground"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Channel legend */}
        <div className="flex items-center gap-4 px-1">
          <p className="text-xs text-muted-foreground">Channels:</p>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Monitor className="w-3.5 h-3.5" /> In-App
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Mail className="w-3.5 h-3.5" /> Email
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Smartphone className="w-3.5 h-3.5" /> Push
          </div>
        </div>

        {/* Per-type preferences */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/30">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Notification Types</p>
          </div>

          <div className="divide-y divide-border">
            {NOTIF_TYPES.map(({ key, icon: Icon, label, desc }) => {
              const p = prefs[key] || DEFAULT_PREFS[key];
              return (
                <div key={key} className={`px-4 py-4 transition-opacity ${p.muted ? "opacity-50" : ""}`}>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{label}</p>
                        <p className="text-xs text-muted-foreground">{desc}</p>
                      </div>
                    </div>
                    {/* Mute toggle */}
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted-foreground">{p.muted ? "Muted" : "Active"}</span>
                      <Toggle checked={!p.muted} onChange={v => updatePref(key, "muted", !v)} />
                    </div>
                  </div>

                  {/* Channel toggles */}
                  <div className="flex gap-2 ml-11">
                    <ChannelToggle
                      icon={Monitor}
                      label="In-App"
                      checked={p.in_app}
                      onChange={v => updatePref(key, "in_app", v)}
                      disabled={p.muted}
                    />
                    <ChannelToggle
                      icon={Mail}
                      label="Email"
                      checked={p.email}
                      onChange={v => updatePref(key, "email", v)}
                      disabled={p.muted}
                    />
                    <ChannelToggle
                      icon={Smartphone}
                      label="Push"
                      checked={p.push}
                      onChange={v => updatePref(key, "push", v)}
                      disabled={p.muted}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick actions */}
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1 gap-2 text-xs" onClick={muteAll}>
            <BellOff className="w-3.5 h-3.5" /> Mute All Types
          </Button>
          <Button variant="outline" className="flex-1 gap-2 text-xs" onClick={() => setPrefs(DEFAULT_PREFS)}>
            <Bell className="w-3.5 h-3.5" /> Reset to Defaults
          </Button>
        </div>
      </div>
    </div>
  );
}