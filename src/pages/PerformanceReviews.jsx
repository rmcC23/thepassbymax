import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Plus, Star, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

const RATINGS = [1, 2, 3, 4, 5];
const WAGE_RECS = ["No Change", "Merit Increase", "Promotion", "PIP", "Termination Recommended"];
const BLANK = { employee_name: "", review_date: format(new Date(), "yyyy-MM-dd"), review_period: "", reviewer_name: "", punctuality: 3, teamwork: 3, quality_of_work: 3, guest_satisfaction: 3, initiative: 3, overall_rating: 3, strengths: "", areas_for_improvement: "", goals: "", wage_recommendation: "No Change", notes: "" };

function StarRating({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {RATINGS.map(r => (
        <button key={r} onClick={() => onChange(r)} className={`w-6 h-6 transition-colors ${r <= value ? "text-amber-400" : "text-muted-foreground/30"}`}>
          <Star className="w-5 h-5 fill-current" />
        </button>
      ))}
    </div>
  );
}

export default function PerformanceReviews() {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const qc = useQueryClient();

  const { data: reviews = [], isLoading } = useQuery({ queryKey: ["perf-reviews"], queryFn: () => base44.entities.PerformanceReview.list("-review_date", 200) });
  const { data: employees = [] } = useQuery({ queryKey: ["employees-reviews"], queryFn: () => base44.entities.Employee.list("full_name", 200) });

  const save = useMutation({
    mutationFn: (d) => editing ? base44.entities.PerformanceReview.update(editing.id, d) : base44.entities.PerformanceReview.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["perf-reviews"] }); setShowForm(false); setEditing(null); setForm(BLANK); toast.success("Review saved!"); }
  });
  const remove = useMutation({ mutationFn: (id) => base44.entities.PerformanceReview.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["perf-reviews"] }) });

  const openEdit = (r) => { setEditing(r); setForm({ ...BLANK, ...r }); setShowForm(true); };

  const FIELDS = [["punctuality", "Punctuality"], ["teamwork", "Teamwork"], ["quality_of_work", "Quality of Work"], ["guest_satisfaction", "Guest Satisfaction"], ["initiative", "Initiative"], ["overall_rating", "Overall Rating"]];

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Performance Reviews</h1>
          <p className="text-muted-foreground text-sm mt-1">Track employee performance and growth</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => { setEditing(null); setForm(BLANK); setShowForm(true); }}><Plus className="w-4 h-4" /> New Review</Button>
      </div>

      {isLoading ? <div className="h-32 bg-muted rounded-2xl animate-pulse" /> : reviews.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <Star className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
          <p className="font-heading font-semibold text-foreground">No reviews yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map(r => (
            <div key={r.id} className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-foreground">{r.employee_name}</h3>
                  <p className="text-xs text-muted-foreground">{r.review_date} {r.reviewer_name ? `· Reviewed by ${r.reviewer_name}` : ""} {r.review_period ? `· ${r.review_period}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex gap-0.5">{RATINGS.map(s => <Star key={s} className={`w-4 h-4 ${s <= r.overall_rating ? "text-amber-400 fill-amber-400" : "text-muted-foreground/20"}`} />)}</div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${r.wage_recommendation === "Promotion" ? "bg-green-100 text-green-700" : r.wage_recommendation === "PIP" || r.wage_recommendation === "Termination Recommended" ? "bg-red-100 text-red-700" : "bg-muted text-muted-foreground"}`}>{r.wage_recommendation}</span>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove.mutate(r.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              </div>
              {r.strengths && <p className="text-xs text-muted-foreground mt-2 border-t border-border pt-2">✓ {r.strengths}</p>}
              {r.areas_for_improvement && <p className="text-xs text-muted-foreground">▲ {r.areas_for_improvement}</p>}
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-xl">{editing ? "Edit Review" : "New Performance Review"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label className="text-xs">Employee Name *</Label>
                <Input list="emp-list" value={form.employee_name} onChange={e => setForm(p => ({ ...p, employee_name: e.target.value }))} className="rounded-xl mt-1" />
                <datalist id="emp-list">{employees.map(e => <option key={e.id} value={e.full_name} />)}</datalist>
              </div>
              <div><Label className="text-xs">Review Date</Label><Input type="date" value={form.review_date} onChange={e => setForm(p => ({ ...p, review_date: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div><Label className="text-xs">Reviewer</Label><Input value={form.reviewer_name} onChange={e => setForm(p => ({ ...p, reviewer_name: e.target.value }))} className="rounded-xl mt-1" /></div>
              <div className="col-span-2"><Label className="text-xs">Review Period</Label><Input placeholder="e.g. Q2 2025, 6-month review" value={form.review_period} onChange={e => setForm(p => ({ ...p, review_period: e.target.value }))} className="rounded-xl mt-1" /></div>
            </div>
            <div className="space-y-2">
              {FIELDS.map(([key, label]) => (
                <div key={key} className="flex items-center justify-between">
                  <Label className="text-xs">{label}</Label>
                  <StarRating value={form[key]} onChange={v => setForm(p => ({ ...p, [key]: v }))} />
                </div>
              ))}
            </div>
            <div><Label className="text-xs">Wage Recommendation</Label>
              <Select value={form.wage_recommendation} onValueChange={v => setForm(p => ({ ...p, wage_recommendation: v }))}>
                <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{WAGE_RECS.map(w => <SelectItem key={w} value={w}>{w}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {[["strengths", "Strengths"], ["areas_for_improvement", "Areas for Improvement"], ["goals", "Goals"]].map(([key, label]) => (
              <div key={key}><Label className="text-xs">{label}</Label><Input value={form[key]} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))} className="rounded-xl mt-1" /></div>
            ))}
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button className="rounded-xl" onClick={() => save.mutate(form)} disabled={!form.employee_name || save.isPending}>Save Review</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}