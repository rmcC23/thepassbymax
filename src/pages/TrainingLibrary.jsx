import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Plus, BookOpen, Pencil, Trash2, FileText, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const CATEGORIES = ["SOP", "Food Safety", "Service Standards", "Bar Training", "Kitchen Training", "HR Policy", "Emergency Procedures", "Other"];
const DEPARTMENTS = ["FOH", "BOH", "Bar", "Management", "All"];
const CAT_COLORS = { SOP: "bg-blue-100 text-blue-700", "Food Safety": "bg-green-100 text-green-700", "Service Standards": "bg-purple-100 text-purple-700", "Bar Training": "bg-amber-100 text-amber-700", "Kitchen Training": "bg-red-100 text-red-700", "HR Policy": "bg-gray-100 text-gray-700" };

const BLANK = { title: "", category: "SOP", department: "All", content: "", file_url: "", version: "1.0", is_required: false, tags: [] };

export default function TrainingLibrary() {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [viewing, setViewing] = useState(null);
  const [search, setSearch] = useState("");
  const [filterDept, setFilterDept] = useState("All");
  const [uploading, setUploading] = useState(false);
  const qc = useQueryClient();

  const { data: docs = [], isLoading } = useQuery({ queryKey: ["training-docs"], queryFn: () => base44.entities.TrainingDoc.list("title", 500) });
  const save = useMutation({
    mutationFn: (d) => editing ? base44.entities.TrainingDoc.update(editing.id, d) : base44.entities.TrainingDoc.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["training-docs"] }); setShowForm(false); setEditing(null); setForm(BLANK); toast.success("Saved!"); }
  });
  const remove = useMutation({ mutationFn: (id) => base44.entities.TrainingDoc.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["training-docs"] }) });

  const openEdit = (d) => { setEditing(d); setForm({ ...BLANK, ...d }); setShowForm(true); };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setForm(p => ({ ...p, file_url }));
    setUploading(false);
    toast.success("File uploaded!");
  };

  const filtered = docs.filter(d => {
    const matchSearch = d.title?.toLowerCase().includes(search.toLowerCase()) || d.category?.toLowerCase().includes(search.toLowerCase());
    const matchDept = filterDept === "All" || d.department === filterDept || d.department === "All";
    return matchSearch && matchDept;
  });

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Training Library</h1>
          <p className="text-muted-foreground text-sm mt-1">SOPs, training guides & policies for your team</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => { setEditing(null); setForm(BLANK); setShowForm(true); }}><Plus className="w-4 h-4" /> Add Document</Button>
      </div>

      <div className="flex gap-3">
        <Input placeholder="Search documents..." value={search} onChange={e => setSearch(e.target.value)} className="rounded-xl max-w-xs" />
        <Select value={filterDept} onValueChange={setFilterDept}>
          <SelectTrigger className="w-36 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="All">All Depts</SelectItem>{DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      {isLoading ? <div className="h-32 bg-muted rounded-2xl animate-pulse" /> : filtered.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <BookOpen className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
          <p className="font-heading font-semibold text-foreground">{docs.length === 0 ? "No documents yet" : "No results"}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map(doc => (
            <div key={doc.id} className="bg-card border border-border rounded-2xl p-4 flex gap-3">
              <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button onClick={() => setViewing(doc)} className="font-semibold text-sm text-foreground hover:text-primary transition-colors text-left">{doc.title}</button>
                    <div className="flex gap-1 mt-1 flex-wrap">
                      <Badge className={`text-xs ${CAT_COLORS[doc.category] || "bg-muted"}`}>{doc.category}</Badge>
                      <Badge variant="outline" className="text-xs">{doc.department}</Badge>
                      {doc.is_required && <Badge className="text-xs bg-red-100 text-red-700">Required</Badge>}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openEdit(doc)}><Pencil className="w-3 h-3" /></Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => remove.mutate(doc.id)}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                </div>
                {doc.content && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{doc.content}</p>}
                {doc.file_url && <a href={doc.file_url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline mt-1 block">📎 Attached file</a>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View dialog */}
      <Dialog open={!!viewing} onOpenChange={() => setViewing(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{viewing?.title}</DialogTitle>
            <div className="flex gap-1 mt-1"><Badge className={`text-xs ${CAT_COLORS[viewing?.category] || "bg-muted"}`}>{viewing?.category}</Badge><Badge variant="outline" className="text-xs">{viewing?.department}</Badge></div>
          </DialogHeader>
          {viewing?.content && <pre className="bg-muted rounded-xl p-4 text-sm text-foreground whitespace-pre-wrap font-body leading-relaxed">{viewing.content}</pre>}
          {viewing?.file_url && <a href={viewing.file_url} target="_blank" rel="noreferrer"><Button variant="outline" className="w-full rounded-xl gap-2"><FileText className="w-4 h-4" /> View Attached File</Button></a>}
        </DialogContent>
      </Dialog>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-xl">{editing ? "Edit Document" : "Add Document"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-xs">Title *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className="rounded-xl mt-1" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Category</Label>
                <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Department</Label>
                <Select value={form.department} onValueChange={v => setForm(p => ({ ...p, department: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-xs">Content</Label>
              <textarea value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} className="w-full mt-1 rounded-xl border border-input bg-transparent px-3 py-2 text-sm resize-none h-32 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" placeholder="Paste your SOP or training content here..." />
            </div>
            <div>
              <Label className="text-xs">Attach File</Label>
              <label className="cursor-pointer mt-1 flex items-center gap-2 border border-border rounded-xl px-3 py-2 hover:bg-muted/50 transition-colors text-sm text-muted-foreground">
                <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading} />
                <Upload className="w-4 h-4" /> {uploading ? "Uploading..." : form.file_url ? "Replace file" : "Upload PDF, image, etc."}
              </label>
              {form.file_url && <p className="text-xs text-primary mt-1">File attached</p>}
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="required" checked={form.is_required} onChange={e => setForm(p => ({ ...p, is_required: e.target.checked }))} className="rounded" />
              <Label htmlFor="required" className="text-xs">Mark as required reading</Label>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button className="rounded-xl" onClick={() => save.mutate(form)} disabled={!form.title || save.isPending}>Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}