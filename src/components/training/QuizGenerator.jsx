import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sparkles, Loader2, CheckCircle2, XCircle, ChevronRight, Trophy, RotateCcw, ClipboardCheck } from "lucide-react";
import { toast } from "sonner";

const POSITIONS = {
  FOH: ["Host", "Server", "Bartender", "Manager"],
  BOH: ["Dishwasher", "Prep Cook", "Line Cook", "Sous / Kitchen Manager"],
};

const TOPICS_BY_POSITION = {
  Host: ["Greeting scripts", "Seating flow", "Waitlist management", "Reservation training", "Phone etiquette", "Handling difficult guests"],
  Server: ["Menu knowledge", "Upselling practice", "Allergy protocols", "POS walkthroughs", "Wine/liquor basics", "Steps of service", "Table timing"],
  Bartender: ["Drink recipes", "Pour standards", "Speed workflows", "Bar setup/close", "ID checking"],
  Manager: ["Labor management", "Guest recovery", "Scheduling", "Inventory", "Leadership"],
  Dishwasher: ["Chemical safety", "Organization", "Machine operation", "Closing duties"],
  "Prep Cook": ["Knife skills", "Recipe execution", "Labeling", "Prep lists"],
  "Line Cook": ["Station setup", "Ticket management", "Cooking standards", "Timing"],
  "Sous / Kitchen Manager": ["Ordering", "Labor", "Food cost", "Coaching staff"],
};

// --- Quiz Taker sub-component ---
function QuizTaker({ quiz, staffName, onFinish }) {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const qc = useQueryClient();

  const questions = quiz.questions || [];
  const passScore = quiz.pass_score ?? 70;

  const handleSelect = (qIdx, optIdx) => {
    if (submitted) return;
    setAnswers(prev => ({ ...prev, [qIdx]: optIdx }));
  };

  const handleSubmit = async () => {
    setSubmitted(true);
    const correct = questions.filter((q, i) => answers[i] === q.correct).length;
    const score = Math.round((correct / questions.length) * 100);
    const passed = score >= passScore;

    await base44.entities.TrainingProgress.create({
      employee_name: staffName,
      lesson_title: quiz.title,
      position: quiz.position,
      department: quiz.department,
      lesson_id: quiz.id || "quiz",
      status: passed ? "Completed" : "Failed",
      score,
      attempts: 1,
      completed_at: new Date().toISOString(),
      points_earned: passed ? score : 0,
    });
    qc.invalidateQueries({ queryKey: ["training-progress"] });
  };

  const correct = submitted ? questions.filter((q, i) => answers[i] === q.correct).length : 0;
  const score = submitted ? Math.round((correct / questions.length) * 100) : 0;
  const passed = score >= passScore;

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-5 py-6 text-center">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center text-4xl ${passed ? "bg-green-500/10" : "bg-destructive/10"}`}>
          {passed ? "🏆" : "📚"}
        </div>
        <div>
          <p className="font-display text-2xl font-bold text-foreground">{score}%</p>
          <p className={`text-sm font-semibold mt-1 ${passed ? "text-green-400" : "text-destructive"}`}>
            {passed ? "PASSED ✓" : "NOT PASSED — Keep Studying"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">{correct} of {questions.length} correct • Pass score: {passScore}%</p>
        </div>

        {/* Question review */}
        <div className="w-full space-y-3 text-left mt-2">
          {questions.map((q, i) => {
            const userAns = answers[i];
            const isCorrect = userAns === q.correct;
            return (
              <div key={i} className={`rounded-xl border p-3 ${isCorrect ? "border-green-500/20 bg-green-500/5" : "border-destructive/20 bg-destructive/5"}`}>
                <div className="flex items-start gap-2">
                  {isCorrect ? <CheckCircle2 className="w-4 h-4 text-green-400 mt-0.5 shrink-0" /> : <XCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />}
                  <div>
                    <p className="text-sm font-medium text-foreground">{q.question}</p>
                    {!isCorrect && (
                      <p className="text-xs text-green-400 mt-1">✓ Correct: {q.options?.[q.correct]}</p>
                    )}
                    {userAns !== undefined && !isCorrect && (
                      <p className="text-xs text-destructive">✗ Your answer: {q.options?.[userAns]}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2 w-full">
          <Button variant="outline" className="flex-1 rounded-xl gap-2" onClick={onFinish}>
            <RotateCcw className="w-4 h-4" /> Back to Quizzes
          </Button>
        </div>
      </div>
    );
  }

  const q = questions[current];
  const answered = Object.keys(answers).length;

  return (
    <div className="space-y-5">
      {/* Progress bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{quiz.title}</span>
          <span>{current + 1} / {questions.length}</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
        </div>
      </div>

      {/* Question */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <p className="font-semibold text-foreground text-base leading-relaxed">{q.question}</p>
        <div className="mt-4 space-y-2">
          {(q.options || []).map((opt, oi) => (
            <button
              key={oi}
              onClick={() => handleSelect(current, oi)}
              className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all ${
                answers[current] === oi
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-muted/20 hover:border-primary/40 hover:bg-muted/40 text-foreground"
              }`}
            >
              <span className="font-mono text-xs mr-2 opacity-60">{String.fromCharCode(65 + oi)}.</span>{opt}
            </button>
          ))}
        </div>
      </div>

      {/* Nav */}
      <div className="flex gap-2">
        <Button variant="outline" className="rounded-xl" disabled={current === 0} onClick={() => setCurrent(c => c - 1)}>Back</Button>
        {current < questions.length - 1 ? (
          <Button className="rounded-xl ml-auto gap-2" disabled={answers[current] === undefined} onClick={() => setCurrent(c => c + 1)}>
            Next <ChevronRight className="w-4 h-4" />
          </Button>
        ) : (
          <Button className="rounded-xl ml-auto gap-2" disabled={answered < questions.length} onClick={handleSubmit}>
            Submit Quiz <CheckCircle2 className="w-4 h-4" />
          </Button>
        )}
      </div>
      {answered < questions.length && current === questions.length - 1 && (
        <p className="text-xs text-muted-foreground text-center">Please answer all questions before submitting</p>
      )}
    </div>
  );
}

// --- Main QuizGenerator component ---
export default function QuizGenerator() {
  const [department, setDepartment] = useState("FOH");
  const [position, setPosition] = useState("Server");
  const [topic, setTopic] = useState("");
  const [numQuestions, setNumQuestions] = useState(5);
  const [passScore, setPassScore] = useState(70);
  const [generating, setGenerating] = useState(false);
  const [generatedQuiz, setGeneratedQuiz] = useState(null);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [staffName, setStaffName] = useState("");
  const [showTaker, setShowTaker] = useState(false);

  const { data: progress = [] } = useQuery({
    queryKey: ["training-progress"],
    queryFn: () => base44.entities.TrainingProgress.list("-completed_at", 200),
  });

  const positions = POSITIONS[department] || [];
  const topics = TOPICS_BY_POSITION[position] || [];

  const handleGenerate = async () => {
    if (!position || !topic) return toast.error("Select a position and topic first");
    setGenerating(true);
    setGeneratedQuiz(null);

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Generate a ${numQuestions}-question multiple choice quiz for a restaurant ${position} on the topic: "${topic}".

Each question must have exactly 4 answer options and one correct answer index (0-3).
Be specific and practical for restaurant operations.
Return JSON only, no markdown.`,
      response_json_schema: {
        type: "object",
        properties: {
          questions: {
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

    setGeneratedQuiz({
      title: `${position}: ${topic}`,
      position,
      department,
      pass_score: passScore,
      questions: result.questions || [],
    });
    setGenerating(false);
    toast.success("Quiz generated!");
  };

  const startQuiz = (quiz) => {
    setActiveQuiz(quiz);
    setShowTaker(true);
  };

  // Recent quiz results from progress records
  const quizResults = progress.filter(p => p.score !== undefined && p.score !== null);

  return (
    <div className="space-y-6 mt-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-foreground">Quiz Generator</h2>
          <p className="text-muted-foreground text-sm">Generate and assign position-based quizzes. Automatic pass/fail scoring.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Left: Generator */}
        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <p className="font-semibold text-sm text-foreground flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" /> Build a Quiz with Max
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Department</Label>
              <Select value={department} onValueChange={v => { setDepartment(v); setPosition(POSITIONS[v][0]); setTopic(""); }}>
                <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="FOH">FOH</SelectItem>
                  <SelectItem value="BOH">BOH</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Position</Label>
              <Select value={position} onValueChange={v => { setPosition(v); setTopic(""); }}>
                <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{positions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="text-xs">Topic</Label>
            <Select value={topic} onValueChange={setTopic}>
              <SelectTrigger className="rounded-xl mt-1"><SelectValue placeholder="Select a topic..." /></SelectTrigger>
              <SelectContent>{topics.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Questions</Label>
              <Select value={String(numQuestions)} onValueChange={v => setNumQuestions(Number(v))}>
                <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[3, 5, 8, 10].map(n => <SelectItem key={n} value={String(n)}>{n} questions</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Pass Score (%)</Label>
              <Select value={String(passScore)} onValueChange={v => setPassScore(Number(v))}>
                <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[60, 70, 75, 80, 90, 100].map(n => <SelectItem key={n} value={String(n)}>{n}%</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button className="w-full rounded-xl gap-2" onClick={handleGenerate} disabled={generating || !topic}>
            {generating ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating Quiz...</> : <><Sparkles className="w-4 h-4" /> Generate Quiz</>}
          </Button>
        </div>

        {/* Right: Preview / Launch */}
        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
          {!generatedQuiz ? (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center gap-3">
              <ClipboardCheck className="w-10 h-10 text-muted-foreground/30" />
              <p className="text-sm font-medium text-muted-foreground">Your generated quiz will appear here</p>
              <p className="text-xs text-muted-foreground/60">Select a position + topic and click Generate</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="font-semibold text-foreground">{generatedQuiz.title}</p>
                <div className="flex gap-2 mt-1">
                  <Badge variant="outline" className="text-xs">{generatedQuiz.department}</Badge>
                  <Badge variant="outline" className="text-xs">{generatedQuiz.questions.length} questions</Badge>
                  <Badge className="text-xs bg-primary/10 text-primary border-primary/20">Pass: {generatedQuiz.pass_score}%</Badge>
                </div>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {generatedQuiz.questions.map((q, i) => (
                  <div key={i} className="bg-muted/30 rounded-xl p-3">
                    <p className="text-xs font-medium text-foreground">{i + 1}. {q.question}</p>
                    <div className="mt-1 grid grid-cols-2 gap-1">
                      {(q.options || []).map((opt, oi) => (
                        <p key={oi} className={`text-xs rounded px-1.5 py-0.5 ${oi === q.correct ? "text-green-400 font-semibold" : "text-muted-foreground"}`}>
                          {String.fromCharCode(65 + oi)}. {opt}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-border">
                <Label className="text-xs">Staff Member Name</Label>
                <Input value={staffName} onChange={e => setStaffName(e.target.value)} placeholder="Enter staff name to assign quiz..." className="rounded-xl" />
                <Button className="w-full rounded-xl gap-2" disabled={!staffName.trim()} onClick={() => startQuiz(generatedQuiz)}>
                  <ChevronRight className="w-4 h-4" /> Launch Quiz for {staffName || "Staff"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent results */}
      {quizResults.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
            <Trophy className="w-3 h-3" /> Recent Quiz Results
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {quizResults.slice(0, 12).map(r => (
              <div key={r.id} className={`bg-card border rounded-xl p-3 flex items-center gap-3 ${r.status === "Completed" ? "border-green-500/20" : "border-destructive/20"}`}>
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${r.status === "Completed" ? "bg-green-500/10 text-green-400" : "bg-destructive/10 text-destructive"}`}>
                  {r.score}%
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{r.employee_name}</p>
                  <p className="text-xs text-muted-foreground truncate">{r.lesson_title}</p>
                </div>
                <Badge className={`text-xs shrink-0 ${r.status === "Completed" ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-destructive/10 text-destructive border-destructive/20"}`}>
                  {r.status === "Completed" ? "Passed" : "Failed"}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quiz taker modal */}
      <Dialog open={showTaker} onOpenChange={open => { if (!open) { setShowTaker(false); setActiveQuiz(null); } }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-lg flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-primary" /> Quiz — {staffName}
            </DialogTitle>
          </DialogHeader>
          {activeQuiz && (
            <QuizTaker
              quiz={activeQuiz}
              staffName={staffName}
              onFinish={() => { setShowTaker(false); setActiveQuiz(null); }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}