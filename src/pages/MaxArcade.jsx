import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { getLevelInfo, getTodayQuestion, LEVELS } from "@/lib/arcadeData";
import { Zap, Flame, Trophy, CheckCircle, XCircle, Sparkles, ChevronRight } from "lucide-react";
import ArcadeAvatarUnlock from "@/components/arcade/ArcadeAvatarUnlock";
import SpinWheel from "@/components/arcade/SpinWheel";

// ── XP Progress Bar ───────────────────────────────────────────
function XPProgressBar({ xp }) {
  const { current, next, progress } = getLevelInfo(xp);
  return (
    <div className="rounded-2xl p-4 space-y-3"
      style={{ background: "linear-gradient(135deg, rgba(0,229,255,0.08), rgba(56,189,248,0.04))", border: "1px solid rgba(0,229,255,0.15)" }}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-widest" style={{ color: "rgba(0,229,255,0.6)" }}>Current Level</p>
          <p className="text-lg font-bold" style={{ color: current.color }}>{current.title}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-widest" style={{ color: "rgba(148,185,230,0.4)" }}>Total XP</p>
          <div className="flex items-center gap-1 justify-end">
            <Zap className="w-4 h-4" style={{ color: "#FACC15" }} />
            <span className="text-xl font-bold" style={{ color: "#FACC15" }}>{xp.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Bar */}
      <div>
        <div className="flex justify-between text-[10px] mb-1.5" style={{ color: "rgba(148,185,230,0.4)" }}>
          <span>Lv.{current.level}</span>
          {next ? <span>{next.minXP - xp} XP to {next.title}</span> : <span>MAX LEVEL 🏆</span>}
          {next && <span>Lv.{next.level}</span>}
        </div>
        <div className="h-3 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.05)" }}>
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${progress}%`,
              background: `linear-gradient(90deg, ${current.color}, ${next?.color || current.color})`,
              boxShadow: `0 0 8px ${current.color}80`,
            }}
          />
        </div>
        <p className="text-right text-[10px] mt-1" style={{ color: "rgba(148,185,230,0.3)" }}>{progress}%</p>
      </div>
    </div>
  );
}

// ── Daily Challenge Card ──────────────────────────────────────
function DailyChallenge({ profile, onAnswer }) {
  const today = format(new Date(), "yyyy-MM-dd");
  const question = getTodayQuestion();
  const alreadyAnswered = profile?.last_played_date === today;

  // Check if user already answered today via ArcadeAnswer entity
  const { data: todayAnswer } = useQuery({
    queryKey: ["arcade-answer-today", profile?.user_id, today],
    queryFn: () => base44.entities.ArcadeAnswer.filter({ user_id: profile.user_id, challenge_date: today }),
    enabled: !!profile?.user_id,
    staleTime: 5 * 60 * 1000,
    select: (d) => d[0] || null,
  });

  const [selected, setSelected] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // { correct, xpEarned }

  // If already answered, show result state
  useEffect(() => {
    if (todayAnswer) {
      setSelected(todayAnswer.selected_index);
      setResult({ correct: todayAnswer.is_correct, xpEarned: todayAnswer.xp_earned });
    }
  }, [todayAnswer]);

  async function handleSubmit() {
    if (selected === null || submitting || result) return;
    setSubmitting(true);
    const isCorrect = selected === question.correct_index;
    const xpEarned = isCorrect ? (question.xp_reward || 50) : 10; // 10 XP for participation

    await base44.entities.ArcadeAnswer.create({
      user_id: profile.user_id,
      challenge_date: today,
      selected_index: selected,
      is_correct: isCorrect,
      xp_earned: xpEarned,
    });

    // Update profile
    const newXP = (profile.xp || 0) + xpEarned;
    const newCorrect = (profile.total_correct || 0) + (isCorrect ? 1 : 0);
    const newPlayed = (profile.total_played || 0) + 1;

    // Streak logic
    const yesterday = format(new Date(Date.now() - 86400000), "yyyy-MM-dd");
    const newStreak = profile.last_played_date === yesterday ? (profile.streak || 0) + 1 : 1;
    const newLongest = Math.max(profile.longest_streak || 0, newStreak);

    await base44.entities.ArcadeProfile.update(profile.id, {
      xp: newXP,
      total_correct: newCorrect,
      total_played: newPlayed,
      last_played_date: today,
      streak: newStreak,
      longest_streak: newLongest,
    });

    setResult({ correct: isCorrect, xpEarned });
    setSubmitting(false);
    onAnswer(newXP, newStreak);
  }

  const answered = !!result;
  const choiceColors = ["#38BDF8", "#4ADE80", "#FACC15", "#A78BFA"];

  return (
    <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(56,189,248,0.15)" }}>
      {/* Header */}
      <div className="px-5 py-4" style={{ background: "linear-gradient(135deg, rgba(0,229,255,0.12), rgba(250,204,21,0.06))" }}>
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4" style={{ color: "#FACC15" }} />
          <span className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: "#FACC15" }}>
            Max's Mystery Shift
          </span>
          <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full font-semibold"
            style={{ background: "rgba(250,204,21,0.12)", color: "#FACC15", border: "1px solid rgba(250,204,21,0.2)" }}>
            Daily Challenge
          </span>
        </div>
        <p className="text-base font-bold leading-snug" style={{ color: "#E2F0FF" }}>
          {question.question}
        </p>
        <p className="text-[10px] mt-1" style={{ color: "rgba(148,185,230,0.4)" }}>{question.category}</p>
      </div>

      {/* Choices */}
      <div className="p-4 space-y-2.5" style={{ background: "rgba(255,255,255,0.02)" }}>
        {question.choices.map((choice, i) => {
          const color = choiceColors[i % choiceColors.length];
          const isSelected = selected === i;
          const isCorrect = i === question.correct_index;
          const showCorrect = answered && isCorrect;
          const showWrong = answered && isSelected && !isCorrect;

          return (
            <button
              key={i}
              disabled={answered}
              onClick={() => !answered && setSelected(i)}
              className="w-full text-left px-4 py-3 rounded-xl transition-all flex items-center gap-3"
              style={{
                background: showCorrect
                  ? "rgba(74,222,128,0.15)"
                  : showWrong
                    ? "rgba(255,77,122,0.12)"
                    : isSelected
                      ? `${color}18`
                      : "rgba(255,255,255,0.03)",
                border: showCorrect
                  ? "1px solid rgba(74,222,128,0.4)"
                  : showWrong
                    ? "1px solid rgba(255,77,122,0.35)"
                    : isSelected
                      ? `1px solid ${color}50`
                      : "1px solid rgba(56,189,248,0.07)",
                transform: isSelected && !answered ? "scale(1.01)" : "scale(1)",
              }}
            >
              {/* Letter badge */}
              <span className="w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0"
                style={{
                  background: showCorrect ? "rgba(74,222,128,0.2)" : showWrong ? "rgba(255,77,122,0.15)" : `${color}20`,
                  color: showCorrect ? "#4ADE80" : showWrong ? "#FF4D7A" : color,
                }}>
                {String.fromCharCode(65 + i)}
              </span>
              <span className="text-sm flex-1" style={{ color: showCorrect ? "#4ADE80" : showWrong ? "#FF4D7A" : "#E2F0FF" }}>
                {choice}
              </span>
              {showCorrect && <CheckCircle className="w-4 h-4 shrink-0" style={{ color: "#4ADE80" }} />}
              {showWrong && <XCircle className="w-4 h-4 shrink-0" style={{ color: "#FF4D7A" }} />}
            </button>
          );
        })}

        {/* Submit / Result */}
        {!answered ? (
          <button
            onClick={handleSubmit}
            disabled={selected === null || submitting}
            className="w-full py-3.5 rounded-xl font-bold text-sm mt-1 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40"
            style={{ background: "linear-gradient(135deg, #00E5FF, #38BDF8)", color: "#0a0f1e", boxShadow: "0 0 16px rgba(0,229,255,0.2)" }}
          >
            {submitting ? "Submitting…" : "Lock In Answer"}
          </button>
        ) : (
          <div className="mt-2 p-3 rounded-xl" style={{ background: result.correct ? "rgba(74,222,128,0.08)" : "rgba(56,189,248,0.06)", border: `1px solid ${result.correct ? "rgba(74,222,128,0.2)" : "rgba(56,189,248,0.15)"}` }}>
            <div className="flex items-center gap-2 mb-1">
              {result.correct
                ? <CheckCircle className="w-4 h-4" style={{ color: "#4ADE80" }} />
                : <XCircle className="w-4 h-4" style={{ color: "#FF4D7A" }} />}
              <span className="font-bold text-sm" style={{ color: result.correct ? "#4ADE80" : "#FF4D7A" }}>
                {result.correct ? `Correct! +${result.xpEarned} XP` : `Not quite — +${result.xpEarned} XP for playing`}
              </span>
            </div>
            {question.explanation && (
              <p className="text-xs" style={{ color: "rgba(148,185,230,0.55)" }}>{question.explanation}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────
export default function MaxArcade() {
  const [user, setUser] = useState(null);
  const [liveXP, setLiveXP] = useState(null);
  const [liveStreak, setLiveStreak] = useState(null);
  const queryClient = useQueryClient();

  async function handleSpin(prize) {
    if (!profile) return;
    const today = new Date().toISOString().slice(0, 10);
    const updates = { last_spin_date: today };
    if (prize.type === "xp") {
      updates.xp = (profile.xp || 0) + prize.value;
      setLiveXP(updates.xp);
    } else if (prize.type === "raffle") {
      updates.raffle_entries = (profile.raffle_entries || 0) + prize.value;
    } else if (prize.type === "badge") {
      const current = profile.unlocked_badges || [];
      if (!current.includes(prize.value)) updates.unlocked_badges = [...current, prize.value];
    }
    await base44.entities.ArcadeProfile.update(profile.id, updates).catch(() => {});
    queryClient.invalidateQueries({ queryKey: ["arcade-profile-main"] });
  }

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: profile, isLoading } = useQuery({
    queryKey: ["arcade-profile-main", user?.id],
    queryFn: async () => {
      const profiles = await base44.entities.ArcadeProfile.filter({ user_id: user.id });
      if (profiles.length > 0) return profiles[0];
      // Create profile if missing
      return base44.entities.ArcadeProfile.create({
        user_id: user.id,
        user_name: user.full_name || "Player",
        xp: 0,
        level: 1,
        streak: 0,
        longest_streak: 0,
        total_correct: 0,
        total_played: 0,
      });
    },
    enabled: !!user?.id,
    staleTime: 2 * 60 * 1000,
  });

  function handleAnswer(newXP, newStreak) {
    setLiveXP(newXP);
    setLiveStreak(newStreak);
    queryClient.invalidateQueries({ queryKey: ["arcade-profile-main"] });
  }

  const xp = liveXP ?? profile?.xp ?? 0;
  const streak = liveStreak ?? profile?.streak ?? 0;

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-2xl mx-auto space-y-4">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#E2F0FF" }}>Max Arcade</h1>
          <p className="text-xs mt-0.5" style={{ color: "rgba(148,185,230,0.5)" }}>Daily challenges · XP · Rewards</p>
        </div>
        <div className="flex items-center gap-2">
          {streak > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
              style={{ background: "rgba(255,77,122,0.1)", border: "1px solid rgba(255,77,122,0.2)" }}>
              <Flame className="w-3.5 h-3.5" style={{ color: "#FF4D7A" }} />
              <span className="text-xs font-bold" style={{ color: "#FF4D7A" }}>{streak}-day streak</span>
            </div>
          )}
        </div>
      </div>

      {/* XP Progress */}
      {isLoading ? (
        <div className="h-24 rounded-2xl animate-pulse" style={{ background: "rgba(56,189,248,0.05)" }} />
      ) : (
        <XPProgressBar xp={xp} />
      )}

      {/* Quick stats */}
      {profile && (
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Total XP",      value: xp.toLocaleString(),              color: "#FACC15", icon: Zap },
            { label: "Best Streak",   value: `${profile.longest_streak || 0}d`,color: "#FF4D7A", icon: Flame },
            { label: "Correct Ans.",  value: profile.total_correct || 0,        color: "#4ADE80", icon: CheckCircle },
          ].map(({ label, value, color, icon: Icon }) => (
            <div key={label} className="rounded-xl p-3 text-center"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.08)" }}>
              <Icon className="w-4 h-4 mx-auto mb-1" style={{ color }} />
              <p className="text-base font-bold" style={{ color }}>{value}</p>
              <p className="text-[9px] mt-0.5 uppercase tracking-wide" style={{ color: "rgba(148,185,230,0.4)" }}>{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Daily Challenge */}
      {isLoading ? (
        <div className="h-64 rounded-2xl animate-pulse" style={{ background: "rgba(56,189,248,0.05)" }} />
      ) : profile ? (
        <DailyChallenge profile={profile} onAnswer={handleAnswer} />
      ) : null}

      {/* Spin Wheel */}
      {profile && <SpinWheel profile={profile} onSpin={handleSpin} />}

      {/* Arcade Avatar Skins */}
      {profile && <ArcadeAvatarUnlock />}

      {/* Nav Links */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { to: "/arcade-leaderboard", label: "Leaderboard",  emoji: "🏆", color: "#FACC15", desc: "See how you rank" },
          { to: "/arcade-shop",        label: "Reward Shop",  emoji: "🛒", color: "#A78BFA", desc: "Spend your XP" },
        ].map(({ to, label, emoji, color, desc }) => (
          <Link key={to} to={to}>
            <div className="rounded-2xl p-4 flex items-center gap-3 transition-all hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: `${color}0A`, border: `1px solid ${color}25` }}>
              <span className="text-2xl">{emoji}</span>
              <div>
                <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>{label}</p>
                <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>{desc}</p>
              </div>
              <ChevronRight className="w-4 h-4 ml-auto" style={{ color: `${color}80` }} />
            </div>
          </Link>
        ))}
      </div>

    </div>
  );
}