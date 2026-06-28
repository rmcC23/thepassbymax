import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { X, Upload, Loader2 } from "lucide-react";

const CATEGORIES = ["opening","closing","cleaning","food_safety","service","equipment","recipes","hr","emergency","other"];

export default function SOPFormDialog({ open, onOpenChange, sop = null }) {
  const qc = useQueryClient();
  const isEdit = !!sop;

  const [form, setForm] = useState({
    title: sop?.title || "",
    code: sop?.code || "",
    category: sop?.category || "other",
    department_name: sop?.department_name || "",
    content: sop?.content || "",
    tags: (sop?.tags || []).join(", "),
    requires_acknowledgement: sop?.requires_acknowledgement || false,
    requires_quiz: sop?.requires_quiz || false,
    estimated_minutes: sop?.estimated_minutes || "",
    version_notes: "",
    status: sop?.status || "draft",
  });
  const [uploading, setUploading] = useState(false);
  const [fileUrls, setFileUrls] = useState(sop?.file_urls || []);

  const { data: depts = [] } = useQuery({
    queryKey: ["departments"],
    queryFn: () => base44.entities.Department.list(),
  });

  const save = useMutation({
    mutationFn: async (data) => {
      if (isEdit) {
        // Save version snapshot
        await base44.entities.SOPVersion.create({
          sop_id: sop.id,
          version: (sop.version || 1),
          content: sop.content,
          author_name: "Manager",
          version_notes: form.version_notes || "Updated",
          file_urls: sop.file_urls || [],
        });
        return base44.entities.SOP.update(sop.id, { ...data, version: (sop.version || 1) + 1 });
      }
      return base44.entities.SOP.create(data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sops"] });
      toast.success(isEdit ? "SOP updated" : "SOP created");
      onOpenChange(false);
    },
  });

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setFileUrls(prev => [...prev, file_url]);
    setUploading(false);
  }

  function handleSubmit() {
    if (!form.title) return toast.error("Title required");
    save.mutate({
      ...form,
      tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
      estimated_minutes: form.estimated_minutes ? Number(form.estimated_minutes) : undefined,
      file_urls: fileUrls,
    });
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-card z-10">
          <h2 className="font-heading font-bold text-lg">{isEdit ? "Edit SOP" : "New SOP"}</h2>
          <button onClick={() => onOpenChange(false)}><X className="w-5 h-5 text-muted-foreground" /></button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs text-muted-foreground mb-1 block">Title *</label>
              <Input placeholder="e.g. Opening Checklist - FOH" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Code</label>
              <Input placeholder="FOH-001" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Category</label>
              <select className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background text-foreground" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c.replace("_", " ")}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Department</label>
              <Input
                list="dept-list"
                placeholder="FOH, BOH, Bar…"
                value={form.department_name}
                onChange={e => setForm(f => ({ ...f, department_name: e.target.value }))}
              />
              <datalist id="dept-list">
                {depts.map(d => <option key={d.id} value={d.name} />)}
              </datalist>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Est. Minutes</label>
              <Input type="number" placeholder="15" value={form.estimated_minutes} onChange={e => setForm(f => ({ ...f, estimated_minutes: e.target.value }))} />
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Content / Procedure</label>
            <textarea
              className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background text-foreground resize-y focus:outline-none focus:ring-1 focus:ring-ring"
              rows={10}
              placeholder="Write your SOP here. Use markdown: # Heading, **bold**, - list items"
              value={form.content}
              onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
            />
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Tags (comma separated)</label>
            <Input placeholder="cleaning, daily, foh" value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} />
          </div>

          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.requires_acknowledgement} onChange={e => setForm(f => ({ ...f, requires_acknowledgement: e.target.checked }))} className="accent-primary" />
              <span className="text-sm">Requires acknowledgement</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.requires_quiz} onChange={e => setForm(f => ({ ...f, requires_quiz: e.target.checked }))} className="accent-primary" />
              <span className="text-sm">Requires quiz</span>
            </label>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-2 block">Attachments</label>
            <label className="flex items-center gap-2 border border-dashed border-border rounded-xl px-4 py-3 cursor-pointer hover:border-primary/40 transition-colors text-sm text-muted-foreground">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              Upload file or photo
              <input type="file" className="hidden" onChange={handleFile} accept="image/*,.pdf,.doc,.docx" />
            </label>
            {fileUrls.length > 0 && (
              <div className="mt-2 space-y-1">
                {fileUrls.map((url, i) => (
                  <div key={i} className="flex items-center justify-between text-xs bg-muted/40 rounded px-2 py-1">
                    <a href={url} target="_blank" rel="noreferrer" className="text-primary truncate">Attachment {i + 1}</a>
                    <button onClick={() => setFileUrls(prev => prev.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive ml-2">✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {isEdit && (
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Version notes</label>
              <Input placeholder="What changed in this version?" value={form.version_notes} onChange={e => setForm(f => ({ ...f, version_notes: e.target.value }))} />
            </div>
          )}

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Status</label>
            <select className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background text-foreground" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3 p-5 border-t border-border">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={save.isPending} className="gap-2">
            {save.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create SOP"}
          </Button>
        </div>
      </div>
    </div>
  );
}