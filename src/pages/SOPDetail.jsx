import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft, Edit2, Clock, FileText, Users, History, CheckCircle2,
  AlertCircle, UserPlus, Loader2, X, Download, Star, Image, Video,
  Play, Link2, BookOpen, Camera, Upload
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { format } from "date-fns";
import SOPFormDialog from "../components/sop/SOPFormDialog";
import SOPAssignDialog from "../components/sop/SOPAssignDialog";

const RECENT_KEY = "sop_recent_ids";
const FAVS_KEY = "sop_fav_ids";

function getStored(key) {
  try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
}
function addToStored(key, id, max = 6) {
  const arr = [id, ...getStored(key).filter(x => x !== id)].slice(0, max);
  localStorage.setItem(key, JSON.stringify(arr));
}
function toggleStored(key, id) {
  const arr = getStored(key);
  const next = arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id];
  localStorage.setItem(key, JSON.stringify(next));
  return next.includes(id);
}

const CATEGORY_CONFIG = {
  opening:    { emoji: "🌅", color: "bg-amber-500/20 text-amber-300" },
  closing:    { emoji: "🌙", color: "bg-indigo-500/20 text-indigo-300" },
  cleaning:   { emoji: "🧹", color: "bg-cyan-500/20 text-cyan-300" },
  food_safety:{ emoji: "🛡️", color: "bg-red-500/20 text-red-300" },
  service:    { emoji: "🍽️", color: "bg-emerald-500/20 text-emerald-300" },
  equipment:  { emoji: "🔧", color: "bg-orange-500/20 text-orange-300" },
  recipes:    { emoji: "📖", color: "bg-pink-500/20 text-pink-300" },
  hr:         { emoji: "👥", color: "bg-purple-500/20 text-purple-300" },
  emergency:  { emoji: "🚨", color: "bg-red-600/20 text-red-400" },
  other:      { emoji: "📋", color: "bg-muted text-muted-foreground" },
};

export default function SOPDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [tab, setTab] = useState("content");
  const [showEdit, setShowEdit] = useState(false);
  const [showAssign, setShowAssign] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState(null);
  const [isFav, setIsFav] = useState(() => getStored(FAVS_KEY).includes(id));

  const { data: sop, isLoading } = useQuery({
    queryKey: ["sop", id],
    queryFn: () => base44.entities.SOP.filter({ id }),
    select: data => data[0],
  });

  const { data: versions = [] } = useQuery({
    queryKey: ["sop-versions", id],
    queryFn: () => base44.entities.SOPVersion.filter({ sop_id: id }),
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ["sop-assignments", id],
    queryFn: () => base44.entities.SOPAssignment.filter({ sop_id: id }),
  });

  const { data: user } = useQuery({
    queryKey: ["me"],
    queryFn: () => base44.auth.me(),
  });

  // Track recents
  useEffect(() => { if (id) addToStored(RECENT_KEY, id); }, [id]);

  const acknowledge = useMutation({
    mutationFn: async () => {
      const myAssignment = assignments.find(a => a.employee_id === user?.id && a.status !== "completed");
      if (myAssignment) {
        return base44.entities.SOPAssignment.update(myAssignment.id, {
          status: "completed",
          acknowledged_at: new Date().toISOString(),
          completed_at: new Date().toISOString(),
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sop-assignments"] });
      toast.success("SOP acknowledged!");
    },
  });

  const handleFav = () => {
    const next = toggleStored(FAVS_KEY, id);
    setIsFav(next);
    toast.success(next ? "Added to favorites" : "Removed from favorites");
  };

  if (isLoading) return <div className="flex items-center justify-center h-64 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin mr-2" />Loading…</div>;
  if (!sop) return <div className="flex items-center justify-center h-64 text-muted-foreground">SOP not found.</div>;

  const myAssignment = assignments.find(a => a.employee_id === user?.id);
  const completed = assignments.filter(a => a.status === "completed").length;
  const overdue = assignments.filter(a => a.status === "overdue").length;
  const pct = assignments.length > 0 ? Math.round((completed / assignments.length) * 100) : 0;
  const cfg = CATEGORY_CONFIG[sop.category] || CATEGORY_CONFIG.other;

  // Separate file types
  const photoUrls = sop.photo_urls || [];
  const videoUrls = (sop.file_urls || []).filter(u => u.match(/\.(mp4|mov|webm|ogg)$/i));
  const docUrls = (sop.file_urls || []).filter(u => !u.match(/\.(mp4|mov|webm|ogg)$/i));

  const TABS = [
    { id: "content", label: "Procedure" },
    { id: "media", label: `Media${photoUrls.length + videoUrls.length > 0 ? ` (${photoUrls.length + videoUrls.length})` : ""}` },
    { id: "assignments", label: `Assigned${assignments.length > 0 ? ` (${assignments.length})` : ""}` },
    { id: "history", label: "History" },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-card/95 backdrop-blur border-b border-border">
        <div className="px-4 md:px-8 py-3">
          <div className="max-w-4xl mx-auto flex items-center gap-3">
            <Link to="/sops">
              <Button variant="ghost" size="icon" className="rounded-xl shrink-0"><ArrowLeft className="w-4 h-4" /></Button>
            </Link>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                <span className="text-base">{cfg.emoji}</span>
                {sop.code && <span className="text-xs font-mono text-muted-foreground">{sop.code}</span>}
                <span className={`text-xs px-2 py-0.5 rounded font-medium ${cfg.color}`}>{sop.category?.replace("_", " ")}</span>
                {sop.is_location_variant && (
                  <span className="text-xs px-2 py-0.5 rounded bg-blue-500/10 text-blue-300">Location Variant</span>
                )}
              </div>
              <h1 className="font-bold text-base truncate">{sop.title}</h1>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button onClick={handleFav} className={`p-2 rounded-xl transition-colors ${isFav ? "text-amber-400" : "text-muted-foreground hover:text-amber-400 hover:bg-muted"}`}>
                <Star className={`w-4 h-4 ${isFav ? "fill-amber-400" : ""}`} />
              </button>
              <Button variant="outline" size="sm" className="gap-1.5 hidden sm:flex" onClick={() => setShowAssign(true)}>
                <UserPlus className="w-3.5 h-3.5" /> Assign
              </Button>
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShowEdit(true)}>
                <Edit2 className="w-3.5 h-3.5" /> Edit
              </Button>
            </div>
          </div>

          {/* Tabs */}
          <div className="max-w-4xl mx-auto flex gap-1 mt-2 overflow-x-auto pb-0.5">
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`text-xs px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors shrink-0 ${
                  tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-4 md:px-8 py-6 max-w-4xl mx-auto space-y-5">

        {/* Acknowledge banner */}
        {myAssignment && myAssignment.status !== "completed" && sop.requires_acknowledgement && (
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-blue-400 shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold">Action required</p>
              <p className="text-xs text-muted-foreground">You must read and acknowledge this SOP.</p>
            </div>
            <Button size="sm" className="gap-1.5 shrink-0" onClick={() => acknowledge.mutate()} disabled={acknowledge.isPending}>
              {acknowledge.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              Acknowledge
            </Button>
          </div>
        )}

        {/* Meta strip */}
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          {sop.department_name && <span>📂 {sop.department_name}</span>}
          {sop.estimated_minutes && (
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{sop.estimated_minutes} min read</span>
          )}
          <span className="flex items-center gap-1"><FileText className="w-3 h-3" />Version {sop.version || 1}</span>
          {sop.author_name && <span>by {sop.author_name}</span>}
          {sop.last_reviewed_at && <span>Reviewed {format(new Date(sop.last_reviewed_at), "MMM d, yyyy")}</span>}
          {sop.requires_quiz && <span className="text-violet-400">● Quiz required</span>}
        </div>

        {/* ── CONTENT ── */}
        {tab === "content" && (
          <div className="space-y-5">
            <div className="bg-card border border-border rounded-xl p-6 prose prose-sm prose-invert max-w-none [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading">
              <ReactMarkdown>{sop.content || "*No content yet. Click Edit to add procedure steps.*"}</ReactMarkdown>
            </div>

            {/* Preview of first photo if any */}
            {photoUrls.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" /> Photos ({photoUrls.length})
                </p>
                <div className="flex gap-2 flex-wrap">
                  {photoUrls.slice(0, 4).map((url, i) => (
                    <img
                      key={i}
                      src={url}
                      alt={`Photo ${i+1}`}
                      onClick={() => setLightboxUrl(url)}
                      className="h-24 w-24 object-cover rounded-xl border border-border cursor-pointer hover:border-primary/50 hover:opacity-90 transition-all"
                    />
                  ))}
                  {photoUrls.length > 4 && (
                    <button onClick={() => setTab("media")}
                      className="h-24 w-24 border border-dashed border-border rounded-xl flex items-center justify-center text-xs text-muted-foreground hover:border-primary/40">
                      +{photoUrls.length - 4} more
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Docs */}
            {docUrls.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-2">Attachments</p>
                <div className="grid gap-2">
                  {docUrls.map((url, i) => (
                    <a key={i} href={url} target="_blank" rel="noreferrer"
                      className="flex items-center gap-2 bg-muted/30 border border-border rounded-lg px-3 py-2.5 text-sm hover:border-primary/40 transition-colors">
                      <Download className="w-4 h-4 text-muted-foreground shrink-0" />
                      <span className="text-primary truncate">Attachment {i + 1}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Tags */}
            {(sop.tags || []).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {sop.tags.map(t => (
                  <span key={t} className="text-xs bg-muted/40 border border-border rounded px-2 py-0.5 text-muted-foreground">#{t}</span>
                ))}
              </div>
            )}

            {/* Training link */}
            {(sop.linked_training_lesson_ids || []).length > 0 && (
              <div className="bg-violet-500/10 border border-violet-500/20 rounded-xl p-4 flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-violet-400 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-violet-300">Linked Training</p>
                  <p className="text-xs text-muted-foreground">{sop.linked_training_lesson_ids.length} training module{sop.linked_training_lesson_ids.length > 1 ? "s" : ""} linked</p>
                </div>
                <Link to="/training-library">
                  <Button variant="outline" size="sm">View Training</Button>
                </Link>
              </div>
            )}
          </div>
        )}

        {/* ── MEDIA ── */}
        {tab === "media" && (
          <div className="space-y-6">
            {photoUrls.length === 0 && videoUrls.length === 0 ? (
              <div className="text-center py-16 border-2 border-dashed border-border rounded-xl">
                <Image className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
                <p className="text-muted-foreground">No photos or videos yet</p>
                <p className="text-sm text-muted-foreground mt-1">Edit this SOP to add media</p>
                <Button variant="outline" className="mt-4 gap-2" onClick={() => setShowEdit(true)}>
                  <Upload className="w-4 h-4" /> Add Media
                </Button>
              </div>
            ) : (
              <>
                {photoUrls.length > 0 && (
                  <div>
                    <p className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                      <Camera className="w-4 h-4 text-primary" /> Photos ({photoUrls.length})
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {photoUrls.map((url, i) => (
                        <img
                          key={i}
                          src={url}
                          alt={`Photo ${i+1}`}
                          onClick={() => setLightboxUrl(url)}
                          className="aspect-square object-cover rounded-xl border border-border cursor-pointer hover:opacity-90 hover:border-primary/50 transition-all"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {videoUrls.length > 0 && (
                  <div>
                    <p className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                      <Video className="w-4 h-4 text-primary" /> Videos ({videoUrls.length})
                    </p>
                    <div className="space-y-3">
                      {videoUrls.map((url, i) => (
                        <div key={i} className="border border-border rounded-xl overflow-hidden">
                          <video controls className="w-full max-h-64 bg-black" src={url}>
                            Your browser does not support the video tag.
                          </video>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── ASSIGNMENTS ── */}
        {tab === "assignments" && (
          <div className="space-y-4">
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="font-semibold">Team completion</span>
                <span className="text-muted-foreground">{completed}/{assignments.length}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>
              {overdue > 0 && (
                <p className="text-xs text-destructive mt-2 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />{overdue} overdue
                </p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-foreground">{assignments.length} Assignments</p>
              <Button size="sm" className="gap-1.5" onClick={() => setShowAssign(true)}>
                <UserPlus className="w-3.5 h-3.5" /> Assign
              </Button>
            </div>

            {assignments.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-sm">
                No assignments yet.{" "}
                <button onClick={() => setShowAssign(true)} className="text-primary underline">Assign now</button>
              </div>
            ) : (
              <div className="space-y-2">
                {assignments.map(a => (
                  <div key={a.id} className="flex items-center justify-between bg-card border border-border rounded-xl px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold">{a.employee_name}</p>
                      {a.due_date && <p className="text-xs text-muted-foreground">Due {format(new Date(a.due_date), "MMM d")}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      {a.quiz_score != null && (
                        <span className="text-xs text-muted-foreground">Quiz: {a.quiz_score}%</span>
                      )}
                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                        a.status === "completed" ? "bg-emerald-500/20 text-emerald-400" :
                        a.status === "overdue" ? "bg-red-500/20 text-red-400" :
                        a.status === "in_progress" ? "bg-blue-500/20 text-blue-400" :
                        "bg-muted text-muted-foreground"
                      }`}>{a.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── HISTORY ── */}
        {tab === "history" && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-xl px-4 py-3">
              <FileText className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold">Current — v{sop.version || 1}</span>
              <span className="text-xs text-muted-foreground ml-auto">Active</span>
            </div>
            {[...versions].sort((a, b) => b.version - a.version).map(v => (
              <div key={v.id} className="bg-card border border-border rounded-xl px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">v{v.version}</span>
                  <span className="text-xs text-muted-foreground">{v.author_name}</span>
                </div>
                {v.version_notes && <p className="text-xs text-muted-foreground mt-1">{v.version_notes}</p>}
              </div>
            ))}
            {versions.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">No previous versions.</p>
            )}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setLightboxUrl(null)}>
          <button className="absolute top-4 right-4 p-2 bg-white/10 rounded-full hover:bg-white/20">
            <X className="w-5 h-5 text-white" />
          </button>
          <img src={lightboxUrl} alt="Full size" className="max-w-full max-h-full object-contain rounded-xl" onClick={e => e.stopPropagation()} />
        </div>
      )}

      {showEdit && <SOPFormDialog open onOpenChange={setShowEdit} sop={sop} />}
      {showAssign && <SOPAssignDialog open onOpenChange={setShowAssign} sop={sop} />}
    </div>
  );
}