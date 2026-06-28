import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Briefcase, Users, Star, Phone, Mail, ExternalLink, ChevronRight, GitCompare } from "lucide-react";
import JobPostingForm from "@/components/ats/JobPostingForm";
import ApplicantCard from "@/components/ats/ApplicantCard";
import ApplicantForm from "@/components/ats/ApplicantForm";
import ResumeCompare from "@/components/ats/ResumeCompare";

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

export default function ApplicantTracking() {
  const qc = useQueryClient();
  const [view, setView] = useState("pipeline"); // pipeline | postings | compare
  const [showPostingForm, setShowPostingForm] = useState(false);
  const [showApplicantForm, setShowApplicantForm] = useState(false);
  const [selectedPosting, setSelectedPosting] = useState(null);
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [filterPosting, setFilterPosting] = useState("all");

  const { data: postings = [] } = useQuery({
    queryKey: ["job-postings"],
    queryFn: () => base44.entities.JobPosting.list("-created_date"),
  });

  const { data: applicants = [] } = useQuery({
    queryKey: ["applicants"],
    queryFn: () => base44.entities.Applicant.list("-created_date"),
  });

  const updateApplicant = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Applicant.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["applicants"] }),
  });

  const deletePosting = useMutation({
    mutationFn: (id) => base44.entities.JobPosting.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["job-postings"] }),
  });

  const filteredApplicants = filterPosting === "all"
    ? applicants
    : applicants.filter(a => a.job_posting_id === filterPosting);

  const byStage = STAGES.reduce((acc, s) => {
    acc[s] = filteredApplicants.filter(a => a.stage === s);
    return acc;
  }, {});

  const activePostings = postings.filter(p => p.status === "Active");

  return (
    <div className="p-6 md:p-10 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Applicant Tracking</h1>
          <p className="text-muted-foreground mt-1">{activePostings.length} active postings · {applicants.length} total applicants</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowApplicantForm(true)}>
            <Users className="w-4 h-4" /> Add Applicant
          </Button>
          <Button onClick={() => { setSelectedPosting(null); setShowPostingForm(true); }}>
            <Plus className="w-4 h-4" /> New Job Posting
          </Button>
        </div>
      </div>

      {/* View Toggle */}
      <div className="flex gap-1 bg-muted rounded-xl p-1 w-fit">
        {[
          { key: "pipeline", label: "Candidate Pipeline" },
          { key: "postings", label: "Job Postings" },
          { key: "compare", label: "Compare Resumes" },
        ].map(({ key, label }) => (
          <button key={key} onClick={() => setView(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${view === key ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
            {label}
          </button>
        ))}
      </div>

      {/* Pipeline View */}
      {view === "pipeline" && (
        <div className="space-y-4">
          {/* Filter */}
          <Select value={filterPosting} onValueChange={setFilterPosting}>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="Filter by posting" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Postings</SelectItem>
              {postings.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Kanban Board */}
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-4 min-w-max">
              {STAGES.map(stage => (
                <div key={stage} className="w-64 flex-shrink-0">
                  <div className={`flex items-center justify-between px-3 py-2 rounded-xl border mb-3 ${STAGE_COLORS[stage]}`}>
                    <span className="text-sm font-semibold">{stage}</span>
                    <span className="text-xs font-bold">{byStage[stage]?.length || 0}</span>
                  </div>
                  <div className="space-y-2">
                    {byStage[stage]?.map(applicant => (
                      <ApplicantCard
                        key={applicant.id}
                        applicant={applicant}
                        onClick={() => setSelectedApplicant(applicant)}
                        onStageChange={(stage) => updateApplicant.mutate({ id: applicant.id, data: { stage } })}
                      />
                    ))}
                    {byStage[stage]?.length === 0 && (
                      <div className="border border-dashed border-border rounded-xl p-4 text-center text-xs text-muted-foreground">
                        No candidates
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Postings View */}
      {view === "postings" && (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {postings.map(posting => {
            const count = applicants.filter(a => a.job_posting_id === posting.id).length;
            return (
              <Card key={posting.id} className="hover:border-primary/30 transition-colors cursor-pointer" onClick={() => { setSelectedPosting(posting); setShowPostingForm(true); }}>
                <CardContent className="pt-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-foreground">{posting.title}</p>
                      <p className="text-xs text-muted-foreground">{posting.department} · {posting.employment_type}</p>
                    </div>
                    <Badge variant="outline" className={
                      posting.status === "Active" ? "text-green-400 border-green-500/30 bg-green-500/10" :
                      posting.status === "Closed" ? "text-red-400 border-red-500/30 bg-red-500/10" :
                      "text-yellow-400 border-yellow-500/30 bg-yellow-500/10"
                    }>{posting.status}</Badge>
                  </div>
                  {posting.pay_range_min && (
                    <p className="text-sm text-muted-foreground">${posting.pay_range_min} – ${posting.pay_range_max}/hr</p>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Users className="w-3 h-3" /> {count} applicants
                    </span>
                    <div className="flex gap-2 text-xs text-muted-foreground">
                      {posting.auto_post_indeed && <span>Indeed</span>}
                      {posting.auto_post_linkedin && <span>LinkedIn</span>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {postings.length === 0 && (
            <div className="col-span-3 bg-card border border-dashed border-border rounded-2xl p-12 text-center">
              <Briefcase className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
              <p className="text-muted-foreground font-medium">No job postings yet</p>
              <Button className="mt-4" onClick={() => setShowPostingForm(true)}><Plus className="w-4 h-4" /> Create First Posting</Button>
            </div>
          )}
        </div>
      )}

      {/* Compare View */}
      {view === "compare" && (
        <ResumeCompare
          postings={postings}
          applicants={applicants}
          onUpdate={(id, data) => updateApplicant.mutate({ id, data })}
        />
      )}

      {/* Applicant Detail Dialog */}
      {selectedApplicant && (
        <Dialog open={!!selectedApplicant} onOpenChange={() => setSelectedApplicant(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{selectedApplicant.first_name} {selectedApplicant.last_name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{selectedApplicant.email}</span>
                {selectedApplicant.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{selectedApplicant.phone}</span>}
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-muted-foreground text-xs">Position</p><p className="font-medium">{selectedApplicant.job_title}</p></div>
                <div><p className="text-muted-foreground text-xs">Source</p><p className="font-medium">{selectedApplicant.source}</p></div>
                <div><p className="text-muted-foreground text-xs">Applied</p><p className="font-medium">{selectedApplicant.applied_date || selectedApplicant.created_date?.slice(0,10)}</p></div>
                <div><p className="text-muted-foreground text-xs">Stage</p>
                  <Select value={selectedApplicant.stage} onValueChange={(stage) => {
                    updateApplicant.mutate({ id: selectedApplicant.id, data: { stage } });
                    setSelectedApplicant(prev => ({ ...prev, stage }));
                  }}>
                    <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{STAGES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              {selectedApplicant.notes && (
                <div><p className="text-xs text-muted-foreground mb-1">Notes</p><p className="text-sm">{selectedApplicant.notes}</p></div>
              )}
              {selectedApplicant.resume_url && (
                <a href={selectedApplicant.resume_url} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" className="w-full"><ExternalLink className="w-3 h-3" /> View Resume</Button>
                </a>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      <JobPostingForm open={showPostingForm} onClose={() => { setShowPostingForm(false); setSelectedPosting(null); }} posting={selectedPosting} />
      <ApplicantForm open={showApplicantForm} onClose={() => setShowApplicantForm(false)} postings={postings} />
    </div>
  );
}