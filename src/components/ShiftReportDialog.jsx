import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Star, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const STAFFING_OPTIONS = ["Yes", "Understaffed", "Overstaffed"];

export default function ShiftReportDialog({ open, onClose, entry, user }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [whatWentWell, setWhatWentWell] = useState("");
  const [challenges, setChallenges] = useState("");
  const [suggestions, setSuggestions] = useState("");
  const [staffing, setStaffing] = useState("Yes");
  const [flagManager, setFlagManager] = useState(false);
  const [flagDetails, setFlagDetails] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async () => {
    setSaving(true);
    await base44.entities.ShiftReport.create({
      employee_name: user?.full_name || entry?.employee_name,
      employee_id: user?.id || entry?.employee_id,
      time_entry_id: entry?.id,
      date: entry?.date,
      shift_start: entry?.clock_in,
      shift_end: entry?.clock_out,
      hours_worked: entry?.hours_worked,
      overall_rating: rating,
      what_went_well: whatWentWell,
      challenges,
      suggestions,
      staffing_adequate: staffing,
      would_flag_manager: flagManager,
      flag_details: flagDetails,
    });
    setSaving(false);
    setDone(true);
  };

  const handleSkip = () => onClose();

  if (done) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-sm text-center space-y-4 py-10">
          <CheckCircle2 className="w-14 h-14 text-green-400 mx-auto" />
          <h2 className="font-display text-xl font-bold text-foreground">Thanks for your feedback!</h2>
          <p className="text-muted-foreground text-sm">Your shift report has been submitted. See you next time!</p>
          <Button className="w-full rounded-xl" onClick={onClose}>Done</Button>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">End of Shift Report</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Shift: {entry?.clock_in} – {entry?.clock_out} · {entry?.hours_worked} hrs
          </p>
        </DialogHeader>

        <div className="space-y-5 pt-1">
          {/* Star rating */}
          <div>
            <Label className="text-sm font-medium">How did your shift go overall?</Label>
            <div className="flex gap-1 mt-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  onMouseEnter={() => setHoverRating(n)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(n)}
                  className="p-1 transition-transform hover:scale-110"
                >
                  <Star
                    className={cn(
                      "w-8 h-8 transition-colors",
                      n <= (hoverRating || rating) ? "fill-primary text-primary" : "text-muted-foreground"
                    )}
                  />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                {["", "Rough shift", "Below average", "Average", "Good shift", "Great shift!"][rating]}
              </p>
            )}
          </div>

          {/* What went well */}
          <div>
            <Label className="text-sm">What went well? <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <textarea
              value={whatWentWell}
              onChange={e => setWhatWentWell(e.target.value)}
              rows={2}
              placeholder="e.g. Great teamwork on the line, smooth service..."
              className="mt-1 w-full rounded-xl bg-input border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          {/* Challenges */}
          <div>
            <Label className="text-sm">Any challenges or issues? <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <textarea
              value={challenges}
              onChange={e => setChallenges(e.target.value)}
              rows={2}
              placeholder="e.g. Short-staffed during dinner rush, equipment down..."
              className="mt-1 w-full rounded-xl bg-input border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          {/* Staffing */}
          <div>
            <Label className="text-sm">Was staffing adequate?</Label>
            <div className="flex gap-2 mt-2 flex-wrap">
              {STAFFING_OPTIONS.map(o => (
                <button
                  key={o}
                  onClick={() => setStaffing(o)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors",
                    staffing === o
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border text-muted-foreground hover:border-primary/50"
                  )}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>

          {/* Flag manager */}
          <div>
            <Label className="text-sm">Anything a manager should know right away?</Label>
            <div className="flex gap-2 mt-2">
              {[false, true].map(v => (
                <button
                  key={String(v)}
                  onClick={() => setFlagManager(v)}
                  className={cn(
                    "px-4 py-1.5 rounded-xl border text-xs font-medium transition-colors",
                    flagManager === v
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border text-muted-foreground hover:border-primary/50"
                  )}
                >
                  {v ? "Yes — flag it" : "No, all good"}
                </button>
              ))}
            </div>
            {flagManager && (
              <textarea
                value={flagDetails}
                onChange={e => setFlagDetails(e.target.value)}
                rows={2}
                placeholder="Describe what the manager should know..."
                className="mt-2 w-full rounded-xl bg-input border border-destructive/50 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring"
              />
            )}
          </div>

          {/* Suggestions */}
          <div>
            <Label className="text-sm">Any suggestions for improvement? <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <textarea
              value={suggestions}
              onChange={e => setSuggestions(e.target.value)}
              rows={2}
              placeholder="Ideas to make future shifts run better..."
              className="mt-1 w-full rounded-xl bg-input border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <Button variant="ghost" className="flex-1 rounded-xl text-muted-foreground" onClick={handleSkip}>
              Skip
            </Button>
            <Button className="flex-1 rounded-xl gap-2" onClick={handleSubmit} disabled={saving || rating === 0}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Submit Report
            </Button>
          </div>
          <p className="text-xs text-center text-muted-foreground -mt-2">Rate your shift to submit (required)</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}