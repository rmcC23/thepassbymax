import { Clock, FileText, Users, AlertCircle, Star, ChevronRight, Image, Video } from "lucide-react";
import { Link } from "react-router-dom";

const CATEGORY_CONFIG = {
  opening:   { color: "bg-amber-500/20 text-amber-300 border-amber-500/30",  emoji: "🌅" },
  closing:   { color: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30", emoji: "🌙" },
  cleaning:  { color: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",    emoji: "🧹" },
  food_safety: { color: "bg-red-500/20 text-red-300 border-red-500/30",     emoji: "🛡️" },
  service:   { color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30", emoji: "🍽️" },
  equipment: { color: "bg-orange-500/20 text-orange-300 border-orange-500/30", emoji: "🔧" },
  recipes:   { color: "bg-pink-500/20 text-pink-300 border-pink-500/30",    emoji: "📖" },
  hr:        { color: "bg-purple-500/20 text-purple-300 border-purple-500/30", emoji: "👥" },
  emergency: { color: "bg-red-600/20 text-red-400 border-red-600/30",       emoji: "🚨" },
  other:     { color: "bg-muted text-muted-foreground border-border",        emoji: "📋" },
};

export default function SOPCard({ sop, assignments = [], isFav = false, onFavToggle, onOpen }) {
  const sopAssignments = assignments.filter(a => a.sop_id === sop.id);
  const completed = sopAssignments.filter(a => a.status === "completed").length;
  const overdue = sopAssignments.filter(a => a.status === "overdue").length;
  const total = sopAssignments.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : null;

  const cfg = CATEGORY_CONFIG[sop.category] || CATEGORY_CONFIG.other;
  const hasPhotos = sop.photo_urls?.length > 0;
  const hasVideos = sop.file_urls?.some(u => u.includes(".mp4") || u.includes("video"));

  return (
    <Link to={`/sops/${sop.id}`} className="block" onClick={onOpen}>
      <div className="bg-card border border-border rounded-xl p-4 hover:border-primary/40 transition-all hover:shadow-md group h-full flex flex-col">
        {/* Top */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
              <span className="text-base">{cfg.emoji}</span>
              {sop.code && <span className="text-[10px] font-mono text-muted-foreground">{sop.code}</span>}
              <span className={`text-[10px] px-2 py-0.5 rounded border font-medium ${cfg.color}`}>
                {sop.category?.replace("_", " ")}
              </span>
              {sop.is_location_variant && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20">
                  Location
                </span>
              )}
            </div>
            <h3 className="font-semibold text-foreground text-sm leading-snug group-hover:text-primary transition-colors line-clamp-2">
              {sop.title}
            </h3>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onFavToggle && (
              <button
                onClick={e => onFavToggle(sop.id, e)}
                className={`p-1 rounded-lg transition-colors ${isFav ? "text-amber-400" : "text-muted-foreground hover:text-amber-400"}`}
              >
                <Star className={`w-4 h-4 ${isFav ? "fill-amber-400" : ""}`} />
              </button>
            )}
            <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </div>
        </div>

        {/* Meta */}
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground mb-2">
          {sop.department_name && <span>📂 {sop.department_name}</span>}
          {sop.estimated_minutes && (
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{sop.estimated_minutes}m</span>
          )}
          <span className="flex items-center gap-1"><FileText className="w-3 h-3" />v{sop.version || 1}</span>
          {total > 0 && <span className="flex items-center gap-1"><Users className="w-3 h-3" />{total}</span>}
          {hasPhotos && <span className="flex items-center gap-1"><Image className="w-3 h-3" />{sop.photo_urls.length}</span>}
          {hasVideos && <span className="flex items-center gap-1"><Video className="w-3 h-3" /></span>}
        </div>

        {/* Flags */}
        <div className="flex gap-1.5 flex-wrap mt-auto pt-2">
          {sop.requires_acknowledgement && (
            <span className="text-[10px] bg-blue-500/10 text-blue-300 border border-blue-500/20 px-1.5 py-0.5 rounded">Ack</span>
          )}
          {sop.requires_quiz && (
            <span className="text-[10px] bg-violet-500/10 text-violet-300 border border-violet-500/20 px-1.5 py-0.5 rounded">Quiz</span>
          )}
          {overdue > 0 && (
            <span className="text-[10px] bg-destructive/10 text-destructive border border-destructive/20 px-1.5 py-0.5 rounded flex items-center gap-1">
              <AlertCircle className="w-2.5 h-2.5" />{overdue} overdue
            </span>
          )}
          {(sop.tags || []).slice(0, 2).map(t => (
            <span key={t} className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded">#{t}</span>
          ))}
        </div>

        {/* Progress */}
        {pct !== null && (
          <div className="mt-3">
            <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
              <span>Completion</span><span>{completed}/{total}</span>
            </div>
            <div className="h-1 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}