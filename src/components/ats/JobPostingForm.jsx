import { useState, useEffect } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Trash2 } from "lucide-react";

const BLANK = { title: "", department: "FOH", employment_type: "Full-Time", status: "Draft", pay_range_min: "", pay_range_max: "", description: "", requirements: "", auto_post_indeed: false, auto_post_linkedin: false };

export default function JobPostingForm({ open, onClose, posting }) {
  const qc = useQueryClient();
  const [form, setForm] = useState(BLANK);

  useEffect(() => {
    setForm(posting ? { ...posting } : BLANK);
  }, [posting, open]);

  const save = useMutation({
    mutationFn: () => posting
      ? base44.entities.JobPosting.update(posting.id, form)
      : base44.entities.JobPosting.create({ ...form, posted_date: new Date().toISOString().slice(0, 10) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["job-postings"] }); onClose(); },
  });

  const del = useMutation({
    mutationFn: () => base44.entities.JobPosting.delete(posting.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["job-postings"] }); onClose(); },
  });

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{posting ? "Edit Job Posting" : "New Job Posting"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div><Label>Job Title</Label><Input value={form.title} onChange={e => set("title", e.target.value)} placeholder="e.g. Line Cook" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Department</Label>
              <Select value={form.department} onValueChange={v => set("department", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["FOH","BOH","Bar","Management","Catering","Other"].map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Type</Label>
              <Select value={form.employment_type} onValueChange={v => set("employment_type", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["Full-Time","Part-Time","Seasonal","On-Call"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Min Pay ($/hr)</Label><Input type="number" value={form.pay_range_min} onChange={e => set("pay_range_min", e.target.value)} /></div>
            <div><Label>Max Pay ($/hr)</Label><Input type="number" value={form.pay_range_max} onChange={e => set("pay_range_max", e.target.value)} /></div>
          </div>
          <div><Label>Status</Label>
            <Select value={form.status} onValueChange={v => set("status", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["Draft","Active","Paused","Closed"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Job Description</Label><Textarea value={form.description} onChange={e => set("description", e.target.value)} rows={4} placeholder="Describe the role..." /></div>
          <div><Label>Requirements</Label><Textarea value={form.requirements} onChange={e => set("requirements", e.target.value)} rows={3} placeholder="List requirements..." /></div>
          <div className="space-y-3 pt-1">
            <p className="text-sm font-medium text-foreground">Auto-Post To</p>
            <div className="flex items-center justify-between"><Label className="font-normal">Indeed</Label><Switch checked={form.auto_post_indeed} onCheckedChange={v => set("auto_post_indeed", v)} /></div>
            <div className="flex items-center justify-between"><Label className="font-normal">LinkedIn</Label><Switch checked={form.auto_post_linkedin} onCheckedChange={v => set("auto_post_linkedin", v)} /></div>
          </div>
          <div className="flex gap-2 pt-2">
            {posting && <Button variant="destructive" size="sm" onClick={() => del.mutate()}><Trash2 className="w-3 h-3" /></Button>}
            <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button className="flex-1" onClick={() => save.mutate()} disabled={!form.title}>{posting ? "Save Changes" : "Create Posting"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}