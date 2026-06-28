import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { X, Camera, Plus, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const CATEGORIES = [
  { value: "shift_notes",      label: "📋 Shift Notes" },
  { value: "sales",            label: "💰 Sales" },
  { value: "labor",            label: "👥 Labor" },
  { value: "guest_incident",   label: "🚨 Guest Incident" },
  { value: "equipment",        label: "🔧 Equipment Issue" },
  { value: "staff_performance",label: "⭐ Staff Performance" },
  { value: "maintenance",      label: "🏗️ Maintenance" },
  { value: "follow_up",        label: "🔔 Follow Up" },
  { value: "handoff",          label: "🤝 Manager Handoff" },
  { value: "general",          label: "📌 General" },
];

const DEPARTMENTS = ["FOH", "BOH", "Bar", "Management", "Kitchen", "All"];

export default function NewLogEntry({ user, onClose, onSaved }) {
  const today = format(new Date(), "yyyy-MM-dd");
  const [form, setForm] = useState({
    date: today,
    shift: "AM",
    category: "shift_notes",
    urgency: "normal",
    title: "",
    body: "",
    department: "",
    location_name: "",
    requires_followup: false,
    followup_due_date: "",
    followup_assigned_to: "",
    sales_total: "",
    covers: "",
    labor_pct: "",
    photo_urls: [],
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    const urls = await Promise.all(files.map(async (file) => {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      return file_url;
    }));
    setField("photo_urls", [...form.photo_urls, ...urls]);
    setUploading(false);
  };

  const removePhoto = (idx) =>
    setField("photo_urls", form.photo_urls.filter((_, i) => i !== idx));

  const handleSave = async () => {
    if (!form.body.trim()) return;
    setSaving(true);
    const payload = {
      ...form,
      author_id: user?.id || "",
      author_name: user?.full_name || "Manager",
      sales_total: form.sales_total ? parseFloat(form.sales_total) : null,
      covers: form.covers ? parseInt(form.covers) : null,
      labor_pct: form.labor_pct ? parseFloat(form.labor_pct) : null,
      is_pinned: false,
      is_resolved: false,
    };
    await base44.entities.ManagerLog.create(payload);
    setSaving(false);
    onSaved();
  };

  const isUrgent = form.urgency === "high" || form.urgency === "critical";
  const showSalesFields = form.category === "sales" || form.category === "shift_notes" || form.category === "handoff";

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end md:items-center justify-center">
      <div className="bg-card w-full md:max-w-xl md:rounded-2xl md:border md:border-border max-h-[94vh] flex flex-col shadow-2xl">

        {/* Header */}
        <div className={`flex items-center justify-between px-5 py-4 border-b border-border shrink-0 ${isUrgent ? "bg-destructive/5" : ""}`}>
          <div className="flex items-center gap-3">
            <h2 className="font-bold text-lg text-foreground">New Log Entry</h2>
            {isUrgent && <AlertCircle className="w-4 h-4 text-destructive" />}
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">

          {/* Top row: Category + Urgency */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Category</Label>
              <Select value={form.category} onValueChange={v => setField("category", v)}>
                <SelectTrigger className="text-xs h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => (
                    <SelectItem key={c.value} value={c.value} className="text-xs">{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Urgency</Label>
              <Select value={form.urgency} onValueChange={v => setField("urgency", v)}>
                <SelectTrigger className="text-xs h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low" className="text-xs">Low</SelectItem>
                  <SelectItem value="normal" className="text-xs">Normal</SelectItem>
                  <SelectItem value="high" className="text-xs">⚠️ High</SelectItem>
                  <SelectItem value="critical" className="text-xs">🚨 Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Shift + Date */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Shift</Label>
              <Select value={form.shift} onValueChange={v => setField("shift", v)}>
                <SelectTrigger className="text-xs h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="AM">AM</SelectItem>
                  <SelectItem value="PM">PM</SelectItem>
                  <SelectItem value="overnight">Overnight</SelectItem>
                  <SelectItem value="full_day">Full Day</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Date</Label>
              <Input
                type="date"
                value={form.date}
                onChange={e => setField("date", e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

          {/* Department + Location */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Department</Label>
              <Select value={form.department} onValueChange={v => setField("department", v)}>
                <SelectTrigger className="text-xs h-9"><SelectValue placeholder="Any" /></SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map(d => <SelectItem key={d} value={d} className="text-xs">{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Location</Label>
              <Input
                placeholder="Location name"
                value={form.location_name}
                onChange={e => setField("location_name", e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

          {/* Title (optional) */}
          <div className="space-y-1.5">
            <Label className="text-xs">Title (optional)</Label>
            <Input
              placeholder="Brief summary…"
              value={form.title}
              onChange={e => setField("title", e.target.value)}
              className="h-9"
            />
          </div>

          {/* Body */}
          <div className="space-y-1.5">
            <Label className="text-xs">Notes *</Label>
            <Textarea
              placeholder="What happened this shift? Be specific…"
              value={form.body}
              onChange={e => setField("body", e.target.value)}
              rows={5}
              className="resize-none text-sm"
              autoFocus
            />
          </div>

          {/* Sales/Labor stats — context-sensitive */}
          {showSalesFields && (
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Sales ($)</Label>
                <Input placeholder="0" type="number" value={form.sales_total} onChange={e => setField("sales_total", e.target.value)} className="h-9 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Covers</Label>
                <Input placeholder="0" type="number" value={form.covers} onChange={e => setField("covers", e.target.value)} className="h-9 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Labor %</Label>
                <Input placeholder="0" type="number" value={form.labor_pct} onChange={e => setField("labor_pct", e.target.value)} className="h-9 text-xs" />
              </div>
            </div>
          )}

          {/* Photos */}
          <div className="space-y-2">
            <Label className="text-xs">Photos</Label>
            <div className="flex gap-2 flex-wrap">
              {form.photo_urls.map((url, i) => (
                <div key={i} className="relative">
                  <img src={url} alt="" className="w-20 h-20 object-cover rounded-xl border border-border" />
                  <button
                    onClick={() => removePhoto(i)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-destructive rounded-full flex items-center justify-center"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              ))}
              <label className={`w-20 h-20 border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${uploading ? "border-border animate-pulse" : "border-border hover:border-primary/40"}`}>
                <input type="file" accept="image/*" multiple capture="environment" className="hidden" onChange={handlePhotoUpload} disabled={uploading} />
                <Camera className="w-4 h-4 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground">{uploading ? "…" : "Photo"}</span>
              </label>
            </div>
          </div>

          {/* Follow up toggle */}
          <div className="space-y-3 bg-muted/40 rounded-xl p-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Requires Follow Up</Label>
              <Switch
                checked={form.requires_followup}
                onCheckedChange={v => setField("requires_followup", v)}
              />
            </div>
            {form.requires_followup && (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Due Date</Label>
                  <Input type="date" value={form.followup_due_date} onChange={e => setField("followup_due_date", e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Assign To</Label>
                  <Input placeholder="Name…" value={form.followup_assigned_to} onChange={e => setField("followup_assigned_to", e.target.value)} className="h-9 text-xs" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-border flex gap-3 shrink-0">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button
            onClick={handleSave}
            disabled={saving || !form.body.trim()}
            className={`flex-1 ${isUrgent ? "bg-destructive hover:bg-destructive/90" : ""}`}
          >
            {saving ? "Saving…" : "Post Entry"}
          </Button>
        </div>
      </div>
    </div>
  );
}