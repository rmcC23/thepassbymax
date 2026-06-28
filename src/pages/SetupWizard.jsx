import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { X, Sparkles } from "lucide-react";

import OnboardingProgress, { STEPS, getScore } from "@/components/onboarding/OnboardingProgress";
import StepCompany from "@/components/onboarding/steps/StepCompany";
import StepLocations from "@/components/onboarding/steps/StepLocations";
import StepEmployees from "@/components/onboarding/steps/StepEmployees";
import StepDepartments from "@/components/onboarding/steps/StepDepartments";
import StepSchedule from "@/components/onboarding/steps/StepSchedule";
import StepTraining from "@/components/onboarding/steps/StepTraining";
import StepChecklist from "@/components/onboarding/steps/StepChecklist";
import StepInvite from "@/components/onboarding/steps/StepInvite";
import StepMax from "@/components/onboarding/steps/StepMax";

const STORAGE_KEY = "the_pass_onboarding_v2";

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function useSetupProgress() {
  const state = loadState();
  const completedIds = state.completed || [];
  const skippedIds = state.skipped || [];
  const score = getScore(completedIds, skippedIds);
  const isDone = STEPS.filter(s => !s.optional).every(s => completedIds.includes(s.id));
  return { score, isDone, completedIds, skippedIds };
}

export default function SetupWizard() {
  const navigate = useNavigate();
  const [state, setState] = useState(loadState);
  const completed = state.completed || [];
  const skipped = state.skipped || [];
  const stepData = state.stepData || {};

  // Determine current step: first incomplete+unskipped, defaulting to first step
  const getInitialStep = useCallback(() => {
    const s = loadState();
    const comp = s.completed || [];
    const skip = s.skipped || [];
    const next = STEPS.find(step => !comp.includes(step.id) && !skip.includes(step.id));
    return next?.id || STEPS[0].id;
  }, []);

  const [currentStep, setCurrentStep] = useState(getInitialStep);

  const persist = (patch) => {
    const next = { ...state, ...patch };
    setState(next);
    saveState(next);
    return next;
  };

  const markComplete = (stepId, data) => {
    const comp = [...new Set([...(state.completed || []), stepId])];
    const sd = { ...(state.stepData || {}), [stepId]: data };
    const next = persist({ completed: comp, stepData: sd });

    // Advance to next incomplete step
    const remaining = STEPS.filter(s => !comp.includes(s.id) && !(state.skipped || []).includes(s.id));
    if (remaining.length > 0) {
      setCurrentStep(remaining[0].id);
    } else {
      // All done
      setCurrentStep("max");
    }
    return next;
  };

  const markSkipped = (stepId) => {
    const skip = [...new Set([...(state.skipped || []), stepId])];
    persist({ skipped: skip });

    const comp = state.completed || [];
    const remaining = STEPS.filter(s => !comp.includes(s.id) && !skip.includes(s.id));
    if (remaining.length > 0) {
      setCurrentStep(remaining[0].id);
    } else {
      setCurrentStep("max");
    }
  };

  const score = getScore(completed, skipped);
  const allRequiredDone = STEPS.filter(s => !s.optional).every(s => completed.includes(s.id));

  const handleFinish = () => {
    persist({ finished: true, finished_at: new Date().toISOString() });
    navigate("/");
  };

  const renderStep = () => {
    const props = { onComplete: (data) => markComplete(currentStep, data), onSkip: () => markSkipped(currentStep) };
    switch (currentStep) {
      case "company":     return <StepCompany {...props} saved={stepData.company} />;
      case "locations":   return <StepLocations {...props} />;
      case "employees":   return <StepEmployees {...props} />;
      case "departments": return <StepDepartments {...props} />;
      case "schedule":    return <StepSchedule {...props} />;
      case "training":    return <StepTraining {...props} />;
      case "checklist":   return <StepChecklist {...props} />;
      case "invite":      return <StepInvite {...props} />;
      case "max":         return <StepMax companyData={stepData.company} onComplete={handleFinish} />;
      default:            return <StepCompany {...props} saved={stepData.company} />;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top bar */}
      <div className="shrink-0 border-b border-border bg-card/80 backdrop-blur px-4 md:px-8 py-3 flex items-center gap-4">
        {/* Logo / brand */}
        <div className="flex items-center gap-2 shrink-0">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="font-brand font-semibold text-sm text-foreground hidden sm:block">The Pass</span>
        </div>

        {/* Progress (fills remaining space) */}
        <div className="flex-1 min-w-0">
          <OnboardingProgress
            currentStep={currentStep}
            completedIds={completed}
            skippedIds={skipped}
            onGoTo={setCurrentStep}
          />
        </div>

        {/* Exit link */}
        <Button variant="ghost" size="sm" className="gap-1.5 text-xs text-muted-foreground shrink-0"
          onClick={handleFinish}>
          <X className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Exit Setup</span>
        </Button>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* Step form — centered, max width, scrollable */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-2xl mx-auto px-4 md:px-8 py-8 h-full flex flex-col">
            {renderStep()}
          </div>
        </div>

        {/* Right sidebar — score panel, desktop only */}
        <div className="hidden lg:flex w-72 border-l border-border bg-card/40 flex-col shrink-0">
          <div className="p-6 space-y-6">
            {/* Score */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Setup Score</p>
              <div className="relative w-28 h-28 mx-auto">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
                  <circle cx="50" cy="50" r="40" fill="none"
                    stroke={score >= 80 ? "hsl(142, 71%, 45%)" : "hsl(var(--primary))"}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${(score / 100) * 251.2} 251.2`}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold text-foreground">{score}</span>
                  <span className="text-xs text-muted-foreground">%</span>
                </div>
              </div>
              <p className="text-center text-xs text-muted-foreground mt-2">
                {score < 40 ? "Just getting started" :
                 score < 70 ? "Good progress!" :
                 score < 90 ? "Almost there!" :
                 "Setup complete! 🎉"}
              </p>
            </div>

            {/* Steps checklist */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Steps</p>
              <div className="space-y-1.5">
                {STEPS.map(step => {
                  const done = completed.includes(step.id);
                  const skip = skipped.includes(step.id);
                  const active = step.id === currentStep;
                  return (
                    <button key={step.id} onClick={() => setCurrentStep(step.id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left transition-all text-xs ${
                        active ? "bg-primary/10 text-primary" :
                        done ? "text-emerald-400" :
                        skip ? "text-muted-foreground/50 line-through" :
                        "text-muted-foreground hover:text-foreground"
                      }`}>
                      <span>{done ? "✓" : skip ? "—" : step.emoji}</span>
                      <span className="font-medium">{step.label}</span>
                      {step.optional && <span className="ml-auto text-[9px] opacity-60">optional</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time estimate */}
            {score < 100 && (
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 text-center">
                <Sparkles className="w-4 h-4 text-primary mx-auto mb-1" />
                <p className="text-xs text-muted-foreground">
                  Estimated time remaining: <span className="font-semibold text-foreground">
                    {score < 20 ? "~12 min" : score < 50 ? "~8 min" : score < 75 ? "~5 min" : "~2 min"}
                  </span>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}