import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Calendar, Video, Users, ChevronRight, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { format, addMinutes } from "date-fns";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import LocationMeetingSelector from "./LocationMeetingSelector";

const SCOPES = ["company", "region", "venue", "department"];
const ROLES = ["owner", "director", "general_manager", "kitchen_manager", "foh_manager", "employee"];
const DURATIONS = [15, 30, 45, 60, 90, 120];
const RECURRENCE_OPTIONS = ["none", "daily", "weekly", "biweekly", "monthly"];

export default function ScheduleMeetingDialog({ open, onOpenChange, template }) {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: user } = useQuery({ queryKey: ["me"], queryFn: () => base44.auth.me() });
  const { data: templates = [] } = useQuery({
    queryKey: ["meeting-templates"],
    queryFn: () => base44.entities.MeetingTemplate.list(),
  });

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  const [form, setForm] = useState({
    title: template?.name || "",
    description: template?.description || "",
    agenda: template?.agenda_template || "",
    scope: template?.scope || "venue",
    date: format(tomorrow, "yyyy-MM-dd"),
    time: "10:00",
    duration_minutes: template?.default_duration_minutes || 30,
    meeting_type: "video",
    invited_roles: template?.default_invited_roles || [],
    invited_emails: "",
    recurrence: "none",
    send_reminders: true,
    template_id: template?.id || "",
    template_name: template?.name || "",
    location_ids: [],
    location_names: [],
    department: "",
  });

  const [selectedTemplateId, setSelectedTemplateId] = useState(template?.id || null);
  const [step, setStep] = useState(template ? 2 : 1);
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const applyTemplate = (t) => {
    setSelectedTemplateId(t.id);
    setForm(p => ({
      ...p,
      title: t.name,
      description: t.description || p.description,
      agenda: t.agenda_template || p.agenda,
      scope: t.scope || p.scope,
      duration_minutes: t.default_duration_minutes || p.duration_minutes,
      invited_roles: t.default_invited_roles || p.invited_roles,
      recurrence: t.suggested_recurrence !== "none" ? t.suggested_recurrence : p.recurrence,
      template_id: t.id,
      template_name: t.name,
    }));
    setStep(2);
  };

  const save = async (andJoin = false) => {
    setSaving(true);
    const dateTime = new Date(`${form.date}T${form.time}`);
    const endTime = addMinutes(dateTime, form.duration_minutes);

    let daily_room_name, daily_room_url;
    if (form.meeting_type === "video") {
      const res = await base44.functions.invoke("createMeetingRoom", { name: form.title });
      daily_room_name = res.data.daily_room_name;
      daily_room_url = res.data.daily_room_url;
    }

    const emails = form.invited_emails.split(",").map(e => e.trim()).filter(e => e.includes("@"));

    const meeting = await base44.entities.Meeting.create({
      title: form.title,
      description: form.description,
      agenda: form.agenda,
      scope: form.scope,
      meeting_type: form.meeting_type,
      scheduled_start: dateTime.toISOString(),
      scheduled_end: endTime.toISOString(),
      duration_minutes: form.duration_minutes,
      invited_roles: form.invited_roles,
      invited_emails: emails,
      send_reminders: form.send_reminders,
      status: "scheduled",
      organizer_id: user?.id,
      organizer_name: user?.full_name || "Unknown",
      daily_room_name,
      daily_room_url,
      template_id: form.template_id,
      template_name: form.template_name,
      recurrence_label: form.recurrence !== "none" ? capitalize(form.recurrence) : undefined,
      location_ids: form.scope === "company" ? [] : form.location_ids,
      location_names: form.scope === "company" ? [] : form.location_names,
      department: form.department || undefined,
    });

    // Send email invites
    for (const email of emails) {
      await base44.integrations.Core.SendEmail({
        to: email,
        subject: `Meeting Invite: ${form.title}`,
        body: `You've been invited to: ${form.title}\n\nDate: ${format(dateTime, "EEEE, MMM d 'at' h:mm a")}\nDuration: ${form.duration_minutes} minutes${daily_room_url ? `\n\nJoin video: ${daily_room_url}` : ""}\n\n${form.description ? form.description + "\n\n" : ""}Agenda:\n${form.agenda || "To be shared"}`,
      });
    }

    // Handle recurrence
    if (form.recurrence !== "none") {
      await base44.entities.MeetingRecurrence.create({
        title: form.title,
        template_id: form.template_id,
        organizer_id: user?.id,
        organizer_name: user?.full_name,
        scope: form.scope,
        invited_roles: form.invited_roles,
        invited_emails: emails,
        frequency: form.recurrence,
        time_of_day: form.time,
        duration_minutes: form.duration_minutes,
        start_date: form.date,
        is_active: true,
        occurrences_created: 1,
      });
    }

    qc.invalidateQueries({ queryKey: ["meetings"] });
    toast.success("Meeting scheduled!");
    setSaving(false);
    onOpenChange(false);
    if (andJoin) navigate(`/meetings/${meeting.id}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">
            {step === 1 ? "Choose a Template" : "Schedule Meeting"}
          </DialogTitle>
        </DialogHeader>

        {/* STEP 1: Template selection */}
        {step === 1 && (
          <div className="space-y-3 pt-1">
            <p className="text-sm text-muted-foreground">Start from a template or create from scratch.</p>
            <button
              onClick={() => setStep(2)}
              className="w-full flex items-center gap-3 p-3 border border-dashed border-border rounded-xl hover:border-primary/40 hover:bg-muted/30 transition-colors text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold">Blank Meeting</p>
                <p className="text-xs text-muted-foreground">Start from scratch</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
            </button>

            <div className="space-y-2">
              {templates.map(t => (
                <button
                  key={t.id}
                  onClick={() => applyTemplate(t)}
                  className="w-full flex items-center gap-3 p-3 border border-border rounded-xl hover:border-primary/40 hover:bg-muted/30 transition-colors text-left"
                >
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.scope} · {t.default_duration_minutes}m · {t.suggested_recurrence !== "none" ? t.suggested_recurrence : "one-time"}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2: Form */}
        {step === 2 && (
          <div className="space-y-4 pt-1">
            {/* Title */}
            <div>
              <p className="text-xs text-muted-foreground mb-1">Meeting Title</p>
              <Input value={form.title} onChange={e => set("title", e.target.value)} placeholder="e.g. Weekly Manager Meeting" className="rounded-xl" autoFocus />
            </div>

            {/* Date + Time */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Date</p>
                <Input type="date" value={form.date} onChange={e => set("date", e.target.value)} className="rounded-xl" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Time</p>
                <Input type="time" value={form.time} onChange={e => set("time", e.target.value)} className="rounded-xl" />
              </div>
            </div>

            {/* Duration */}
            <div>
              <p className="text-xs text-muted-foreground mb-2">Duration</p>
              <div className="flex gap-2 flex-wrap">
                {DURATIONS.map(d => (
                  <button key={d} onClick={() => set("duration_minutes", d)}
                    className={cn("px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors",
                      form.duration_minutes === d ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/40"
                    )}>
                    {d < 60 ? `${d}m` : `${d / 60}h`}
                  </button>
                ))}
              </div>
            </div>

            {/* Scope + Location */}
            <LocationMeetingSelector
              scope={form.scope}
              onScopeChange={v => set("scope", v)}
              locationIds={form.location_ids}
              onLocationIdsChange={v => set("location_ids", v)}
              locationNames={form.location_names}
              onLocationNamesChange={v => set("location_names", v)}
              department={form.department}
              onDepartmentChange={v => set("department", v)}
            />

            {/* Type */}
            <div>
              <p className="text-xs text-muted-foreground mb-2">Meeting Type</p>
              <div className="flex gap-2">
                {["video", "in_person", "hybrid"].map(t => (
                  <button key={t} onClick={() => set("meeting_type", t)}
                    className={cn("flex-1 py-2 rounded-xl border text-xs font-medium capitalize transition-colors",
                      form.meeting_type === t ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/40"
                    )}>
                    {t.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>

            {/* Invite roles */}
            <div>
              <p className="text-xs text-muted-foreground mb-2">Invite by Role</p>
              <div className="flex flex-wrap gap-2">
                {ROLES.map(r => {
                  const sel = form.invited_roles.includes(r);
                  return (
                    <button key={r} onClick={() => set("invited_roles", sel ? form.invited_roles.filter(x => x !== r) : [...form.invited_roles, r])}
                      className={cn("px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors",
                        sel ? "bg-primary/20 text-primary border-primary/40" : "border-border text-muted-foreground hover:border-primary/30"
                      )}>
                      {r.replace("_", " ")}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Invite emails */}
            <div>
              <p className="text-xs text-muted-foreground mb-1">Invite by Email (optional)</p>
              <Input value={form.invited_emails} onChange={e => set("invited_emails", e.target.value)}
                placeholder="email@example.com, another@example.com" className="rounded-xl" />
            </div>

            {/* Agenda */}
            <div>
              <p className="text-xs text-muted-foreground mb-1">Agenda (optional)</p>
              <textarea
                value={form.agenda}
                onChange={e => set("agenda", e.target.value)}
                placeholder="Meeting agenda and topics..."
                rows={3}
                className="w-full bg-input border border-border rounded-xl px-3 py-2 text-sm text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground"
              />
            </div>

            {/* Recurrence */}
            <div>
              <p className="text-xs text-muted-foreground mb-2">Recurrence</p>
              <div className="flex gap-2 flex-wrap">
                {RECURRENCE_OPTIONS.map(r => (
                  <button key={r} onClick={() => set("recurrence", r)}
                    className={cn("px-3 py-1.5 rounded-xl border text-xs font-medium capitalize transition-colors",
                      form.recurrence === r ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/40"
                    )}>
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button variant="outline" className="rounded-xl" onClick={() => save(false)} disabled={!form.title || !form.date || saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
              </Button>
              <Button className="flex-1 rounded-xl gap-1.5" onClick={() => save(true)} disabled={!form.title || !form.date || saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
                Save + Open
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }