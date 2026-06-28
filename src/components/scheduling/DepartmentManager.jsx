/**
 * Department Manager — M5 Dynamic Departments
 * Create/edit/delete departments with custom colors.
 * Used as a sheet within ScheduleBuilder.
 */
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Plus, X, Check, Loader2, Trash2 } from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

const PRESET_COLORS = [
  "#F97316","#38BDF8","#A78BFA","#4ADE80","#F59E0B",
  "#EC4899","#22D3EE","#EF4444","#84CC16","#8B5CF6"
];

export default function DepartmentManager({ locationId = "default", onClose }) {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", color: "#38BDF8", labor_target_pct: "" });

  const { data: departments = [] } = useQuery({
    queryKey: ["departments", locationId],
    queryFn: () => base44.entities.Department.filter({ location_id: locationId, is_active: true }),
    staleTime: 60000,
  });

  const create = useMutation({
    mutationFn: d => base44.entities.Department.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["departments"] }); setAdding(false); setForm({ name: "", color: "#38BDF8", labor_target_pct: "" }); },
  });

  const remove = useMutation({
    mutationFn: id => base44.entities.Department.update(id, { is_active: false }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["departments"] }),
  });

  return (
    <div className="fixed inset-0 z-[450] flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.82)", backdropFilter: "blur(12px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-t-3xl flex flex-col"
        style={{ background: "#060D22", border: "1px solid rgba(0,229,255,0.2)", maxHeight: "88vh", animation: "sbv9-up 0.25s ease" }}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: "rgba(0,229,255,0.3)" }} />
        </div>

        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          <p style={{ fontSize: 16, fontWeight: 700, color: "#E2F0FF", ...F }}>Manage Departments</p>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <X style={{ width: 14, height: 14, color: "rgba(148,185,230,0.5)" }} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-4 py-3 space-y-2">
          {departments.map(dept => (
            <div key={dept.id} className="flex items-center gap-3 px-4 py-3 rounded-2xl"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <div style={{ width: 14, height: 14, borderRadius: "50%", background: dept.color || "#38BDF8", flexShrink: 0 }} />
              <div className="flex-1 min-w-0">
                <p style={{ fontSize: 14, fontWeight: 600, color: "#E2F0FF", ...F }}>{dept.name}</p>
                {dept.labor_target_pct > 0 && (
                  <p style={{ fontSize: 11, color: "rgba(148,185,230,0.45)", ...F }}>Target: {dept.labor_target_pct}% labor</p>
                )}
              </div>
              <button onClick={() => remove.mutate(dept.id)}
                className="w-7 h-7 flex items-center justify-center rounded-lg active:scale-95"
                style={{ color: "rgba(239,68,68,0.5)" }}>
                <Trash2 style={{ width: 13, height: 13 }} />
              </button>
            </div>
          ))}

          {departments.length === 0 && !adding && (
            <p style={{ fontSize: 13, color: "rgba(148,185,230,0.35)", textAlign: "center", paddingTop: 24, ...F }}>
              No departments yet. Add one below.
            </p>
          )}

          {adding && (
            <div className="rounded-2xl p-4 space-y-3"
              style={{ background: "rgba(0,229,255,0.04)", border: "1px solid rgba(0,229,255,0.18)" }}>
              <div>
                <label style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", display: "block", marginBottom: 5, ...F }}>
                  Department Name
                </label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Pastry, Events, Drive-Thru"
                  className="w-full px-4 rounded-xl outline-none text-sm font-medium"
                  style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", height: 44, colorScheme: "dark", ...F }} />
              </div>
              <div>
                <label style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", display: "block", marginBottom: 5, ...F }}>
                  Color
                </label>
                <div className="flex gap-2 flex-wrap">
                  {PRESET_COLORS.map(c => (
                    <button key={c} onClick={() => setForm(f => ({ ...f, color: c }))}
                      style={{ width: 28, height: 28, borderRadius: "50%", background: c, flexShrink: 0,
                        border: form.color === c ? "3px solid #fff" : "2px solid transparent",
                        boxShadow: form.color === c ? `0 0 8px ${c}` : "none" }} />
                  ))}
                </div>
              </div>
              <div>
                <label style={{ fontSize: 10, color: "rgba(148,185,230,0.4)", textTransform: "uppercase", letterSpacing: "0.1em", display: "block", marginBottom: 5, ...F }}>
                  Labor Target % (optional)
                </label>
                <input type="number" value={form.labor_target_pct} onChange={e => setForm(f => ({ ...f, labor_target_pct: e.target.value }))}
                  placeholder="e.g. 28"
                  className="w-full px-4 rounded-xl outline-none text-sm font-medium"
                  style={{ background: "rgba(0,229,255,0.05)", border: "1px solid rgba(0,229,255,0.15)", color: "#E2F0FF", height: 44, colorScheme: "dark", ...F }} />
              </div>
              <div className="flex gap-2">
                <button onClick={() => setAdding(false)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.6)", ...F }}>
                  Cancel
                </button>
                <button
                  onClick={() => create.mutate({ name: form.name, color: form.color, location_id: locationId, is_active: true, labor_target_pct: Number(form.labor_target_pct) || 0 })}
                  disabled={!form.name.trim() || create.isPending}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold disabled:opacity-40 active:scale-95"
                  style={{ background: "linear-gradient(135deg,#1d4ed8,#2563eb)", color: "#fff", ...F }}>
                  {create.isPending ? <Loader2 style={{ width: 14, height: 14, animation: "sbv9-spin 1s linear infinite" }} /> : <Check style={{ width: 14, height: 14 }} />}
                  Save
                </button>
              </div>
            </div>
          )}
        </div>

        {!adding && (
          <div className="px-4 py-4" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
            <button onClick={() => setAdding(true)}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold active:scale-[0.98]"
              style={{ background: "rgba(0,229,255,0.08)", border: "1px solid rgba(0,229,255,0.25)", color: "#00E5FF", fontSize: 14, ...F }}>
              <Plus style={{ width: 15, height: 15 }} /> Add Department
            </button>
          </div>
        )}
      </div>
    </div>
  );
}