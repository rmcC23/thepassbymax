import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { ChevronRight, CheckCircle2, Circle, Lock, Play, Star, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import LessonModal from "./LessonModal";

const LEARNING_PATHS = {
  FOH: {
    color: "from-blue-500/20 to-blue-600/10",
    border: "border-blue-500/30",
    icon: "🍽️",
    positions: {
      Host: ["Greeting scripts", "Seating flow", "Waitlist management", "Reservation training", "Phone etiquette", "Handling difficult guests"],
      Server: ["Menu knowledge", "Upselling practice", "Allergy protocols", "POS walkthroughs", "Wine/liquor basics", "Steps of service", "Table timing"],
      Bartender: ["Drink recipes", "Pour standards", "Speed workflows", "Bar setup/close", "ID checking"],
      Manager: ["Labor management", "Guest recovery", "Scheduling", "Inventory", "Leadership"],
    }
  },
  BOH: {
    color: "from-orange-500/20 to-orange-600/10",
    border: "border-orange-500/30",
    icon: "👨‍🍳",
    positions: {
      Dishwasher: ["Chemical safety", "Organization", "Machine operation", "Closing duties"],
      "Prep Cook": ["Knife skills", "Recipe execution", "Labeling", "Prep lists"],
      "Line Cook": ["Station setup", "Ticket management", "Cooking standards", "Timing"],
      "Sous / Kitchen Manager": ["Ordering", "Labor", "Food cost", "Coaching staff"],
    }
  }
};

const BADGES = {
  0: null,
  1: { label: "Rookie", icon: "🌱", color: "text-green-400" },
  3: { label: "Rising Star", icon: "⭐", color: "text-yellow-400" },
  6: { label: "Pro", icon: "🔥", color: "text-orange-400" },
  10: { label: "Certified", icon: "🏆", color: "text-primary" },
};

function getBadge(completed) {
  const keys = Object.keys(BADGES).map(Number).sort((a, b) => b - a);
  for (const k of keys) { if (completed >= k && BADGES[k]) return BADGES[k]; }
  return null;
}

export default function TrainingPaths() {
  const [selectedDept, setSelectedDept] = useState("FOH");
  const [selectedPosition, setSelectedPosition] = useState("Server");
  const [activeTopic, setActiveTopic] = useState(null);
  const [myName, setMyName] = useState("");
  const [nameSet, setNameSet] = useState(false);

  const { data: lessons = [] } = useQuery({
    queryKey: ["training-lessons"],
    queryFn: () => base44.entities.TrainingLesson.list("order", 200),
  });

  const { data: progress = [] } = useQuery({
    queryKey: ["training-progress", myName],
    queryFn: () => myName ? base44.entities.TrainingProgress.filter({ employee_name: myName }) : [],
    enabled: !!myName,
  });

  const dept = LEARNING_PATHS[selectedDept];
  const topics = dept?.positions[selectedPosition] || [];
  const completedCount = topics.filter(t => progress.some(p => p.lesson_title === t && p.status === "Completed")).length;
  const badge = getBadge(completedCount);
  const totalPoints = progress.filter(p => p.status === "Completed").reduce((s, p) => s + (p.points_earned || 10), 0);

  if (!nameSet) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="text-5xl">🎓</div>
        <h2 className="font-display text-xl font-bold text-foreground">Who's training today?</h2>
        <p className="text-muted-foreground text-sm">Enter your name to track your progress</p>
        <div className="flex gap-2 mt-2">
          <input
            className="rounded-xl border border-input bg-transparent px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            placeholder="Your name..."
            value={myName}
            onChange={e => setMyName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && myName && setNameSet(true)}
          />
          <Button className="rounded-xl" onClick={() => myName && setNameSet(true)}>Start Training</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 mt-4">
      {/* Header stats */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="bg-card border border-border rounded-xl px-4 py-2 flex items-center gap-2">
          <Zap className="w-4 h-4 text-yellow-400" />
          <span className="text-sm font-semibold text-foreground">{totalPoints} pts</span>
        </div>
        {badge && (
          <div className="bg-card border border-border rounded-xl px-4 py-2 flex items-center gap-2">
            <span>{badge.icon}</span>
            <span className={`text-sm font-semibold ${badge.color}`}>{badge.label}</span>
          </div>
        )}
        <div className="bg-card border border-border rounded-xl px-4 py-2 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-green-400" />
          <span className="text-sm font-medium text-foreground">{completedCount}/{topics.length} lessons</span>
        </div>
        <button onClick={() => setNameSet(false)} className="text-xs text-muted-foreground hover:text-foreground ml-auto">Switch user</button>
      </div>

      {/* Department selector */}
      <div className="flex gap-2">
        {Object.keys(LEARNING_PATHS).map(dept => (
          <button
            key={dept}
            onClick={() => { setSelectedDept(dept); setSelectedPosition(Object.keys(LEARNING_PATHS[dept].positions)[0]); }}
            className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all ${selectedDept === dept ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground hover:text-foreground"}`}
          >
            {LEARNING_PATHS[dept].icon} {dept}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Position list */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Positions</p>
          {Object.keys(dept.positions).map(pos => (
            <button
              key={pos}
              onClick={() => setSelectedPosition(pos)}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium border transition-all flex items-center justify-between gap-2 ${selectedPosition === pos ? "bg-primary/10 border-primary/30 text-primary" : "bg-card border-border text-muted-foreground hover:text-foreground"}`}
            >
              {pos}
              <ChevronRight className="w-3 h-3 shrink-0" />
            </button>
          ))}
        </div>

        {/* Topics / lessons */}
        <div className="md:col-span-3 space-y-2">
          <div className="flex items-center gap-2 mb-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {selectedPosition} Learning Path
            </p>
            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${topics.length ? (completedCount / topics.length) * 100 : 0}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground">{Math.round(topics.length ? (completedCount / topics.length) * 100 : 0)}%</span>
          </div>

          {topics.map((topic, i) => {
            const done = progress.some(p => p.lesson_title === topic && p.status === "Completed");
            const locked = i > 0 && !progress.some(p => p.lesson_title === topics[i - 1] && p.status === "Completed") && !done;
            const lessonDocs = lessons.filter(l => l.topic === topic && l.position === selectedPosition);
            return (
              <div
                key={topic}
                className={`bg-card border rounded-xl p-4 flex items-center gap-4 transition-all ${done ? "border-green-500/30" : locked ? "border-border opacity-60" : "border-border hover:border-primary/30 cursor-pointer"}`}
                onClick={() => !locked && setActiveTopic({ topic, position: selectedPosition, department: selectedDept, lessons: lessonDocs, done })}
              >
                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-sm font-bold ${done ? "bg-green-500/20 text-green-400" : locked ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}>
                  {done ? <CheckCircle2 className="w-5 h-5" /> : locked ? <Lock className="w-4 h-4" /> : <span>{i + 1}</span>}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground">{topic}</p>
                  <p className="text-xs text-muted-foreground">{lessonDocs.length > 0 ? `${lessonDocs.length} lesson${lessonDocs.length > 1 ? "s" : ""}` : "AI-generated lesson"} • 2–5 min</p>
                </div>
                {done ? (
                  <Badge className="bg-green-500/10 text-green-400 border-green-500/20 text-xs">Completed ✓</Badge>
                ) : !locked ? (
                  <Button size="sm" variant="outline" className="rounded-xl gap-1 text-xs">
                    <Play className="w-3 h-3" /> Start
                  </Button>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {activeTopic && (
        <LessonModal
          topic={activeTopic}
          employeeName={myName}
          position={selectedPosition}
          department={selectedDept}
          onClose={() => setActiveTopic(null)}
        />
      )}
    </div>
  );
}