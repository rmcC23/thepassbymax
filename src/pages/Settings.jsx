import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Shield, Users, ChevronRight, Save, Check, Mic, Volume2, Bot, Play } from "lucide-react";
import { MAX_VOICES } from "@/lib/voiceConfig";
import { speakBriefing, stopSpeaking } from "@/components/briefing/SpeechEngine";
import { ALL_AVATARS } from "@/lib/avatarRegistry";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRole } from "@/hooks/useRole";
import { Link } from "react-router-dom";

const ROLE_LABELS = {
  owner:           { label: "Owner",           color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  director:        { label: "Director",        color: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  general_manager: { label: "General Manager", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  manager:         { label: "Manager",         color: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30" },
  employee:        { label: "Employee",        color: "bg-muted text-muted-foreground border-border" },
  // platform defaults (legacy)
  admin: { label: "Owner", color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  user:  { label: "Employee", color: "bg-muted text-muted-foreground border-border" },
};

const ACCESS_SECTIONS = [
  { key: "canViewFinancials", label: "View Financial Data", description: "Food cost, labor cost, P&L, invoices", roles: ["owner", "director", "general_manager"] },
  { key: "canManageInventory", label: "Manage Inventory & Vendors", description: "Inventory, purchase orders, vendors", roles: ["owner", "director", "general_manager", "manager"] },
  { key: "canViewTeamInfo", label: "View Team Info", description: "Employee profiles, performance reviews", roles: ["owner", "director", "general_manager", "manager"] },
  { key: "canViewLaborData", label: "View Labor Data", description: "Labor dashboard, labor reports", roles: ["owner", "director", "general_manager", "manager"] },
  { key: "canManageSchedules", label: "Manage Schedules", description: "Create, edit, publish schedules", roles: ["owner", "director", "general_manager", "manager"] },
];

// ── Max Voice Settings section ─────────────────────────────────────
function MaxVoiceSettings() {
  const [me, setMe] = useState(null);
  const [voiceId, setVoiceId] = useState("max_core");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [briefingEnabled, setBriefingEnabled] = useState(true);
  const [greetingEnabled, setGreetingEnabled] = useState(true);
  const [avatarId, setAvatarId] = useState("enterprise");
  const [previewing, setPreviewing] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    base44.auth.me().then(u => {
      setMe(u);
      if (u?.voicePreference) setVoiceId(u.voicePreference);
      if (u?.voiceEnabled !== undefined) setVoiceEnabled(u.voiceEnabled);
      if (u?.briefingEnabled !== undefined) setBriefingEnabled(u.briefingEnabled !== false);
      if (u?.greetingEnabled !== undefined) setGreetingEnabled(u.greetingEnabled !== false);
      if (u?.max_avatar) setAvatarId(u.max_avatar);
    }).catch(() => {});
  }, []);

  const saveSettings = async () => {
    await base44.auth.updateMe({
      voicePreference: voiceId,
      voiceEnabled,
      briefingEnabled,
      greetingEnabled,
    }).catch(() => {});
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const previewVoice = () => {
    if (previewing) { stopSpeaking(); setPreviewing(false); return; }
    setPreviewing(true);
    const firstName = me?.full_name?.split(" ")[0] || "Commander";
    speakBriefing(
      `Good morning, ${firstName}. All systems are online and operational. Max is ready to help you run today's shift at peak performance.`,
      voiceId,
      { onEnd: () => setPreviewing(false), onError: () => setPreviewing(false) }
    );
  };

  const ToggleRow = ({ label, description, value, onChange }) => (
    <div className="flex items-center justify-between py-3 border-b border-border last:border-0">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <button
        onClick={() => onChange(!value)}
        className="relative w-10 h-5 rounded-full transition-colors shrink-0"
        style={{ background: value ? "hsl(var(--primary))" : "hsl(var(--muted))" }}
      >
        <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform shadow"
          style={{ transform: value ? "translateX(22px)" : "translateX(2px)" }} />
      </button>
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Bot className="w-4 h-4 text-primary" /> MAX Voice Settings
        </CardTitle>
        <CardDescription>Configure Max's voice, daily briefing, and avatar behavior.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">

        {/* Avatar Selection */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Avatar</p>
          <Select value={avatarId} onValueChange={async (v) => {
            setAvatarId(v);
            await base44.auth.updateMe({ max_avatar: v }).catch(() => {});
          }}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALL_AVATARS.filter(a => !a.isLocked).map(a => (
                <SelectItem key={a.id} value={a.id}>{a.name} — {a.tagline}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Voice Selection */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Voice</p>
          <div className="grid grid-cols-1 gap-1.5">
            {MAX_VOICES.map(v => (
              <button
                key={v.id}
                onClick={() => setVoiceId(v.id)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all"
                style={{
                  background: voiceId === v.id ? "hsl(var(--primary) / 0.12)" : "hsl(var(--muted) / 0.4)",
                  border: `1px solid ${voiceId === v.id ? "hsl(var(--primary) / 0.4)" : "transparent"}`,
                }}
              >
                <Mic className="w-3.5 h-3.5 shrink-0" style={{ color: voiceId === v.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))" }} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{v.label}</p>
                  <p className="text-xs text-muted-foreground">{v.accent} · {v.tone}</p>
                </div>
                {voiceId === v.id && <Check className="w-3.5 h-3.5 shrink-0 text-primary" />}
              </button>
            ))}
          </div>
        </div>

        {/* Voice Preview */}
        <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "hsl(var(--muted) / 0.4)", border: "1px solid hsl(var(--border))" }}>
          <Volume2 className="w-4 h-4 text-primary" />
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">Voice Preview</p>
            <p className="text-xs text-muted-foreground">Hear how Max will sound with your selected voice</p>
          </div>
          <Button size="sm" variant="outline" onClick={previewVoice} className="gap-1.5">
            <Play className="w-3 h-3" />
            {previewing ? "Stop" : "Preview"}
          </Button>
        </div>

        {/* Toggles */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Behavior</p>
          <ToggleRow label="Enable Daily Briefing" description="Max greets you once per day with a personalized briefing" value={briefingEnabled} onChange={setBriefingEnabled} />
          <ToggleRow label="Enable Audio" description="Max speaks the briefing aloud using your selected voice" value={voiceEnabled} onChange={setVoiceEnabled} />
          <ToggleRow label="Enable Greeting Animation" description="Avatar animates into view with a greeting state" value={greetingEnabled} onChange={setGreetingEnabled} />
        </div>

        {/* Save */}
        <Button onClick={saveSettings} className="w-full gap-2">
          {saved ? <><Check className="w-4 h-4" /> Saved</> : <><Save className="w-4 h-4" /> Save Voice Settings</>}
        </Button>

        {/* Preview Morning Brief link */}
        <div className="text-center">
          <button
            onClick={() => {
              // Reset last_briefing_date so briefing triggers next visit
              base44.auth.updateMe({ last_briefing_date: null }).then(() => {
                window.location.href = "/";
              }).catch(() => { window.location.href = "/"; });
            }}
            className="text-xs text-primary hover:underline"
          >
            Preview Morning Brief on next page load →
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Settings() {
  const { isAdmin } = useRole();
  const queryClient = useQueryClient();
  const [savedId, setSavedId] = useState(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["all-users"],
    queryFn: () => base44.entities.User.list("-created_date", 100),
    enabled: isAdmin,
  });

  const updateUser = useMutation({
    mutationFn: ({ id, data }) => base44.auth.updateMe ? base44.entities.User.update(id, data) : Promise.reject("Not allowed"),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["all-users"] });
      setSavedId(vars.id);
      setTimeout(() => setSavedId(null), 2000);
    },
  });

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-8">
        <div className="text-center space-y-3">
          <Shield className="w-12 h-12 text-muted-foreground mx-auto" />
          <h2 className="text-xl font-semibold text-foreground">Admin Only</h2>
          <p className="text-muted-foreground">Settings are only accessible to administrators.</p>
          <Link to="/"><Button variant="outline">Go Home</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6 md:p-10 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage access and permissions for your team.</p>
      </div>

      {/* Access Level Reference */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Shield className="w-4 h-4 text-primary" /> Role Access Reference</CardTitle>
          <CardDescription>What each role can access in The Pass.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {ACCESS_SECTIONS.map(section => (
              <div key={section.key} className="flex items-start justify-between gap-4 py-2 border-b border-border last:border-0">
                <div>
                  <p className="text-sm font-medium text-foreground">{section.label}</p>
                  <p className="text-xs text-muted-foreground">{section.description}</p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  {section.roles.map(r => (
                    <span key={r} className={`text-xs px-2 py-0.5 rounded-full border font-medium ${ROLE_LABELS[r]?.color}`}>
                      {ROLE_LABELS[r]?.label}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Max Voice Settings */}
      <MaxVoiceSettings />

      {/* User Role Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Users className="w-4 h-4 text-primary" /> User Access Control</CardTitle>
          <CardDescription>Change the role for any team member to control what they can see and do.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-12 bg-muted rounded-xl animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {users.map(u => (
                <div key={u.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/40 hover:bg-muted/60 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{u.full_name}</p>
                    <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Select
                      value={u.role || "user"}
                      onValueChange={(val) => updateUser.mutate({ id: u.id, data: { role: val } })}
                    >
                      <SelectTrigger className="w-32 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="owner">Owner</SelectItem>
                        <SelectItem value="director">Director</SelectItem>
                        <SelectItem value="general_manager">General Manager</SelectItem>
                        <SelectItem value="manager">Manager</SelectItem>
                        <SelectItem value="employee">Employee</SelectItem>
                      </SelectContent>
                    </Select>
                    {savedId === u.id && <Check className="w-4 h-4 text-green-400 shrink-0" />}
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground mt-4 flex items-center gap-1">
            <Shield className="w-3 h-3" /> For detailed permission control, visit <Link to="/user-permissions" className="text-primary hover:underline ml-1">User Permissions <ChevronRight className="w-3 h-3 inline" /></Link>
          </p>
          <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
            <Link to="/widgets" className="text-primary hover:underline flex items-center gap-1">Customize Dashboard Widgets <ChevronRight className="w-3 h-3 inline" /></Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}