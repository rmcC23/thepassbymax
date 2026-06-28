import { useState } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const BLANK = { first_name: "", last_name: "", email: "", phone: "", job_title: "", job_posting_id: "", source: "Other", stage: "New", notes: "", applied_date: new Date().toISOString().slice(0, 10) };

export default function ApplicantForm({ open, onClose, postings }) {
  const qc = useQueryClient();
  const [form, setForm] = useState(BLANK);
  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const save = useMutation({
    mutationFn: () => base44.entities.Applicant.create(form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["applicants"] }); onClose(); setForm(BLANK); },
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Add Applicant</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>First Name</Label><Input value={form.first_name} onChange={e => set("first_name", e.target.value)} /></div>
            <div><Label>Last Name</Label><Input value={form.last_name} onChange={e => set("last_name", e.target.value)} /></div>
          </div>
          <div><Label>Email</Label><Input type="email" value={form.email} onChange={e => set("email", e.target.value)} /></div>
          <div><Label>Phone</Label><Input value={form.phone} onChange={e => set("phone", e.target.value)} /></div>
          <div><Label>Job Title / Position</Label><Input value={form.job_title} onChange={e => set("job_title", e.target.value)} /></div>
          <div><Label>Linked Posting (optional)</Label>
            <Select value={form.job_posting_id} onValueChange={v => set("job_posting_id", v)}>
              <SelectTrigger><SelectValue placeholder="Select posting..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>None</SelectItem>
                {postings.map(p => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Source</Label>
              <Select value={form.source} onValueChange={v => set("source", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["Indeed","LinkedIn","Walk-In","Referral","Website","Other"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Stage</Label>
              <Select value={form.stage} onValueChange={v => set("stage", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["New","Reviewing","Phone Screen","Interview","Offer","Hired","Rejected"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div><Label>Notes</Label><Textarea value={form.notes} onChange={e => set("notes", e.target.value)} rows={3} /></div>
          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button className="flex-1" onClick={() => save.mutate()} disabled={!form.first_name || !form.email}>Add Applicant</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}