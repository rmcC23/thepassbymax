import { useState } from "react";
import { CheckCircle2, Circle, Clock, ChevronDown, ChevronUp, Play, FileText, BookOpen, HelpCircle, ShieldCheck, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import QuizRunner from "./QuizRunner";
import PolicyAcknowledgement from "./PolicyAcknowledgement";

const CATEGORY_ICONS = {
  Video: Play,
  Documents: FileText,
  SOP: BookOpen,
  Quiz: HelpCircle,
  Policy: ShieldCheck,
  Training: BookOpen,
  Compliance: ShieldCheck,
  Orientation: Circle,
  Equipment: Circle,
  Other: Circle,
};

const CATEGORY_COLORS = {
  Video: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  Documents: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  SOP: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
  Quiz: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  Policy: "bg-red-500/10 text-red-400 border-red-500/20",
  Training: "bg-green-500/10 text-green-400 border-green-500/20",
  Compliance: "bg-orange-500/10 text-orange-400 border-orange-500/20",
};

export default function OnboardingTaskCard({ task, onComplete, disabled }) {
  const [expanded, setExpanded] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [showPolicy, setShowPolicy] = useState(false);

  const isComplete = task.status === "Completed";
  const Icon = CATEGORY_ICONS[task.category] || Circle;
  const colorClass = CATEGORY_COLORS[task.category] || "bg-muted/10 text-muted-foreground border-border";

  const handleMarkComplete = () => onComplete(task.id, {});

  const handleQuizPass = (score) => {
    setShowQuiz(false);
    onComplete(task.id, { quiz_score: score, quiz_attempts: (task.quiz_attempts || 0) + 1 });
  };

  const handlePolicySigned = () => {
    setShowPolicy(false);
    onComplete(task.id, { signed_at: new Date().toISOString() });
  };

  return (
    <div className={`rounded-2xl border transition-all ${isComplete ? "opacity-60 border-border" : "border-border hover:border-primary/30"}`}
      style={{ background: "rgba(255,255,255,0.03)" }}>

      {/* Header Row */}
      <div className="flex items-center gap-3 p-4 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <button
          onClick={(e) => { e.stopPropagation(); if (!isComplete && !disabled) handleMarkComplete(); }}
          className="shrink-0"
          disabled={isComplete || disabled || task.category === "Quiz" || task.requires_signature}
        >
          {isComplete
            ? <CheckCircle2 className="w-5 h-5 text-green-400" />
            : <Circle className="w-5 h-5 text-muted-foreground hover:text-primary transition-colors" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className={`text-sm font-medium ${isComplete ? "line-through text-muted-foreground" : "text-foreground"}`}>
              {task.task}
            </p>
            {task.is_required && !isComplete && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-destructive/10 text-destructive border border-destructive/20">Required</span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <Badge className={`text-[10px] border ${colorClass}`}>
              <Icon className="w-3 h-3 mr-1" />{task.category}
            </Badge>
            {isComplete && task.completed_at && (
              <span className="text-[10px] text-muted-foreground">
                Done {new Date(task.completed_at).toLocaleDateString()}
              </span>
            )}
            {task.category === "Quiz" && task.quiz_score !== undefined && (
              <span className="text-[10px] text-amber-400">Score: {task.quiz_score}%</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isComplete
            ? <CheckCircle2 className="w-4 h-4 text-green-400" />
            : <Clock className="w-4 h-4 text-muted-foreground" />}
          {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div className="px-4 pb-4 pt-0 border-t border-border/50 space-y-3">
          {task.description && (
            <p className="text-xs text-muted-foreground leading-relaxed pt-3">{task.description}</p>
          )}

          {/* Video Player */}
          {task.resource_type === "video" && task.resource_url && (
            <div className="rounded-xl overflow-hidden bg-black aspect-video">
              <iframe src={task.resource_url} className="w-full h-full" allowFullScreen title={task.task} />
            </div>
          )}

          {/* Document / SOP link */}
          {(task.resource_type === "document" || task.resource_type === "sop") && task.resource_url && (
            <a href={task.resource_url} target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm" className="rounded-xl gap-2 text-xs">
                <ExternalLink className="w-3.5 h-3.5" /> Open {task.resource_type === "sop" ? "SOP" : "Document"}
              </Button>
            </a>
          )}

          {/* Actions */}
          {!isComplete && !disabled && (
            <div className="flex gap-2 flex-wrap pt-1">
              {task.category === "Quiz" && task.quiz_questions?.length > 0 && (
                <Button size="sm" className="rounded-xl gap-2 text-xs" onClick={() => setShowQuiz(true)}>
                  <HelpCircle className="w-3.5 h-3.5" /> Start Quiz
                </Button>
              )}
              {task.requires_signature && task.signature_text && (
                <Button size="sm" className="rounded-xl gap-2 text-xs" onClick={() => setShowPolicy(true)}>
                  <ShieldCheck className="w-3.5 h-3.5" /> Review & Sign
                </Button>
              )}
              {!task.requires_signature && task.category !== "Quiz" && (
                <Button size="sm" className="rounded-xl gap-2 text-xs" onClick={handleMarkComplete}>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Complete
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Quiz Modal */}
      {showQuiz && (
        <QuizRunner
          task={task}
          onPass={handleQuizPass}
          onClose={() => setShowQuiz(false)}
        />
      )}

      {/* Policy Acknowledgement Modal */}
      {showPolicy && (
        <PolicyAcknowledgement
          task={task}
          onSign={handlePolicySigned}
          onClose={() => setShowPolicy(false)}
        />
      )}
    </div>
  );
}