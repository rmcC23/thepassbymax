import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, HelpCircle } from "lucide-react";

export default function QuizRunner({ task, onPass, onClose }) {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(null);

  const questions = task.quiz_questions || [];
  const passScore = task.quiz_pass_score || 80;
  const q = questions[current];

  const handleSelect = (idx) => { if (!submitted) setSelected(idx); };

  const handleNext = () => {
    const newAnswers = [...answers, selected];
    if (current < questions.length - 1) {
      setAnswers(newAnswers);
      setCurrent(current + 1);
      setSelected(null);
      setSubmitted(false);
    } else {
      // Final — calculate score
      const correct = newAnswers.filter((a, i) => a === questions[i].correct).length;
      const pct = Math.round((correct / questions.length) * 100);
      setScore(pct);
      setAnswers(newAnswers);
    }
  };

  const handleSubmit = () => setSubmitted(true);

  const passed = score !== null && score >= passScore;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="w-full max-w-lg rounded-2xl p-6 space-y-5" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>

        {/* Header */}
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-amber-400" />
          <h2 className="font-semibold text-foreground">{task.task}</h2>
        </div>

        {/* Score Result */}
        {score !== null ? (
          <div className={`rounded-xl p-5 text-center space-y-2 ${passed ? "bg-green-500/10 border border-green-500/20" : "bg-destructive/10 border border-destructive/20"}`}>
            {passed
              ? <CheckCircle2 className="w-10 h-10 text-green-400 mx-auto" />
              : <XCircle className="w-10 h-10 text-destructive mx-auto" />}
            <p className="text-2xl font-bold" style={{ color: passed ? "#4ade80" : "hsl(var(--destructive))" }}>{score}%</p>
            <p className="text-sm text-muted-foreground">{passed ? "You passed! Great work." : `You need ${passScore}% to pass. Please try again.`}</p>
            <div className="flex gap-2 justify-center pt-2">
              {passed
                ? <Button size="sm" className="rounded-xl" onClick={() => onPass(score)}>Continue</Button>
                : <>
                    <Button size="sm" variant="outline" className="rounded-xl" onClick={onClose}>Close</Button>
                    <Button size="sm" className="rounded-xl" onClick={() => { setCurrent(0); setSelected(null); setAnswers([]); setSubmitted(false); setScore(null); }}>Retry</Button>
                  </>}
            </div>
          </div>
        ) : (
          <>
            {/* Progress */}
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Question {current + 1} of {questions.length}</span>
              <span>Pass score: {passScore}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((current) / questions.length) * 100}%` }} />
            </div>

            {/* Question */}
            <p className="text-sm font-medium text-foreground">{q?.question}</p>

            {/* Options */}
            <div className="space-y-2">
              {q?.options?.map((opt, idx) => {
                let cls = "border border-border bg-muted/20 text-foreground";
                if (selected === idx && !submitted) cls = "border border-primary bg-primary/10 text-foreground";
                if (submitted && idx === q.correct) cls = "border border-green-500 bg-green-500/10 text-green-300";
                if (submitted && selected === idx && idx !== q.correct) cls = "border border-destructive bg-destructive/10 text-destructive";
                return (
                  <button key={idx} onClick={() => handleSelect(idx)}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm transition-all ${cls}`}>
                    {opt}
                  </button>
                );
              })}
            </div>

            {/* Actions */}
            <div className="flex justify-between pt-1">
              <Button variant="ghost" size="sm" className="rounded-xl text-xs" onClick={onClose}>Exit</Button>
              {!submitted
                ? <Button size="sm" className="rounded-xl" disabled={selected === null} onClick={handleSubmit}>Submit</Button>
                : <Button size="sm" className="rounded-xl" onClick={handleNext}>
                    {current < questions.length - 1 ? "Next" : "See Results"}
                  </Button>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}