import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Star, ExternalLink, ChevronRight, Users, FileText, MessageSquare, Sparkles, Loader2, ArrowRight } from "lucide-react";
import { toast } from "sonner";

const STAGES = ["New", "Reviewing", "Phone Screen", "Interview", "Offer", "Hired", "Rejected"];
const STAGE_COLORS = {
  New: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  Reviewing: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  "Phone Screen": "bg-purple-500/10 text-purple-400 border-purple-500/20",
  Interview: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  Offer: "bg-green-500/10 text-green-400 border-green-500/20",
  Hired: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  Rejected: "bg-red-500/10 text-red-400 border-red-500/20",
};

function StarRating({ value, onChange }) {
  const [hovered, setHovered] = useState(null);
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          onMouseEnter={() => setHovered(n)}
          onMouseLeave={() => setHovered(null)}
          onClick={() => onChange(n)}
          className="p-0.5"
        >
          <Star className={`w-4 h-4 transition-colors ${n <= (hovered ?? value ?? 0) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`} />
        </button>
      ))}
    </div>
  );
}

function ApplicantPanel({ applicant, onUpdate, rank }) {
  const [analyzing, setAnalyzing] = useState(false);
  const [aiSummary, setAiSummary] = useState(null);

  const analyzeWithAI = async () => {
    setAnalyzing(true);
    const content = [
      applicant.cover_letter ? `Cover Letter: ${applicant.cover_letter}` : "",
      applicant.notes ? `Notes: ${applicant.notes}` : "",
    ].filter(Boolean).join("\n\n");

    if (!content) {
      toast.error("No text content to analyze — add a cover letter or notes first.");
      setAnalyzing(false);
      return;
    }

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a hiring manager reviewing a candidate for the position of "${applicant.job_title}".
      
Analyze this applicant's materials and provide a concise assessment:

${content}

Return a JSON object with:
- strengths: array of 2-3 bullet points (short phrases)
- concerns: array of 1-2 concerns (or empty if none)
- recommendation: one of "Strong Yes", "Yes", "Maybe", "No"
- summary: one sentence summary`,
      response_json_schema: {
        type: "object",
        properties: {
          strengths: { type: "array", items: { type: "string" } },
          concerns: { type: "array", items: { type: "string" } },
          recommendation: { type: "string" },
          summary: { type: "string" },
        }
      }
    });
    setAiSummary(result);
    setAnalyzing(false);
  };

  const recColor = {
    "Strong Yes": "bg-green-500/10 text-green-400 border-green-500/20",
    "Yes": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    "Maybe": "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    "No": "bg-red-500/10 text-red-400 border-red-500/20",
  };

  return (
    <div className="flex flex-col gap-4 bg-card border border-border rounded-2xl p-5 min-w-0">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          {rank && (
            <span className="text-xs font-bold text-primary bg-primary/10 border border-primary/20 rounded-full px-2 py-0.5 mb-1 inline-block">#{rank}</span>
          )}
          <h3 className="font-display text-lg font-bold text-foreground">
            {applicant.first_name} {applicant.last_name}
          </h3>
          <p className="text-sm text-muted-foreground">{applicant.job_title}</p>
        </div>
        <Badge className={`text-xs shrink-0 ${STAGE_COLORS[applicant.stage] || ""}`}>{applicant.stage}</Badge>
      </div>

      {/* Meta */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-muted/30 rounded-xl p-2">
          <p className="text-muted-foreground">Source</p>
          <p className="font-medium text-foreground">{applicant.source || "—"}</p>
        </div>
        <div className="bg-muted/30 rounded-xl p-2">
          <p className="text-muted-foreground">Applied</p>
          <p className="font-medium text-foreground">{applicant.applied_date || applicant.created_date?.slice(0, 10) || "—"}</p>
        </div>
      </div>

      {/* Star Rating */}
      <div>
        <p className="text-xs text-muted-foreground mb-1 font-medium">Your Score</p>
        <StarRating value={applicant.rating} onChange={(rating) => onUpdate(applicant.id, { rating })} />
      </div>

      {/* Stage */}
      <div>
        <p className="text-xs text-muted-foreground mb-1 font-medium">Move to Stage</p>
        <Select value={applicant.stage} onValueChange={(stage) => onUpdate(applicant.id, { stage })}>
          <SelectTrigger className="h-8 text-xs rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>{STAGES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      {/* Resume link */}
      {applicant.resume_url && (
        <a href={applicant.resume_url} target="_blank" rel="noopener noreferrer">
          <Button variant="outline" size="sm" className="w-full rounded-xl gap-2 text-xs">
            <FileText className="w-3 h-3" /> View Resume <ExternalLink className="w-3 h-3 ml-auto" />
          </Button>
        </a>
      )}

      {/* Cover Letter */}
      {applicant.cover_letter && (
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
            <MessageSquare className="w-3 h-3" /> Cover Letter
          </p>
          <div className="bg-muted/20 rounded-xl p-3 text-xs text-foreground leading-relaxed max-h-40 overflow-y-auto whitespace-pre-wrap">
            {applicant.cover_letter}
          </div>
        </div>
      )}

      {/* Notes */}
      {applicant.notes && (
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1">Notes</p>
          <div className="bg-muted/20 rounded-xl p-3 text-xs text-foreground leading-relaxed max-h-24 overflow-y-auto">
            {applicant.notes}
          </div>
        </div>
      )}

      {/* AI Analysis */}
      <div className="border-t border-border pt-3">
        <Button
          variant="ghost"
          size="sm"
          className="w-full rounded-xl gap-2 text-xs text-primary hover:text-primary"
          onClick={analyzeWithAI}
          disabled={analyzing}
        >
          {analyzing ? <><Loader2 className="w-3 h-3 animate-spin" /> Analyzing...</> : <><Sparkles className="w-3 h-3" /> AI Analysis</>}
        </Button>

        {aiSummary && (
          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground">Max's Take</p>
              <Badge className={`text-xs ${recColor[aiSummary.recommendation] || "bg-muted"}`}>{aiSummary.recommendation}</Badge>
            </div>
            <p className="text-xs text-muted-foreground italic leading-relaxed">"{aiSummary.summary}"</p>
            {aiSummary.strengths?.length > 0 && (
              <div>
                <p className="text-xs font-medium text-green-400 mb-1">Strengths</p>
                <ul className="space-y-0.5">{aiSummary.strengths.map((s, i) => <li key={i} className="text-xs text-foreground flex gap-1"><span className="text-green-400">✓</span>{s}</li>)}</ul>
              </div>
            )}
            {aiSummary.concerns?.length > 0 && (
              <div>
                <p className="text-xs font-medium text-destructive mb-1">Concerns</p>
                <ul className="space-y-0.5">{aiSummary.concerns.map((c, i) => <li key={i} className="text-xs text-foreground flex gap-1"><span className="text-destructive">!</span>{c}</li>)}</ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ResumeCompare({ postings, applicants, onUpdate }) {
  const [selectedPostingId, setSelectedPostingId] = useState("all");
  const [selectedIds, setSelectedIds] = useState([]);

  const filtered = selectedPostingId === "all"
    ? applicants
    : applicants.filter(a => a.job_posting_id === selectedPostingId);

  const sorted = [...filtered].sort((a, b) => (b.rating || 0) - (a.rating || 0));

  const toggleSelect = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const compareList = selectedIds.length > 0
    ? selectedIds.map(id => applicants.find(a => a.id === id)).filter(Boolean)
    : null;

  if (compareList) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" className="rounded-xl gap-2" onClick={() => setSelectedIds([])}>
            ← Back to list
          </Button>
          <p className="text-sm text-muted-foreground">Comparing {compareList.length} candidates</p>
        </div>
        <div className={`grid gap-4 ${compareList.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
          {compareList.map((a, i) => (
            <ApplicantPanel key={a.id} applicant={a} onUpdate={onUpdate} rank={i + 1} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter + instructions */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={selectedPostingId} onValueChange={v => { setSelectedPostingId(v); setSelectedIds([]); }}>
          <SelectTrigger className="w-60 rounded-xl">
            <SelectValue placeholder="Filter by posting..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Postings</SelectItem>
            {postings.map(p => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">Select 2–3 candidates to compare side-by-side</p>
        {selectedIds.length >= 2 && (
          <Button size="sm" className="rounded-xl gap-2 ml-auto" onClick={() => setSelectedIds(prev => [...prev])}>
            Compare {selectedIds.length} <ArrowRight className="w-3 h-3" />
          </Button>
        )}
      </div>

      {/* Candidate list */}
      {sorted.length === 0 ? (
        <div className="bg-card border border-dashed border-border rounded-2xl p-12 text-center">
          <Users className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
          <p className="text-muted-foreground">No applicants for this posting</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((a, i) => {
            const isSelected = selectedIds.includes(a.id);
            return (
              <div
                key={a.id}
                onClick={() => toggleSelect(a.id)}
                className={`flex items-center gap-4 px-4 py-3 rounded-2xl border cursor-pointer transition-all ${isSelected ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/30"}`}
              >
                {/* Rank */}
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                  {isSelected ? "✓" : i + 1}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-foreground">{a.first_name} {a.last_name}</p>
                  <p className="text-xs text-muted-foreground">{a.job_title} · {a.source}</p>
                </div>

                {/* Stage */}
                <Badge className={`text-xs hidden sm:inline-flex ${STAGE_COLORS[a.stage] || ""}`}>{a.stage}</Badge>

                {/* Stars */}
                <div className="flex gap-0.5 shrink-0">
                  {[1, 2, 3, 4, 5].map(n => (
                    <Star key={n} className={`w-3.5 h-3.5 ${n <= (a.rating || 0) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/20"}`} />
                  ))}
                </div>

                {/* Indicators */}
                <div className="flex gap-1 shrink-0">
                  {a.resume_url && <span title="Has resume"><FileText className="w-3.5 h-3.5 text-blue-400" /></span>}
                  {a.cover_letter && <span title="Has cover letter"><MessageSquare className="w-3.5 h-3.5 text-purple-400" /></span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedIds.length >= 2 && (
        <div className="sticky bottom-4">
          <Button className="w-full rounded-xl gap-2 shadow-lg" onClick={() => setSelectedIds(prev => [...prev])}>
            <ArrowRight className="w-4 h-4" /> Compare {selectedIds.length} Selected Candidates
          </Button>
        </div>
      )}
    </div>
  );
}