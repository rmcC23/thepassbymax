import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, Loader2, Bug, Lightbulb, CreditCard, HelpCircle, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = [
  { value: "bug", label: "Bug Report", icon: Bug, color: "text-red-400" },
  { value: "feature_request", label: "Feature Request", icon: Lightbulb, color: "text-amber-400" },
  { value: "billing", label: "Billing Question", icon: CreditCard, color: "text-blue-400" },
  { value: "account", label: "Account Help", icon: HelpCircle, color: "text-violet-400" },
  { value: "general", label: "General Question", icon: HelpCircle, color: "text-muted-foreground" },
];

const PRIORITIES = [
  { value: "low", label: "Low — cosmetic or minor" },
  { value: "normal", label: "Normal — affects workflow" },
  { value: "high", label: "High — blocking my team" },
  { value: "urgent", label: "Urgent — platform down" },
];

export default function SubmitTicket({ isBugReport = false, onSuccess }) {
  const [form, setForm] = useState({
    subject: "",
    category: isBugReport ? "bug" : "general",
    priority: "normal",
    description: "",
    steps_to_reproduce: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const isBug = form.category === "bug";

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.subject.trim() || !form.description.trim()) {
      toast.error("Please fill in the subject and description.");
      return;
    }
    setSubmitting(true);
    try {
      const user = await base44.auth.me();
      const ticketNum = `TKT-${Date.now().toString().slice(-6)}`;
      await base44.entities.SupportTicket.create({
        ticket_number: ticketNum,
        subject: form.subject,
        description: form.description,
        category: form.category,
        priority: form.priority,
        steps_to_reproduce: form.steps_to_reproduce || undefined,
        status: "open",
        submitter_id: user?.id,
        submitter_name: user?.full_name || "Unknown",
        submitter_email: user?.email || "",
        browser_info: navigator.userAgent,
      });
      setSubmitted(true);
      setForm({ subject: "", category: "general", priority: "normal", description: "", steps_to_reproduce: "" });
      if (onSuccess) onSuccess(ticketNum);
    } catch (err) {
      toast.error("Failed to submit ticket: " + err.message);
    }
    setSubmitting(false);
  }

  if (submitted) {
    return (
      <div className="bg-card border border-emerald-500/30 rounded-2xl p-8 text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
        <h3 className="font-semibold text-foreground">Ticket Submitted!</h3>
        <p className="text-sm text-muted-foreground">Our team will review your ticket and respond within 1 business day. You can track its status in the My Tickets tab.</p>
        <Button size="sm" onClick={() => setSubmitted(false)} variant="outline">Submit Another</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Category */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Category</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CATEGORIES.map(cat => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => setForm(f => ({ ...f, category: cat.value }))}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium text-left transition-all ${form.category === cat.value ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:border-primary/40"}`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${cat.color}`} />
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Priority */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Priority</label>
        <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {PRIORITIES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Subject */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Subject *</label>
        <Input
          placeholder="Brief description of your issue"
          value={form.subject}
          onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
          required
        />
      </div>

      {/* Description */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Description *</label>
        <Textarea
          placeholder={isBug ? "What happened? What did you expect to happen?" : "Tell us more about your question or issue..."}
          className="min-h-[100px] resize-none"
          value={form.description}
          onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          required
        />
      </div>

      {/* Steps to reproduce — only for bugs */}
      {isBug && (
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Steps to Reproduce</label>
          <Textarea
            placeholder="1. Go to...\n2. Click on...\n3. See error"
            className="min-h-[80px] resize-none font-mono text-xs"
            value={form.steps_to_reproduce}
            onChange={e => setForm(f => ({ ...f, steps_to_reproduce: e.target.value }))}
          />
        </div>
      )}

      {form.priority === "urgent" && (
        <div className="flex items-start gap-2 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-xs text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-px" />
          For urgent platform outages, email us directly at support@thepass.app for the fastest response.
        </div>
      )}

      <Button type="submit" className="w-full gap-2" disabled={submitting}>
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
        {submitting ? "Submitting..." : "Submit Ticket"}
      </Button>
    </form>
  );
}