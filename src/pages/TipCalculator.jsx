import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Plus, Trash2, DollarSign, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

// Federal minimum wage — update as needed; state-level can be added per venue
const FEDERAL_MIN_WAGE = 7.25;
const TIPPED_MIN_WAGE = 2.13; // federal tipped minimum

const METHODS = ["Hours Worked", "Points", "Equal Split", "Custom"];
const SHIFTS = ["Lunch", "Dinner", "Brunch", "Late Night", "Full Day"];
const BLANK_PARTICIPANT = { employee_name: "", role: "", hours: "", points: "", tip_amount: "" };

export default function TipCalculator() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ date: format(new Date(), "yyyy-MM-dd"), shift: "Dinner", total_tips: "", distribution_method: "Hours Worked", participants: [], notes: "" });
  const [newP, setNewP] = useState(BLANK_PARTICIPANT);
  const qc = useQueryClient();

  const { data: pools = [], isLoading } = useQuery({ queryKey: ["tip-pools"], queryFn: () => base44.entities.TipPool.list("-date", 100) });
  const create = useMutation({ mutationFn: (d) => base44.entities.TipPool.create(d), onSuccess: () => { qc.invalidateQueries({ queryKey: ["tip-pools"] }); setShowForm(false); toast.success("Tip pool saved!"); } });
  const remove = useMutation({ mutationFn: (id) => base44.entities.TipPool.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["tip-pools"] }) });

  const addParticipant = () => {
    if (!newP.employee_name) return;
    setForm(p => ({ ...p, participants: [...p.participants, { ...newP }] }));
    setNewP(BLANK_PARTICIPANT);
  };

  const calcTips = () => {
    const total = parseFloat(form.total_tips) || 0;
    const parts = form.participants;
    if (!parts.length || !total) return form.participants;
    if (form.distribution_method === "Equal Split") {
      const each = total / parts.length;
      return parts.map(p => ({ ...p, tip_amount: parseFloat(each.toFixed(2)) }));
    }
    if (form.distribution_method === "Hours Worked") {
      const totalHours = parts.reduce((s, p) => s + (parseFloat(p.hours) || 0), 0);
      return parts.map(p => ({ ...p, tip_amount: totalHours > 0 ? parseFloat(((parseFloat(p.hours) || 0) / totalHours * total).toFixed(2)) : 0 }));
    }
    if (form.distribution_method === "Points") {
      const totalPoints = parts.reduce((s, p) => s + (parseFloat(p.points) || 0), 0);
      return parts.map(p => ({ ...p, tip_amount: totalPoints > 0 ? parseFloat(((parseFloat(p.points) || 0) / totalPoints * total).toFixed(2)) : 0 }));
    }
    return parts;
  };

  const calculated = calcTips();

  // Minimum wage compliance check
  const checkMinWage = (participant, tipAmount) => {
    const hours = parseFloat(participant.hours) || 0;
    const hourlyRate = parseFloat(participant.hourly_rate) || TIPPED_MIN_WAGE;
    if (hours === 0) return null;
    const basePay = hourlyRate * hours;
    const totalEarned = basePay + (parseFloat(tipAmount) || 0);
    const totalHourly = totalEarned / hours;
    const required = FEDERAL_MIN_WAGE * hours;
    return { totalHourly, meetsMinWage: totalEarned >= required, shortfall: Math.max(0, required - totalEarned) };
  };

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Tip Calculator</h1>
          <p className="text-muted-foreground text-sm mt-1">Distribute tips fairly across your team</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => setShowForm(true)}><Plus className="w-4 h-4" /> New Tip Pool</Button>
      </div>

      {/* Live calculator */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-heading font-semibold text-foreground">Quick Calculator</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div><Label className="text-xs">Date</Label><Input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} className="rounded-xl mt-1" /></div>
          <div><Label className="text-xs">Shift</Label>
            <Select value={form.shift} onValueChange={v => setForm(p => ({ ...p, shift: v }))}>
              <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>{SHIFTS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label className="text-xs">Total Tips $</Label><Input type="number" step="0.01" value={form.total_tips} onChange={e => setForm(p => ({ ...p, total_tips: e.target.value }))} className="rounded-xl mt-1" /></div>
          <div className="col-span-2 md:col-span-3"><Label className="text-xs">Distribution Method</Label>
            <Select value={form.distribution_method} onValueChange={v => setForm(p => ({ ...p, distribution_method: v }))}>
              <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>{METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>

        {/* Add participant */}
        <div className="space-y-2">
          <Label className="text-xs font-medium">Team Members</Label>
          <div className="grid grid-cols-5 gap-2">
            <Input placeholder="Name" value={newP.employee_name} onChange={e => setNewP(p => ({ ...p, employee_name: e.target.value }))} className="rounded-xl" />
            <Input placeholder="Role" value={newP.role} onChange={e => setNewP(p => ({ ...p, role: e.target.value }))} className="rounded-xl" />
            <Input placeholder="Base $/hr" type="number" step="0.01" value={newP.hourly_rate} onChange={e => setNewP(p => ({ ...p, hourly_rate: e.target.value }))} className="rounded-xl" />
            {form.distribution_method === "Hours Worked" && <Input placeholder="Hours" type="number" value={newP.hours} onChange={e => setNewP(p => ({ ...p, hours: e.target.value }))} className="rounded-xl" />}
            {form.distribution_method === "Points" && <Input placeholder="Points" type="number" value={newP.points} onChange={e => setNewP(p => ({ ...p, points: e.target.value }))} className="rounded-xl" />}
            {(form.distribution_method === "Custom" || form.distribution_method === "Equal Split") && <div />}
            <Button variant="outline" className="rounded-xl" onClick={addParticipant}>Add</Button>
          </div>
        </div>

        {form.participants.length > 0 && (
          <div className="space-y-3">
            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted">
                  <tr>
                    <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Name</th>
                    <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Role</th>
                    {form.distribution_method === "Hours Worked" && <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">Hours</th>}
                    {form.distribution_method === "Points" && <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">Points</th>}
                    <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">Tips</th>
                    <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">Eff. $/hr</th>
                    <th className="text-center px-3 py-2 text-xs font-medium text-muted-foreground">Min Wage</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {calculated.map((p, i) => {
                    const mw = checkMinWage(p, p.tip_amount);
                    return (
                      <tr key={i} className={`hover:bg-muted/30 ${mw && !mw.meetsMinWage ? "bg-red-950/20" : ""}`}>
                        <td className="px-3 py-2 font-medium">{p.employee_name}</td>
                        <td className="px-3 py-2 text-muted-foreground text-xs">{p.role}</td>
                        {form.distribution_method === "Hours Worked" && <td className="px-3 py-2 text-right text-muted-foreground">{p.hours}</td>}
                        {form.distribution_method === "Points" && <td className="px-3 py-2 text-right text-muted-foreground">{p.points}</td>}
                        <td className="px-3 py-2 text-right font-bold text-foreground">{p.tip_amount > 0 ? `$${p.tip_amount.toFixed(2)}` : "—"}</td>
                        <td className="px-3 py-2 text-right text-xs">{mw ? `$${mw.totalHourly.toFixed(2)}` : "—"}</td>
                        <td className="px-3 py-2 text-center">
                          {mw ? (mw.meetsMinWage
                            ? <CheckCircle2 className="w-4 h-4 text-green-500 mx-auto" />
                            : <div className="flex flex-col items-center"><AlertTriangle className="w-4 h-4 text-red-500 mx-auto" /><span className="text-red-400 text-xs">+${mw.shortfall.toFixed(2)}</span></div>
                          ) : <span className="text-muted-foreground text-xs">—</span>}
                        </td>
                        <td className="px-2"><button onClick={() => setForm(prev => ({ ...prev, participants: prev.participants.filter((_, j) => j !== i) }))} className="text-destructive text-xs">✕</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* Compliance Summary */}
            {(() => {
              const violations = calculated.filter(p => { const mw = checkMinWage(p, p.tip_amount); return mw && !mw.meetsMinWage; });
              if (violations.length === 0) return null;
              const totalShortfall = violations.reduce((s, p) => { const mw = checkMinWage(p, p.tip_amount); return s + (mw ? mw.shortfall : 0); }, 0);
              return (
                <div className="bg-red-950/30 border border-red-500/30 rounded-xl p-3 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-red-400">{violations.length} staff member{violations.length > 1 ? "s" : ""} below minimum wage</p>
                    <p className="text-xs text-red-300/80">Total employer makeup pay required: <strong>${totalShortfall.toFixed(2)}</strong> — You must top up these wages to meet the ${FEDERAL_MIN_WAGE}/hr federal minimum.</p>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        <Button className="rounded-xl w-full gap-2" onClick={() => create.mutate({ ...form, participants: calculated })} disabled={!form.total_tips || form.participants.length === 0 || create.isPending}>
          <DollarSign className="w-4 h-4" /> Save Tip Pool
        </Button>
      </div>

      {/* History */}
      {pools.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-semibold text-foreground">History</h2>
          {pools.map(pool => (
            <div key={pool.id} className="bg-card border border-border rounded-xl px-4 py-3 flex items-center justify-between">
              <div>
                <p className="font-medium text-sm text-foreground">{pool.date} — {pool.shift}</p>
                <p className="text-xs text-muted-foreground">{pool.distribution_method} · {(pool.participants || []).length} staff</p>
              </div>
              <div className="flex items-center gap-3">
                <p className="font-bold text-foreground">${(parseFloat(pool.total_tips) || 0).toFixed(2)}</p>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove.mutate(pool.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}