import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { X, Plus, Trash2, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const ROLES = [
  "All Staff", "Owner", "General Manager", "Kitchen Manager",
  "FOH Manager", "Line Cook", "Server", "Bartender", "Busser", "Dishwasher",
];

export default function TemplateEditor({ template, onClose, onSave }) {
  const [form, setForm] = useState({
    name: template?.name || "",
    checklist_type: template?.checklist_type || "opening",
    department: template?.department || "",
    frequency: template?.frequency || "daily",
    shift: template?.shift || "any",
    due_time: template?.due_time || "",
    assigned_roles: template?.assigned_roles || [],
    items: template?.items || [],
    is_active: template?.is_active !== false,
    notes: template?.notes || "",
  });
  const [saving, setSaving] = useState(false);
  const [newItem, setNewItem] = useState("");

  const addItem = () => {
    if (!newItem.trim()) return;
    setForm(f => ({
      ...f,
      items: [...f.items, {
        id: Date.now().toString(),
        title: newItem.trim(),
        description: "",
        requires_photo: false,
        order: f.items.length,
      }],
    }));
    setNewItem("");
  };

  const removeItem = idx => setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));

  const updateItem = (idx, field, value) =>
    setForm(f => ({ ...f, items: f.items.map((it, i) => i === idx ? { ...it, [field]: value } : it) }));

  const toggleRole = role =>
    setForm(f => ({
      ...f,
      assigned_roles: f.assigned_roles.includes(role)
        ? f.assigned_roles.filter(r => r !== role)
        : [...f.assigned_roles, role],
    }));

  const handleSave = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    if (template?.id) {
      await base44.entities.ChecklistTemplate.update(template.id, form);
    } else {
      await base44.entities.ChecklistTemplate.create(form);
    }
    setSaving(false);
    onSave();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end md:items-center justify-center">
      <div className="bg-card w-full md:max-w-lg md:rounded-2xl md:border md:border-border max-h-[92vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <h2 className="font-bold text-lg text-foreground">
            {template ? "Edit Template" : "New Checklist"}
          </h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-5 py-5 space-y-5">
          {/* Name */}
          <div className="space-y-1.5">
            <Label>Name *</Label>
            <Input
              placeholder="e.g. FOH Opening Checklist"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            />
          </div>

          {/* Type + Frequency */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={form.checklist_type} onValueChange={v => setForm(f => ({ ...f, checklist_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="opening">🌅 Opening</SelectItem>
                  <SelectItem value="closing">🌙 Closing</SelectItem>
                  <SelectItem value="line_check">🍳 Line Check</SelectItem>
                  <SelectItem value="cleaning">🧹 Cleaning</SelectItem>
                  <SelectItem value="recurring">🔄 Recurring</SelectItem>
                  <SelectItem value="custom">📋 Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Frequency</Label>
              <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="per_shift">Per Shift</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Shift + Due Time */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Shift</Label>
              <Select value={form.shift} onValueChange={v => setForm(f => ({ ...f, shift: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any</SelectItem>
                  <SelectItem value="AM">AM</SelectItem>
                  <SelectItem value="PM">PM</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Due Time</Label>
              <Input
                type="time"
                value={form.due_time}
                onChange={e => setForm(f => ({ ...f, due_time: e.target.value }))}
              />
            </div>
          </div>

          {/* Assign to Roles */}
          <div className="space-y-2">
            <Label>Assign to Roles</Label>
            <div className="flex flex-wrap gap-2">
              {ROLES.map(role => (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleRole(role)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    form.assigned_roles.includes(role)
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          {/* Items */}
          <div className="space-y-2">
            <Label>Tasks ({form.items.length})</Label>

            {form.items.length > 0 && (
              <div className="space-y-2 mb-3">
                {form.items.map((item, idx) => (
                  <div key={item.id || idx} className="bg-muted/50 rounded-xl p-3 flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{item.title}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <Switch
                            checked={!!item.requires_photo}
                            onCheckedChange={v => updateItem(idx, "requires_photo", v)}
                          />
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Camera className="w-3 h-3" /> Requires photo
                          </span>
                        </label>
                      </div>
                    </div>
                    <button
                      onClick={() => removeItem(idx)}
                      className="p-1.5 rounded-lg hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <Input
                placeholder="Add a task… (press Enter)"
                value={newItem}
                onChange={e => setNewItem(e.target.value)}
                onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addItem())}
              />
              <Button variant="outline" size="icon" onClick={addItem} type="button">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label>Notes (optional)</Label>
            <Textarea
              placeholder="Additional instructions…"
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              rows={2}
            />
          </div>

          {/* Active toggle */}
          <div className="flex items-center justify-between py-1">
            <Label>Active</Label>
            <Switch
              checked={form.is_active}
              onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-border flex gap-3 shrink-0">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button
            onClick={handleSave}
            disabled={saving || !form.name.trim()}
            className="flex-1"
          >
            {saving ? "Saving…" : template ? "Save Changes" : "Create Template"}
          </Button>
        </div>
      </div>
    </div>
  );
}