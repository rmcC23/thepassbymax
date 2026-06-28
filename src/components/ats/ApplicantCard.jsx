import { Star, ChevronRight } from "lucide-react";

const NEXT_STAGE = {
  New: "Reviewing",
  Reviewing: "Phone Screen",
  "Phone Screen": "Interview",
  Interview: "Offer",
  Offer: "Hired",
};

export default function ApplicantCard({ applicant, onClick, onStageChange }) {
  return (
    <div
      className="bg-card border border-border rounded-xl p-3 cursor-pointer hover:border-primary/30 transition-colors space-y-2"
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-foreground">{applicant.first_name} {applicant.last_name}</p>
          <p className="text-xs text-muted-foreground">{applicant.job_title}</p>
        </div>
        {applicant.rating && (
          <div className="flex items-center gap-0.5">
            {Array.from({ length: applicant.rating }).map((_, i) => (
              <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{applicant.source}</span>
        {NEXT_STAGE[applicant.stage] && (
          <button
            onClick={(e) => { e.stopPropagation(); onStageChange(NEXT_STAGE[applicant.stage]); }}
            className="text-xs text-primary flex items-center gap-0.5 hover:underline"
          >
            Move <ChevronRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}