import { useState } from "react";
import { useRole } from "../../hooks/useRole";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Pencil, Check, X, Plus } from "lucide-react";
import { format } from "date-fns";

function calcHours(clockIn, clockOut) {
  if (!clockIn || !clockOut) return 0;
  const [ih, im] = clockIn.split(":").map(Number);
  const [oh, om] = clockOut.split(":").map(Number);
  return Math.max(0, (oh * 60 + om - (ih * 60 + im)) / 60);
}

export default function TimeAttendance() {
  const qc = useQueryClient();
  const { isManager, userName } = useRole();
  const [filterDate, setFilterDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ employee_name: "", role: "", date: format(new Date(), "yyyy-MM-dd"), clock_in: "", clock_out: "", hourly_rate: "", notes: "" });

  const { data: allEntries = [] } = useQuery({
    queryKey: ["time-entries", filterDate],
    queryFn: () => base44.entities.TimeEntry.filter({ date: filterDate }),
  });
  const entries = isManager ? allEntries : allEntries.filter(e => e.employee_name === userName);

  const create = useMutation({
    mutationFn: (data) => base44.entities.TimeEntry.create({ ...data, hours_worked: calcHours(data.clock_in, data.clock_out) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["time-entries"] }); setShowForm(false); setForm({ employee_name: "", role: "", date: filterDate, clock_in: "", clock_out: "", hourly_rate: "", notes: "" }); },
  });

  const update = useMutation({
    mutationFn: ({ id, data }) => base44.entities.TimeEntry.update(id, { ...data, hours_worked: calcHours(data.clock_in, data.clock_out), is_edited: true }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["time-entries"] }); setEditId(null); },
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.TimeEntry.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["time-entries"] }),
  });

  const startEdit = (entry) => {
    setEditId(entry.id);
    setEditData({ employee_name: entry.employee_name, role: entry.role || "", date: entry.date, clock_in: entry.clock_in || "", clock_out: entry.clock_out || "", hourly_rate: entry.hourly_rate || "", notes: entry.notes || "" });
  };

  const totalHours = entries.reduce((a, e) => a + (e.hours_worked || 0), 0);
  const totalCost = entries.reduce((a, e) => a + (e.hours_worked || 0) * (e.hourly_rate || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-muted-foreground">Date:</label>
          <input type="date" className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
        </div>
        {isManager && (
          <Button size="sm" className="gap-1.5 rounded-xl" onClick={() => setShowForm(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Entry
          </Button>
        )}
      </div>

      {/* Totals */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Total Hours</p>
          <p className="text-2xl font-bold">{totalHours.toFixed(2)}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Total Labor Cost</p>
          <p className="text-2xl font-bold">${totalCost.toFixed(2)}</p>
        </div>
      </div>

      {/* Add Form */}
      {showForm && isManager && (
        <div className="bg-muted/50 rounded-xl p-4 border border-border space-y-3">
          <h3 className="font-semibold text-sm">Add Time Entry</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <input className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Employee Name" value={form.employee_name} onChange={e => setForm(f => ({ ...f, employee_name: e.target.value }))} />
            <input className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Role" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} />
            <input type="date" className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            <input type="time" className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Clock In" value={form.clock_in} onChange={e => setForm(f => ({ ...f, clock_in: e.target.value }))} />
            <input type="time" className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Clock Out" value={form.clock_out} onChange={e => setForm(f => ({ ...f, clock_out: e.target.value }))} />
            <input type="number" className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Hourly Rate $" value={form.hourly_rate} onChange={e => setForm(f => ({ ...f, hourly_rate: e.target.value }))} />
          </div>
          <input className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Notes (optional)" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          <div className="flex gap-2 justify-end">
            <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button size="sm" className="rounded-xl" onClick={() => create.mutate({ ...form, hourly_rate: parseFloat(form.hourly_rate) || 0 })} disabled={!form.employee_name || create.isPending}>Save</Button>
          </div>
        </div>
      )}

      {/* Table */}
      {entries.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground text-sm">No time entries for this date.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm min-w-[600px]">
            <thead className="bg-muted/50">
              <tr>
                {["Employee", "Role", "Clock In", "Clock Out", "Hours", "Cost", ""].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-semibold text-muted-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.map(e => (
                <tr key={e.id} className="border-t border-border hover:bg-muted/30 transition-colors">
                  {editId === e.id ? (
                    <>
                      <td className="px-4 py-2"><input className="border border-border rounded px-2 py-1 text-xs w-full bg-background" value={editData.employee_name} onChange={ev => setEditData(d => ({ ...d, employee_name: ev.target.value }))} /></td>
                      <td className="px-4 py-2"><input className="border border-border rounded px-2 py-1 text-xs w-full bg-background" value={editData.role} onChange={ev => setEditData(d => ({ ...d, role: ev.target.value }))} /></td>
                      <td className="px-4 py-2"><input type="time" className="border border-border rounded px-2 py-1 text-xs bg-background" value={editData.clock_in} onChange={ev => setEditData(d => ({ ...d, clock_in: ev.target.value }))} /></td>
                      <td className="px-4 py-2"><input type="time" className="border border-border rounded px-2 py-1 text-xs bg-background" value={editData.clock_out} onChange={ev => setEditData(d => ({ ...d, clock_out: ev.target.value }))} /></td>
                      <td className="px-4 py-2 text-muted-foreground">{calcHours(editData.clock_in, editData.clock_out).toFixed(2)}</td>
                      <td className="px-4 py-2 text-muted-foreground">${(calcHours(editData.clock_in, editData.clock_out) * (editData.hourly_rate || 0)).toFixed(2)}</td>
                      <td className="px-4 py-2">
                        <div className="flex gap-1">
                          <button onClick={() => update.mutate({ id: e.id, data: { ...editData, hourly_rate: parseFloat(editData.hourly_rate) || 0 } })} className="text-green-600 hover:text-green-700"><Check className="w-4 h-4" /></button>
                          <button onClick={() => setEditId(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 font-medium">
                        {e.employee_name}
                        {e.is_edited && <span className="ml-1 text-xs text-amber-500">(edited)</span>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{e.role || "—"}</td>
                      <td className="px-4 py-3">{e.clock_in || "—"}</td>
                      <td className="px-4 py-3">{e.clock_out || "—"}</td>
                      <td className="px-4 py-3">{(e.hours_worked || 0).toFixed(2)}</td>
                      <td className="px-4 py-3">${((e.hours_worked || 0) * (e.hourly_rate || 0)).toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          {isManager && (
                            <>
                              <button onClick={() => startEdit(e)} className="text-muted-foreground hover:text-primary"><Pencil className="w-4 h-4" /></button>
                              <button onClick={() => remove.mutate(e.id)} className="text-muted-foreground hover:text-destructive"><X className="w-4 h-4" /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}