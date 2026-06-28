import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Plus, Thermometer, AlertTriangle, CheckCircle, Trash2, Settings, Archive, ChevronDown, ChevronUp, Save, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const UNIT_TYPES = ["Walk-in Cooler", "Walk-in Freezer", "Reach-in Cooler", "Reach-in Freezer", "Line Cooler", "Hot Hold", "Other"];
const DEFAULT_RANGES = {
  "Walk-in Cooler": { min: 33, max: 41 }, "Walk-in Freezer": { min: -10, max: 0 },
  "Reach-in Cooler": { min: 33, max: 41 }, "Reach-in Freezer": { min: -10, max: 0 },
  "Line Cooler": { min: 33, max: 41 }, "Hot Hold": { min: 135, max: 165 }, "Other": { min: 33, max: 41 }
};

const today = format(new Date(), "yyyy-MM-dd");

function isSafe(temp, min, max) {
  const t = parseFloat(temp);
  if (isNaN(t)) return null;
  return t >= min && t <= max;
}

// ─── Equipment Setup Tab ───────────────────────────────────────────────────
function EquipmentSetup() {
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState(null);
  const BLANK = { name: "", unit_type: "Walk-in Cooler", min_safe: 33, max_safe: 41, am_time: "10:00", pm_time: "16:00", is_active: true };
  const [form, setForm] = useState(BLANK);

  const { data: equipment = [] } = useQuery({
    queryKey: ["temp-equipment"],
    queryFn: () => base44.entities.TempEquipment.list("order", 200),
  });

  const create = useMutation({
    mutationFn: (d) => base44.entities.TempEquipment.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["temp-equipment"] }); setShowAdd(false); setForm(BLANK); toast.success("Equipment added!"); }
  });
  const update = useMutation({
    mutationFn: ({ id, d }) => base44.entities.TempEquipment.update(id, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["temp-equipment"] }); setEditId(null); toast.success("Equipment updated!"); }
  });
  const remove = useMutation({
    mutationFn: (id) => base44.entities.TempEquipment.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["temp-equipment"] })
  });

  const handleTypeChange = (v) => {
    const range = DEFAULT_RANGES[v] || { min: 33, max: 41 };
    setForm(f => ({ ...f, unit_type: v, min_safe: range.min, max_safe: range.max }));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Configure which equipment gets temped daily and set AM/PM check times.</p>
        <Button className="rounded-xl gap-2" size="sm" onClick={() => { setForm(BLANK); setShowAdd(true); }}><Plus className="w-4 h-4" /> Add Equipment</Button>
      </div>

      {equipment.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center space-y-2">
          <Settings className="w-10 h-10 mx-auto text-muted-foreground/30" />
          <p className="font-semibold text-foreground">No equipment configured</p>
          <p className="text-sm text-muted-foreground">Add your fridges, freezers, and hot holds to start logging temperatures.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {equipment.map(eq => (
            <div key={eq.id} className="bg-card border border-border rounded-2xl p-4">
              {editId === eq.id ? (
                <EquipmentForm form={form} setForm={setForm} onTypeChange={handleTypeChange}
                  onSave={() => update.mutate({ id: eq.id, d: form })} onCancel={() => setEditId(null)} />
              ) : (
                <div className="flex items-center gap-4">
                  <Thermometer className="w-5 h-5 text-primary shrink-0" />
                  <div className="flex-1">
                    <p className="font-semibold text-sm text-foreground">{eq.name}</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">{eq.unit_type}</Badge>
                      <Badge variant="outline" className="text-xs">Safe: {eq.min_safe}–{eq.max_safe}°F</Badge>
                      {eq.am_time && <Badge variant="outline" className="text-xs">☀️ AM {eq.am_time}</Badge>}
                      {eq.pm_time && <Badge variant="outline" className="text-xs">🌙 PM {eq.pm_time}</Badge>}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setForm({ name: eq.name, unit_type: eq.unit_type, min_safe: eq.min_safe, max_safe: eq.max_safe, am_time: eq.am_time || "10:00", pm_time: eq.pm_time || "16:00", is_active: eq.is_active }); setEditId(eq.id); }}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove.mutate(eq.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="font-display text-xl">Add Equipment</DialogTitle></DialogHeader>
          <EquipmentForm form={form} setForm={setForm} onTypeChange={handleTypeChange}
            onSave={() => create.mutate(form)} onCancel={() => setShowAdd(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EquipmentForm({ form, setForm, onTypeChange, onSave, onCancel }) {
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Equipment Name *</Label><Input placeholder="e.g. Walk-in #1" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="rounded-xl mt-1" /></div>
      <div><Label className="text-xs">Type</Label>
        <Select value={form.unit_type} onValueChange={onTypeChange}>
          <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
          <SelectContent>{UNIT_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label className="text-xs">Min Safe (°F)</Label><Input type="number" value={form.min_safe} onChange={e => setForm(f => ({ ...f, min_safe: Number(e.target.value) }))} className="rounded-xl mt-1" /></div>
        <div><Label className="text-xs">Max Safe (°F)</Label><Input type="number" value={form.max_safe} onChange={e => setForm(f => ({ ...f, max_safe: Number(e.target.value) }))} className="rounded-xl mt-1" /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label className="text-xs">☀️ AM Check Time</Label><Input type="time" value={form.am_time} onChange={e => setForm(f => ({ ...f, am_time: e.target.value }))} className="rounded-xl mt-1" /></div>
        <div><Label className="text-xs">🌙 PM Check Time</Label><Input type="time" value={form.pm_time} onChange={e => setForm(f => ({ ...f, pm_time: e.target.value }))} className="rounded-xl mt-1" /></div>
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" className="rounded-xl" onClick={onCancel}>Cancel</Button>
        <Button className="rounded-xl" onClick={onSave} disabled={!form.name}>Save</Button>
      </div>
    </div>
  );
}

// ─── Daily Log Tab ─────────────────────────────────────────────────────────
function DailyLog() {
  const qc = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(today);
  const [inputs, setInputs] = useState({}); // { equipId_period: { temp, corrective_action, logged_by } }

  const { data: equipment = [] } = useQuery({
    queryKey: ["temp-equipment"],
    queryFn: () => base44.entities.TempEquipment.list("order", 200),
  });

  const { data: logs = [] } = useQuery({
    queryKey: ["temp-logs", selectedDate],
    queryFn: () => base44.entities.TempLog.filter({ date: selectedDate }),
  });

  const save = useMutation({
    mutationFn: (d) => base44.entities.TempLog.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["temp-logs"] }); toast.success("Temperature saved!"); }
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.TempLog.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["temp-logs", selectedDate] })
  });

  const getLog = (eqId, period) => logs.find(l => l.equipment_id === eqId && l.period === period);
  const getInput = (eqId, period) => inputs[`${eqId}_${period}`] || { temp: "", corrective_action: "", logged_by: "" };
  const setInput = (eqId, period, field, value) => setInputs(prev => ({
    ...prev,
    [`${eqId}_${period}`]: { ...getInput(eqId, period), [field]: value }
  }));

  const logTemp = (eq, period) => {
    const inp = getInput(eq.id, period);
    if (!inp.temp) return;
    const temp = parseFloat(inp.temp);
    const is_in_range = isSafe(temp, eq.min_safe ?? DEFAULT_RANGES[eq.unit_type]?.min ?? 33, eq.max_safe ?? DEFAULT_RANGES[eq.unit_type]?.max ?? 41);
    save.mutate({
      date: selectedDate,
      time: period === "AM" ? (eq.am_time || "10:00") : (eq.pm_time || "16:00"),
      unit_name: eq.name,
      unit_type: eq.unit_type,
      equipment_id: eq.id,
      period,
      temperature: temp,
      unit: "°F",
      min_safe: eq.min_safe ?? DEFAULT_RANGES[eq.unit_type]?.min ?? 33,
      max_safe: eq.max_safe ?? DEFAULT_RANGES[eq.unit_type]?.max ?? 41,
      is_in_range,
      corrective_action: inp.corrective_action,
      logged_by: inp.logged_by,
    });
    setInputs(prev => { const n = { ...prev }; delete n[`${eq.id}_${period}`]; return n; });
  };

  const outOfRange = logs.filter(l => l.is_in_range === false);
  const totalExpected = equipment.length * 2;
  const totalLogged = logs.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Date</Label>
          <Input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="rounded-xl mt-1 w-44" />
        </div>
        <div className="flex gap-3 ml-auto">
          <div className="bg-card border border-border rounded-xl px-4 py-2 text-center">
            <p className="text-xs text-muted-foreground">Logged</p>
            <p className="text-xl font-bold text-foreground">{totalLogged}<span className="text-muted-foreground text-sm font-normal">/{totalExpected}</span></p>
          </div>
          {outOfRange.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2 text-center">
              <p className="text-xs text-red-400">Out of Range</p>
              <p className="text-xl font-bold text-red-400">{outOfRange.length}</p>
            </div>
          )}
        </div>
      </div>

      {outOfRange.length > 0 && (
        <div className="space-y-1.5">
          {outOfRange.map(l => (
            <div key={l.id} className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <p className="text-sm text-red-300"><strong>{l.unit_name}</strong> {l.period} — {l.temperature}°F (Safe: {l.min_safe}–{l.max_safe}°F) {l.corrective_action ? `· ${l.corrective_action}` : ""}</p>
            </div>
          ))}
        </div>
      )}

      {equipment.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-10 text-center space-y-2">
          <Settings className="w-10 h-10 mx-auto text-muted-foreground/30" />
          <p className="font-semibold text-foreground">No equipment set up</p>
          <p className="text-sm text-muted-foreground">Go to the Equipment Setup tab to add your units.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {equipment.map(eq => {
            const range = { min: eq.min_safe ?? DEFAULT_RANGES[eq.unit_type]?.min ?? 33, max: eq.max_safe ?? DEFAULT_RANGES[eq.unit_type]?.max ?? 41 };
            return (
              <div key={eq.id} className="bg-card border border-border rounded-2xl overflow-hidden">
                {/* Equipment header */}
                <div className="px-4 py-3 bg-muted/30 border-b border-border flex items-center gap-3">
                  <Thermometer className="w-4 h-4 text-primary" />
                  <div>
                    <p className="font-semibold text-sm text-foreground">{eq.name}</p>
                    <p className="text-xs text-muted-foreground">{eq.unit_type} · Safe: {range.min}–{range.max}°F</p>
                  </div>
                </div>

                {/* AM / PM rows */}
                <div className="divide-y divide-border">
                  {["AM", "PM"].map(period => {
                    const existing = getLog(eq.id, period);
                    const inp = getInput(eq.id, period);
                    const checkTime = period === "AM" ? eq.am_time : eq.pm_time;
                    const safe = existing ? existing.is_in_range : (inp.temp ? isSafe(inp.temp, range.min, range.max) : null);

                    return (
                      <div key={period} className="px-4 py-3">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs font-semibold text-muted-foreground w-8">{period}</span>
                          {checkTime && <span className="text-xs text-muted-foreground">{checkTime}</span>}
                          {existing && (
                            safe === false
                              ? <AlertTriangle className="w-3.5 h-3.5 text-red-400 ml-auto" />
                              : <CheckCircle className="w-3.5 h-3.5 text-green-400 ml-auto" />
                          )}
                        </div>

                        {existing ? (
                          /* Already logged — show scrollable history panel */
                          <div className="flex items-center gap-3">
                            <div className="flex-1 bg-muted/50 rounded-xl px-3 py-2 overflow-x-auto">
                              <div className="flex items-center gap-4 min-w-max text-sm">
                                <span className={`font-bold text-base ${safe === false ? "text-red-400" : "text-green-400"}`}>{existing.temperature}°F</span>
                                <span className="text-xs text-muted-foreground">by {existing.logged_by || "—"}</span>
                                {existing.corrective_action && <span className="text-xs text-yellow-400">⚠ {existing.corrective_action}</span>}
                              </div>
                            </div>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive shrink-0" onClick={() => remove.mutate(existing.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                          </div>
                        ) : (
                          /* Input row */
                          <div className="flex items-start gap-2">
                            <div className="flex-1 overflow-x-auto">
                              <div className="flex items-center gap-2 min-w-max">
                                <div className="relative">
                                  <Input
                                    type="number"
                                    step="0.1"
                                    placeholder="°F"
                                    value={inp.temp}
                                    onChange={e => setInput(eq.id, period, "temp", e.target.value)}
                                    className="rounded-xl w-24 text-sm"
                                  />
                                  {inp.temp && (
                                    <span className={`absolute -bottom-4 left-0 text-xs whitespace-nowrap ${isSafe(inp.temp, range.min, range.max) ? "text-green-400" : "text-red-400"}`}>
                                      {isSafe(inp.temp, range.min, range.max) ? "✓ Safe" : "⚠ Out of range"}
                                    </span>
                                  )}
                                </div>
                                <Input
                                  placeholder="Logged by"
                                  value={inp.logged_by}
                                  onChange={e => setInput(eq.id, period, "logged_by", e.target.value)}
                                  className="rounded-xl w-32 text-sm"
                                />
                                {isSafe(inp.temp, range.min, range.max) === false && (
                                  <Input
                                    placeholder="Corrective action"
                                    value={inp.corrective_action}
                                    onChange={e => setInput(eq.id, period, "corrective_action", e.target.value)}
                                    className="rounded-xl w-44 text-sm"
                                  />
                                )}
                              </div>
                            </div>
                            <Button size="sm" className="rounded-xl gap-1 shrink-0 mt-0.5" onClick={() => logTemp(eq, period)} disabled={!inp.temp || save.isPending}>
                              <Save className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Archive Tab ───────────────────────────────────────────────────────────
function ArchiveLogs() {
  const qc = useQueryClient();
  const [expandedDate, setExpandedDate] = useState(null);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["temp-logs-all"],
    queryFn: () => base44.entities.TempLog.list("-date", 1000),
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.TempLog.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["temp-logs-all"] })
  });

  const grouped = {};
  logs.forEach(l => {
    const key = l.date || "Unknown";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(l);
  });
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  if (isLoading) return <div className="h-32 bg-muted rounded-2xl animate-pulse" />;

  if (sortedDates.length === 0) return (
    <div className="bg-card border border-border rounded-2xl p-12 text-center space-y-2">
      <Archive className="w-10 h-10 mx-auto text-muted-foreground/30" />
      <p className="font-semibold text-foreground">No archived logs yet</p>
      <p className="text-sm text-muted-foreground">Logs will appear here once temperatures have been recorded.</p>
    </div>
  );

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{sortedDates.length} days on record · {logs.length} total readings</p>
      {sortedDates.map(date => {
        const dayLogs = grouped[date];
        const alerts = dayLogs.filter(l => l.is_in_range === false);
        const isOpen = expandedDate === date;

        return (
          <div key={date} className="bg-card border border-border rounded-2xl overflow-hidden">
            <button
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/20 transition-colors"
              onClick={() => setExpandedDate(isOpen ? null : date)}
            >
              <div className="flex-1 flex items-center gap-3 text-left">
                <p className="font-semibold text-sm text-foreground">{date}</p>
                <Badge variant="outline" className="text-xs">{dayLogs.length} readings</Badge>
                {alerts.length > 0 && <Badge className="text-xs bg-red-500/10 text-red-400 border-red-500/20">⚠ {alerts.length} alert{alerts.length > 1 ? "s" : ""}</Badge>}
                {alerts.length === 0 && dayLogs.length > 0 && <Badge className="text-xs bg-green-500/10 text-green-400 border-green-500/20">✓ All clear</Badge>}
              </div>
              {isOpen ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
            </button>

            {isOpen && (
              <div className="border-t border-border divide-y divide-border">
                {dayLogs.sort((a, b) => (a.unit_name || "").localeCompare(b.unit_name || "")).map(l => (
                  <div key={l.id} className="flex items-center gap-4 px-4 py-2.5">
                    {l.is_in_range === false
                      ? <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                      : <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{l.unit_name} <span className="text-xs text-muted-foreground">{l.period ? `(${l.period})` : ""}</span></p>
                      <p className="text-xs text-muted-foreground">{l.time}{l.logged_by ? ` · ${l.logged_by}` : ""}{l.corrective_action ? ` · ${l.corrective_action}` : ""}</p>
                    </div>
                    <p className={`font-bold text-sm shrink-0 ${l.is_in_range === false ? "text-red-400" : "text-green-400"}`}>{l.temperature}°F</p>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive shrink-0" onClick={() => remove.mutate(l.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────
export default function TemperatureLogs() {
  return (
    <div className="p-6 md:p-10 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Temperature Logs</h1>
        <p className="text-muted-foreground text-sm mt-1">Daily AM & PM compliance checks for all refrigeration and hot hold equipment</p>
      </div>

      <Tabs defaultValue="daily">
        <TabsList className="rounded-xl">
          <TabsTrigger value="daily" className="rounded-lg">📋 Daily Log</TabsTrigger>
          <TabsTrigger value="equipment" className="rounded-lg">⚙️ Equipment Setup</TabsTrigger>
          <TabsTrigger value="archive" className="rounded-lg">🗄 Archive</TabsTrigger>
        </TabsList>
        <TabsContent value="daily" className="mt-5"><DailyLog /></TabsContent>
        <TabsContent value="equipment" className="mt-5"><EquipmentSetup /></TabsContent>
        <TabsContent value="archive" className="mt-5"><ArchiveLogs /></TabsContent>
      </Tabs>
    </div>
  );
}