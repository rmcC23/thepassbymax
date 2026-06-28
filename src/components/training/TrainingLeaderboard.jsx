import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Trophy, Star, Zap, Medal } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const BADGES_MAP = [
  { min: 100, label: "Certified Pro", icon: "🏆", color: "text-yellow-400" },
  { min: 60, label: "Rising Star", icon: "⭐", color: "text-yellow-300" },
  { min: 30, label: "On the Rise", icon: "🔥", color: "text-orange-400" },
  { min: 10, label: "Getting Started", icon: "🌱", color: "text-green-400" },
  { min: 0, label: "Rookie", icon: "👶", color: "text-muted-foreground" },
];

function getLevel(points) {
  if (points >= 100) return { level: 5, title: "Certified Pro", icon: "🏆" };
  if (points >= 60) return { level: 4, title: "Expert", icon: "⭐" };
  if (points >= 30) return { level: 3, title: "Skilled", icon: "🔥" };
  if (points >= 10) return { level: 2, title: "Learning", icon: "📚" };
  return { level: 1, title: "Rookie", icon: "🌱" };
}

function getBadge(points) {
  return BADGES_MAP.find(b => points >= b.min) || BADGES_MAP[BADGES_MAP.length - 1];
}

const MEDAL_COLORS = ["text-yellow-400", "text-gray-400", "text-orange-400"];

export default function TrainingLeaderboard() {
  const { data: progress = [], isLoading } = useQuery({
    queryKey: ["training-progress-all"],
    queryFn: () => base44.entities.TrainingProgress.filter({ status: "Completed" }),
  });

  // Aggregate by employee
  const employees = {};
  progress.forEach(p => {
    if (!employees[p.employee_name]) {
      employees[p.employee_name] = { name: p.employee_name, position: p.position, department: p.department, points: 0, lessons: 0 };
    }
    employees[p.employee_name].points += p.points_earned || 10;
    employees[p.employee_name].lessons += 1;
  });

  const sorted = Object.values(employees).sort((a, b) => b.points - a.points);
  const topThree = sorted.slice(0, 3);
  const rest = sorted.slice(3);

  if (isLoading) return <div className="h-32 bg-muted rounded-2xl animate-pulse mt-4" />;

  if (sorted.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 mt-4">
        <Trophy className="w-12 h-12 text-muted-foreground/30" />
        <p className="font-heading font-semibold text-foreground">No completions yet</p>
        <p className="text-sm text-muted-foreground">Complete lessons to earn points and appear here!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 mt-4">
      <div>
        <h2 className="font-display text-lg font-bold text-foreground">🏆 Training Leaderboard</h2>
        <p className="text-muted-foreground text-sm mt-1">Top performers ranked by training points earned</p>
      </div>

      {/* Top 3 podium */}
      {topThree.length >= 1 && (
        <div className="flex items-end justify-center gap-4 py-4">
          {/* 2nd place */}
          {topThree[1] && (
            <div className="flex flex-col items-center gap-2">
              <div className="w-16 h-16 rounded-full bg-gray-400/20 border-2 border-gray-400 flex items-center justify-center text-xl">
                {getLevel(topThree[1].points).icon}
              </div>
              <p className="text-xs font-semibold text-foreground text-center">{topThree[1].name.split(" ")[0]}</p>
              <p className="text-xs text-muted-foreground">{topThree[1].points} pts</p>
              <div className="w-20 h-16 bg-gray-400/10 border border-gray-400/20 rounded-t-xl flex items-center justify-center">
                <Medal className="w-6 h-6 text-gray-400" />
              </div>
            </div>
          )}
          {/* 1st place */}
          <div className="flex flex-col items-center gap-2">
            <div className="text-2xl">👑</div>
            <div className="w-20 h-20 rounded-full bg-yellow-400/20 border-2 border-yellow-400 flex items-center justify-center text-2xl">
              {getLevel(topThree[0].points).icon}
            </div>
            <p className="text-sm font-bold text-foreground text-center">{topThree[0].name.split(" ")[0]}</p>
            <p className="text-xs text-yellow-400 font-semibold">{topThree[0].points} pts</p>
            <div className="w-20 h-24 bg-yellow-400/10 border border-yellow-400/20 rounded-t-xl flex items-center justify-center">
              <Trophy className="w-6 h-6 text-yellow-400" />
            </div>
          </div>
          {/* 3rd place */}
          {topThree[2] && (
            <div className="flex flex-col items-center gap-2">
              <div className="w-16 h-16 rounded-full bg-orange-400/20 border-2 border-orange-400 flex items-center justify-center text-xl">
                {getLevel(topThree[2].points).icon}
              </div>
              <p className="text-xs font-semibold text-foreground text-center">{topThree[2].name.split(" ")[0]}</p>
              <p className="text-xs text-muted-foreground">{topThree[2].points} pts</p>
              <div className="w-20 h-12 bg-orange-400/10 border border-orange-400/20 rounded-t-xl flex items-center justify-center">
                <Medal className="w-5 h-5 text-orange-400" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Full table */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        {sorted.map((emp, i) => {
          const level = getLevel(emp.points);
          const badge = getBadge(emp.points);
          return (
            <div key={emp.name} className={`flex items-center gap-4 px-4 py-3 ${i !== sorted.length - 1 ? "border-b border-border" : ""} ${i < 3 ? "bg-primary/5" : ""}`}>
              <div className={`w-8 text-center font-bold text-sm ${MEDAL_COLORS[i] || "text-muted-foreground"}`}>
                {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
              </div>
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-lg shrink-0">
                {level.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{emp.name}</p>
                <p className="text-xs text-muted-foreground">{emp.position || "Staff"} • {emp.department || "Team"}</p>
              </div>
              <div className="text-right space-y-1">
                <div className="flex items-center gap-1 justify-end">
                  <Zap className="w-3 h-3 text-yellow-400" />
                  <span className="text-sm font-bold text-foreground">{emp.points}</span>
                </div>
                <p className="text-xs text-muted-foreground">{emp.lessons} lessons</p>
              </div>
              <div className="w-24 text-right">
                <span className={`text-xs font-medium ${badge.color}`}>{badge.icon} {badge.label}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Badge legend */}
      <div className="bg-card border border-border rounded-2xl p-4">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Badge Levels</p>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {BADGES_MAP.map(b => (
            <div key={b.label} className="bg-muted/50 rounded-xl p-2 text-center">
              <div className="text-xl mb-1">{b.icon}</div>
              <p className={`text-xs font-semibold ${b.color}`}>{b.label}</p>
              <p className="text-xs text-muted-foreground">{b.min}+ pts</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}