import { Button } from "@/components/ui/button";
import { ArrowRight, SkipForward, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export default function StepShell({
  step,         // { id, label, emoji, optional }
  stepNumber,   // 1-based
  totalSteps,
  title,
  subtitle,
  maxTip,
  children,
  onNext,
  onSkip,
  nextLabel = "Continue",
  nextDisabled = false,
  nextLoading = false,
  isLast = false,
}) {
  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Step header */}
      <div className="shrink-0 pb-5 border-b border-border mb-5">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-2xl">{step.emoji}</span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl font-bold text-foreground">{title}</h2>
              {step.optional && (
                <span className="text-[10px] font-semibold bg-muted text-muted-foreground px-2 py-0.5 rounded-full uppercase tracking-wide">Optional</span>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>
          </div>
        </div>

        {maxTip && (
          <div className="flex items-start gap-2 bg-primary/5 border border-primary/20 rounded-xl p-3 mt-2">
            <Sparkles className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
            <p className="text-xs text-muted-foreground leading-relaxed">
              <span className="text-primary font-medium">Max tip: </span>{maxTip}
            </p>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {children}
      </div>

      {/* Footer actions */}
      <div className="shrink-0 pt-5 mt-5 border-t border-border flex items-center justify-between gap-3">
        {step.optional && onSkip ? (
          <Button variant="ghost" size="sm" onClick={onSkip} className="text-muted-foreground gap-1.5">
            <SkipForward className="w-3.5 h-3.5" /> Skip for now
          </Button>
        ) : <div />}

        <Button
          onClick={onNext}
          disabled={nextDisabled || nextLoading}
          className={cn("gap-2", isLast ? "bg-emerald-600 hover:bg-emerald-700" : "")}
        >
          {nextLoading ? "Saving…" : nextLabel}
          {!nextLoading && <ArrowRight className="w-4 h-4" />}
        </Button>
      </div>
    </div>
  );
}