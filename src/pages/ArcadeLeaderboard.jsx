import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getLevelInfo, LEVELS } from "@/lib/arcadeData";
import { Trophy, Flame, Zap, ArrowLeft, Medal } from "lucide-react";

function RankBadge({ rank }) {
  if (rank === 1) return <span className="text-xl">🥇</span>;
  if (rank === 2) return <span className="text-xl">🥈</span>;
  if (rank === 3) return <span className="text-xl">🥉</span>;
  return (
    <span className="w-7 h-7 flex items-center justify-center rounded-full text-xs font-bold"
      style={{ background: "rgba(56,189,248,0.1)", color: "rgba(148,185,230,0.5)" }}>
      {rank}
    </span>
  );
}

function LevelPip({ level }) {
  const info = LEVELS.find(l => l.level === level) || LEVELS[0];
  return (
    <span className="text-xs font-bold px-2 py-0.5 rounded-full"
      style={{ background: `${info.color}18`, color: info.color, border: `1px solid ${info.color}30` }}>
      Lv.{level}
    </span>
  );
}

export default function ArcadeLeaderboard() {
  const [myId, setMyId] = useState(null);

  useEffect(() => {
    base44.auth.me().then(u => setMyId(u?.id)).catch(() => {});
  }, []);

  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ["arcade-leaderboard"],
    queryFn: () => base44.entities.ArcadeProfile.list("-xp", 50),
    staleTime: 2 * 60 * 1000,
  });

  const myRank = profiles.findIndex(p => p.user_id === myId) + 1;
  const myProfile = profiles.find(p => p.user_id === myId);

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link to="/max-arcade" className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
          style={{ background: "rgba(56,189,248,0.1)", color: "#38BDF8" }}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold" style={{ color: "#E2F0FF" }}>Leaderboard</h1>
          <p className="text-xs" style={{ color: "rgba(148,185,230,0.5)" }}>Live rankings — updated in real time</p>
        </div>
        <Trophy className="w-6 h-6 ml-auto" style={{ color: "#FACC15" }} />
      </div>

      {/* My rank banner */}
      {myProfile && myRank > 0 && (
        <div className="rounded-2xl p-4 mb-5 flex items-center gap-4"
          style={{ background: "linear-gradient(135deg, rgba(0,229,255,0.1), rgba(56,189,248,0.06))", border: "1px solid rgba(0,229,255,0.2)" }}>
          <div className="text-2xl"><RankBadge rank={myRank} /></div>
          <div className="flex-1">
            <p className="text-xs uppercase tracking-widest mb-0.5" style={{ color: "rgba(0,229,255,0.6)" }}>Your Ranking</p>
            <p className="font-bold" style={{ color: "#E2F0FF" }}>#{myRank} of {profiles.length}</p>
          </div>
          <div className="text-right">
            <p className="text-xs" style={{ color: "rgba(148,185,230,0.5)" }}>Your XP</p>
            <p className="font-bold" style={{ color: "#00E5FF" }}>{(myProfile.xp || 0).toLocaleString()}</p>
          </div>
        </div>
      )}

      {/* Column headers */}
      <div className="grid grid-cols-12 text-[10px] uppercase tracking-widest mb-2 px-3"
        style={{ color: "rgba(148,185,230,0.35)" }}>
        <div className="col-span-1">#</div>
        <div className="col-span-5">Employee</div>
        <div className="col-span-2 text-center">Level</div>
        <div className="col-span-2 text-center">XP</div>
        <div className="col-span-2 text-center">Streak</div>
      </div>

      {/* Rows */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-14 rounded-xl animate-pulse" style={{ background: "rgba(56,189,248,0.05)" }} />
          ))}
        </div>
      ) : profiles.length === 0 ? (
        <div className="text-center py-16" style={{ color: "rgba(148,185,230,0.4)" }}>
          <Medal className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No rankings yet — start playing to appear here!</p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {profiles.map((p, i) => {
            const rank = i + 1;
            const isMe = p.user_id === myId;
            const levelInfo = getLevelInfo(p.xp || 0);
            const initials = (p.user_name || "?").split(" ").map(n => n[0]).join("").slice(0, 2);
            const avatarColors = ["#38BDF8", "#4ADE80", "#FACC15", "#A78BFA", "#FF4D7A", "#00E5FF", "#F97316", "#C084FC"];
            const color = avatarColors[i % avatarColors.length];

            return (
              <div
                key={p.id}
                className="grid grid-cols-12 items-center px-3 py-3 rounded-xl transition-all"
                style={{
                  background: isMe
                    ? "linear-gradient(135deg, rgba(0,229,255,0.12), rgba(56,189,248,0.07))"
                    : rank <= 3
                      ? "rgba(250,204,21,0.04)"
                      : "rgba(255,255,255,0.03)",
                  border: isMe
                    ? "1px solid rgba(0,229,255,0.25)"
                    : rank <= 3
                      ? "1px solid rgba(250,204,21,0.12)"
                      : "1px solid rgba(56,189,248,0.06)",
                }}
              >
                {/* Rank */}
                <div className="col-span-1 flex items-center">
                  <RankBadge rank={rank} />
                </div>

                {/* Name */}
                <div className="col-span-5 flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                    style={{ background: `${color}25`, color }}>
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: isMe ? "#00E5FF" : "#E2F0FF" }}>
                      {p.user_name || "Unknown"}
                      {isMe && <span className="ml-1 text-[9px]" style={{ color: "rgba(0,229,255,0.5)" }}>(you)</span>}
                    </p>
                    <p className="text-[9px] truncate" style={{ color: "rgba(148,185,230,0.4)" }}>
                      {levelInfo.current.title}
                    </p>
                  </div>
                </div>

                {/* Level */}
                <div className="col-span-2 flex justify-center">
                  <LevelPip level={levelInfo.current.level} />
                </div>

                {/* XP */}
                <div className="col-span-2 text-center">
                  <div className="flex items-center justify-center gap-0.5">
                    <Zap className="w-2.5 h-2.5" style={{ color: "#FACC15" }} />
                    <span className="text-xs font-bold" style={{ color: "#FACC15" }}>
                      {(p.xp || 0) >= 1000 ? `${((p.xp || 0) / 1000).toFixed(1)}k` : (p.xp || 0)}
                    </span>
                  </div>
                </div>

                {/* Streak */}
                <div className="col-span-2 text-center">
                  <div className="flex items-center justify-center gap-0.5">
                    <Flame className="w-2.5 h-2.5" style={{ color: (p.streak || 0) > 0 ? "#FF4D7A" : "rgba(148,185,230,0.2)" }} />
                    <span className="text-xs font-semibold" style={{ color: (p.streak || 0) > 0 ? "#FF4D7A" : "rgba(148,185,230,0.3)" }}>
                      {p.streak || 0}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}