import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Play, Clock } from "lucide-react";

const VIDEOS = [
  { id: "v1", title: "Getting Started in 5 Minutes", category: "Basics", duration: "4:52", thumb: "🚀", desc: "A complete walkthrough from signup to your first scheduled week." },
  { id: "v2", title: "The Scheduling Grid Deep Dive", category: "Scheduling", duration: "7:14", thumb: "📅", desc: "Adding shifts, managing labor cost, shift templates, and Max AI scheduling." },
  { id: "v3", title: "Managing Your Team", category: "Team", duration: "5:38", thumb: "👥", desc: "Inviting staff, setting roles, bulk upload, and managing permissions." },
  { id: "v4", title: "SOPs: Write, Publish, Assign", category: "SOPs", duration: "6:20", thumb: "📋", desc: "Create your first SOP, add version history, assign to staff with a due date." },
  { id: "v5", title: "Training with Max AI", category: "Training", duration: "8:05", thumb: "🎓", desc: "Building lessons, auto-generating quizzes, and tracking team progress." },
  { id: "v6", title: "Daily Checklists Setup", category: "Checklists", duration: "5:12", thumb: "✅", desc: "Building opening, closing, and line-check templates with photo requirements." },
  { id: "v7", title: "Manager Logbook Best Practices", category: "Operations", duration: "4:30", thumb: "📓", desc: "How to use the logbook for handoffs, incidents, and follow-up tracking." },
  { id: "v8", title: "Food Cost Dashboard Overview", category: "Food Cost", duration: "9:45", thumb: "💰", desc: "Reading cost reports, setting targets, connecting invoices, and tracking waste." },
  { id: "v9", title: "Ask Max: Your AI Restaurant Manager", category: "AI", duration: "6:55", thumb: "🤖", desc: "What Max can do, example prompts, and how to get the best answers." },
];

const CATS = ["All", ...Array.from(new Set(VIDEOS.map(v => v.category)))];

export default function TutorialVideos() {
  const [filter, setFilter] = useState("All");
  const [playing, setPlaying] = useState(null);

  const filtered = filter === "All" ? VIDEOS : VIDEOS.filter(v => v.category === filter);

  return (
    <div className="space-y-5">
      {/* Category filter */}
      <div className="flex gap-2 flex-wrap">
        {CATS.map(cat => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all ${filter === cat ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Videos grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(v => (
          <div key={v.id} className="bg-card border border-border rounded-xl overflow-hidden group hover:border-primary/40 transition-all">
            {/* Thumbnail */}
            <div className="relative bg-muted/50 aspect-video flex items-center justify-center cursor-pointer" onClick={() => setPlaying(v.id)}>
              <span className="text-5xl">{v.thumb}</span>
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
                  <Play className="w-5 h-5 text-white ml-0.5" />
                </div>
              </div>
              <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-0.5 rounded flex items-center gap-1">
                <Clock className="w-3 h-3" /> {v.duration}
              </div>
            </div>
            {/* Info */}
            <div className="p-3">
              <Badge className="text-[10px] mb-1.5 bg-muted border-muted-foreground/20 text-muted-foreground">{v.category}</Badge>
              <h3 className="font-semibold text-sm text-foreground leading-tight mb-1">{v.title}</h3>
              <p className="text-xs text-muted-foreground leading-snug">{v.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Coming soon note */}
      {playing && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPlaying(null)}>
          <div className="bg-card border border-border rounded-2xl p-8 max-w-sm w-full text-center space-y-3" onClick={e => e.stopPropagation()}>
            <div className="text-4xl">🎬</div>
            <h3 className="font-semibold text-foreground">Video Coming Soon</h3>
            <p className="text-sm text-muted-foreground">Tutorial videos are being produced and will be available shortly.</p>
            <button onClick={() => setPlaying(null)} className="text-sm text-primary hover:underline">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}