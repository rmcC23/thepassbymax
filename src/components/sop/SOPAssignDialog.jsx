import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";

export default function SOPAssignDialog({ open, onOpenChange, sop }) {
  const qc = useQueryClient();
  const [selectedIds, setSelectedIds] = useState([]);
  const [dueDate, setDueDate] = useState("");
  const [search, setSearch] = useState("");

  const { data: employees = [] } = useQuery({
    queryKey: ["employees-active"],
    queryFn: () => base44.entities.Employee.filter({ status: "active" }),
  });

  const filtered = employees.filter(e => {
    const name = `${e.first_name} ${e.last_name}`.toLowerCase();
    return !search || name.includes(search.toLowerCase());
  });

  const assign = useMutation({
    mutationFn: async () => {
      const creates = selectedIds.map(empId => {
        const emp = employees.find(e => e.id === empId);
        return base44.entities.SOPAssignment.create({
          sop_id: sop.id,
          sop_title: sop.title,
          employee_id: empId,
          employee_name: emp ? `${emp.first_name} ${emp.last_name}` : "",
          due_date: dueDate || undefined,
          status: "pending",
        });
      });
      return Promise.all(creates);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sop-assignments"] });
      toast.success(`Assigned to ${selectedIds.length} employee${selectedIds.length > 1 ? "s" : ""}`);
      onOpenChange(false);
    },
  });

  function toggle(id) {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-md max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div>
            <h2 className="font-semibold">Assign SOP</h2>
            <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[260px]">{sop.title}</p>
          </div>
          <button onClick={() => onOpenChange(false)}><X className="w-5 h-5 text-muted-foreground" /></button>
        </div>

        <div className="p-4 border-b border-border">
          <Input placeholder="Search employees…" value={search} onChange={e => setSearch(e.target.value)} />
          <div className="mt-3">
            <label className="text-xs text-muted-foreground mb-1 block">Due date (optional)</label>
            <Input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filtered.map(emp => {
            const name = `${emp.first_name} ${emp.last_name}`;
            const selected = selectedIds.includes(emp.id);
            return (
              <button key={emp.id} onClick={() => toggle(emp.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors border ${
                  selected ? "bg-primary/10 border-primary/40" : "border-border hover:bg-muted/30"
                }`}>
                <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${selected ? "bg-primary border-primary" : "border-border"}`}>
                  {selected && <span className="text-white text-xs">✓</span>}
                </div>
                <div>
                  <p className="text-sm font-medium">{name}</p>
                  {emp.role && <p className="text-xs text-muted-foreground capitalize">{emp.role.replace("_", " ")}</p>}
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-border flex justify-between items-center">
          <span className="text-sm text-muted-foreground">{selectedIds.length} selected</span>
          <Button onClick={() => assign.mutate()} disabled={selectedIds.length === 0 || assign.isPending} className="gap-2">
            {assign.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            Assign
          </Button>
        </div>
      </div>
    </div>
  );
}