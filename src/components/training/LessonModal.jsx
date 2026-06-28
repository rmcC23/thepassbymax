import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, XCircle, Sparkles, Send, Bot } from "lucide-react";

export default function LessonModal({ topic, employeeName, position, department, onClose }) {
  const [step, setStep] = useState("learn"); // learn | quiz | done
  const [lessonContent, setLessonContent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const qc = useQueryClient();

  const saveProgress = useMutation({
    mutationFn: (data) => base44.entities.TrainingProgress.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["training-progress", employeeName] }),
  });

  const loadLesson = async () => {
    setLoading(true);
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are Max, an expert restaurant trainer. Create a 2-5 minute micro-lesson for a ${position} at a restaurant on the topic: "${topic.topic}".

Format as:
- A brief intro (1-2 sentences)
- 3-5 key bullet points covering the essentials
- A "Pro tip" at the end
- 4 multiple choice quiz questions to test understanding

Keep it practical, concise, and restaurant-specific.`,
      response_json_schema: {
        type: "object",
        properties: {
          intro: { type: "string" },
          key_points: { type: "array", items: { type: "string" } },
          pro_tip: { type: "string" },
          quiz: {
            type: "array",
            items: {
              type: "object",
              properties: {
                question: { type: "string" },
                options: { type: "array", items: { type: "string" } },
                correct: { type: "number" }
              }
            }
          }
        }
      }
    });
    setLessonContent(result);
    setChatMessages([{ role: "assistant", content: `I'm here to help with "${topic.topic}"! Ask me anything about this topic.` }]);
    setLoading(false);
  };

  const askMax = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const msg = chatInput.trim();
    setChatInput("");
    setChatMessages(prev => [...prev, { role: "user", content: msg }]);
    setChatLoading(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are Max, a restaurant training expert. The trainee is a ${position} learning about "${topic.topic}". Answer this question concisely and practically: ${msg}`,
    });
    setChatMessages(prev => [...prev, { role: "assistant", content: res }]);
    setChatLoading(false);
  };

  const submitQuiz = () => {
    if (!lessonContent?.quiz) return;
    const correct = lessonContent.quiz.filter((q, i) => quizAnswers[i] === q.correct).length;
    const score = Math.round((correct / lessonContent.quiz.length) * 100);
    const passed = score >= 75;
    setQuizResult({ score, passed, correct, total: lessonContent.quiz.length });
    if (passed) {
      saveProgress.mutate({
        employee_name: employeeName,
        position,
        department,
        lesson_id: `${position}-${topic.topic}`,
        lesson_title: topic.topic,
        status: "Completed",
        score,
        attempts: 1,
        completed_at: new Date().toISOString(),
        points_earned: 10,
      });
    }
    setStep("done");
  };

  // Auto-load lesson on mount
  useState(() => { loadLesson(); }, []);
  if (!lessonContent && !loading) { loadLesson(); }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-lg flex items-center gap-2">
            <span>📚</span> {topic.topic}
            <span className="text-xs font-normal text-muted-foreground ml-auto">{position} • {department}</span>
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Max is preparing your lesson...</p>
          </div>
        ) : lessonContent && (
          <>
            {step === "learn" && (
              <div className="space-y-5">
                <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
                  <p className="text-sm text-foreground">{lessonContent.intro}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Key Points</p>
                  {lessonContent.key_points?.map((pt, i) => (
                    <div key={i} className="flex gap-3 items-start bg-card border border-border rounded-xl p-3">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                      <p className="text-sm text-foreground">{pt}</p>
                    </div>
                  ))}
                </div>
                {lessonContent.pro_tip && (
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 flex gap-2">
                    <span className="text-lg">💡</span>
                    <p className="text-sm text-foreground"><span className="font-semibold">Pro Tip:</span> {lessonContent.pro_tip}</p>
                  </div>
                )}

                {/* Ask Max inline */}
                <div className="border border-border rounded-xl p-3 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1"><Bot className="w-3 h-3" /> Ask Max about this topic</p>
                  {chatMessages.map((m, i) => (
                    <div key={i} className={`text-xs rounded-lg px-3 py-2 ${m.role === "user" ? "bg-primary text-primary-foreground ml-8" : "bg-muted text-foreground mr-8"}`}>
                      {m.content}
                    </div>
                  ))}
                  {chatLoading && <div className="bg-muted rounded-lg px-3 py-2 text-xs text-muted-foreground flex items-center gap-1 mr-8"><Loader2 className="w-3 h-3 animate-spin" /> Thinking...</div>}
                  <div className="flex gap-2">
                    <input
                      className="flex-1 rounded-lg border border-input bg-transparent px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      placeholder="Ask a question..."
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && askMax()}
                    />
                    <Button size="sm" className="rounded-lg h-7 px-2" onClick={askMax} disabled={chatLoading}><Send className="w-3 h-3" /></Button>
                  </div>
                </div>

                <Button className="w-full rounded-xl gap-2" onClick={() => setStep("quiz")}>
                  <Sparkles className="w-4 h-4" /> Take the Quiz
                </Button>
              </div>
            )}

            {step === "quiz" && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Answer all questions to complete this lesson.</p>
                {lessonContent.quiz?.map((q, i) => (
                  <div key={i} className="bg-card border border-border rounded-xl p-4 space-y-3">
                    <p className="text-sm font-semibold text-foreground">{i + 1}. {q.question}</p>
                    <div className="space-y-2">
                      {q.options?.map((opt, j) => (
                        <button
                          key={j}
                          onClick={() => setQuizAnswers(prev => ({ ...prev, [i]: j }))}
                          className={`w-full text-left text-sm px-3 py-2 rounded-lg border transition-all ${quizAnswers[i] === j ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/30"}`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <Button
                  className="w-full rounded-xl"
                  onClick={submitQuiz}
                  disabled={Object.keys(quizAnswers).length < (lessonContent.quiz?.length || 0)}
                >
                  Submit Answers
                </Button>
              </div>
            )}

            {step === "done" && quizResult && (
              <div className="flex flex-col items-center justify-center py-8 gap-4 text-center">
                {quizResult.passed ? (
                  <>
                    <div className="text-5xl">🏆</div>
                    <CheckCircle2 className="w-12 h-12 text-green-400" />
                    <h3 className="font-display text-xl font-bold text-foreground">Lesson Complete!</h3>
                    <p className="text-muted-foreground text-sm">You scored {quizResult.score}% ({quizResult.correct}/{quizResult.total} correct)</p>
                    <div className="bg-green-500/10 border border-green-500/20 rounded-xl px-6 py-3">
                      <p className="text-green-400 font-semibold">+10 points earned ⚡</p>
                    </div>
                  </>
                ) : (
                  <>
                    <XCircle className="w-12 h-12 text-destructive" />
                    <h3 className="font-display text-xl font-bold text-foreground">Not quite</h3>
                    <p className="text-muted-foreground text-sm">You scored {quizResult.score}% — need 75% to pass</p>
                    <Button className="rounded-xl" onClick={() => { setStep("learn"); setQuizAnswers({}); setQuizResult(null); }}>Review & Retry</Button>
                  </>
                )}
                <Button variant="outline" className="rounded-xl" onClick={onClose}>Back to Path</Button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}