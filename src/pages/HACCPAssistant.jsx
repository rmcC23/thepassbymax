import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Plus, Sparkles, Loader2, ShieldCheck, Trash2, Eye, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

const PROCESS_TYPES = ["No Cook", "Same Day", "Complex"];

export default function HACCPAssistant() {
  const [showCreate, setShowCreate] = useState(false);
  const [showView, setShowView] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [form, setForm] = useState({ title: "", food_item: "", process_type: "", additional_context: "" });
  const [generated, setGenerated] = useState(null);
  const queryClient = useQueryClient();

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ["haccp-plans"],
    queryFn: () => base44.entities.HACCPPlan.list("-created_date", 50),
  });

  const createPlan = useMutation({
    mutationFn: (data) => base44.entities.HACCPPlan.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["haccp-plans"] }); setShowCreate(false); setGenerated(null); },
  });

  const deletePlan = useMutation({
    mutationFn: (id) => base44.entities.HACCPPlan.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["haccp-plans"] }),
  });

  const generatePlan = async () => {
    setGenerating(true);
    const prompt = `You are a certified food safety expert (HACCP certified). Create a complete, professional HACCP plan.

Food Item/Process: ${form.food_item}
Process Type: ${form.process_type}
Additional context: ${form.additional_context || "Standard commercial kitchen operation"}

Generate a complete HACCP plan following the 7 HACCP principles:
1. Hazard Analysis
2. Critical Control Points (CCPs)
3. Critical Limits
4. Monitoring Procedures
5. Corrective Actions
6. Verification Procedures
7. Record Keeping

Include specific temperatures, times, pH levels, and water activity as applicable. Be thorough and FDA/USDA compliant.`;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          hazards: { type: "string" },
          critical_control_points: { type: "string" },
          critical_limits: { type: "string" },
          monitoring_procedures: { type: "string" },
          corrective_actions: { type: "string" },
          verification: { type: "string" },
          record_keeping: { type: "string" },
        }
      }
    });
    setGenerated(result);
    setGenerating(false);
  };

  const handleSave = (e) => {
    e.preventDefault();
    createPlan.mutate({
      title: form.title || `HACCP - ${form.food_item}`,
      food_item: form.food_item,
      process_type: form.process_type,
      status: "Active",
      review_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      ...generated,
    });
  };

  const statusColors = { Draft: "secondary", Active: "default", "Under Review": "outline", Archived: "secondary" };

  const sections = [
    ["Biological, Chemical and Physical Hazards", "hazards"],
    ["Critical Control Points", "critical_control_points"],
    ["Critical Limits", "critical_limits"],
    ["Monitoring Procedures", "monitoring_procedures"],
    ["Corrective Actions", "corrective_actions"],
    ["Verification", "verification"],
    ["Record Keeping", "record_keeping"],
  ];

  const exportToWord = (plan) => {
    const content = sections
      .filter(([, key]) => plan[key])
      .map(([label, key]) => `<h2>${label}</h2><p>${plan[key].replace(/\n/g, "<br/>")}</p>`)
      .join("");
    const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'><head><meta charset='utf-8'/><title>${plan.title}</title></head><body><h1>${plan.title}</h1><p><strong>Food Item:</strong> ${plan.food_item || ""}</p><p><strong>Process Type:</strong> ${plan.process_type || ""}</p><p><strong>Review Date:</strong> ${plan.review_date || ""}</p><hr/>${content}</body></html>`;
    const blob = new Blob([html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${plan.title}.doc`; a.click();
    URL.revokeObjectURL(url);
  };

  const exportToExcel = (plan) => {
    const rows = sections
      .filter(([, key]) => plan[key])
      .map(([label, key]) => `<tr><td><b>${label}</b></td><td>${plan[key].replace(/\n/g, " | ")}</td></tr>`)
      .join("");
    const html = `<html><head><meta charset='utf-8'/></head><body><table><tr><th colspan='2'>${plan.title}</th></tr><tr><td>Food Item</td><td>${plan.food_item || ""}</td></tr><tr><td>Process Type</td><td>${plan.process_type || ""}</td></tr><tr><td>Review Date</td><td>${plan.review_date || ""}</td></tr>${rows}</table></body></html>`;
    const blob = new Blob([html], { type: "application/vnd.ms-excel" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${plan.title}.xls`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">HACCP and Food Safety</h1>
          <p className="text-muted-foreground text-sm mt-1">AI-generated HACCP plans for your kitchen operations</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => { setShowCreate(true); setGenerated(null); setForm({ title: "", food_item: "", process_type: "", additional_context: "" }); }}>
          <Plus className="w-4 h-4" /> New HACCP Plan
        </Button>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-800">
        <strong>Important:</strong> AI-generated HACCP plans are a starting point. Always have them reviewed by a certified food safety professional before implementation.
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
      ) : plans.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-16 text-center">
          <ShieldCheck className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="font-heading font-semibold text-foreground mb-2">No HACCP plans yet</p>
          <Button className="rounded-xl gap-2 mt-3" onClick={() => setShowCreate(true)}><Plus className="w-4 h-4" /> Create First Plan</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <div key={plan.id} className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-3 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-foreground text-sm">{plan.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{plan.food_item}</p>
                </div>
                <Badge variant={statusColors[plan.status] || "secondary"} className="text-xs shrink-0">{plan.status}</Badge>
              </div>
              {plan.process_type && <Badge variant="outline" className="text-xs w-fit">{plan.process_type} Process</Badge>}
              {plan.review_date && <p className="text-xs text-muted-foreground">Review: {plan.review_date}</p>}
              <div className="flex gap-2 mt-auto pt-2">
                <Button variant="outline" size="sm" className="rounded-xl flex-1 gap-1" onClick={() => setShowView(plan)}><Eye className="w-3.5 h-3.5" /> View Plan</Button>
                <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:text-destructive" onClick={() => deletePlan.mutate(plan.id)}><Trash2 className="w-4 h-4" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-xl">Create HACCP Plan</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Food Item / Process *</Label><Input required value={form.food_item} onChange={(e) => setForm({...form, food_item: e.target.value})} className="rounded-xl mt-1" placeholder="e.g. Grilled Chicken" /></div>
              <div>
                <Label>Process Type</Label>
                <Select value={form.process_type} onValueChange={(v) => setForm({...form, process_type: v})}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{PROCESS_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Additional Context</Label><Textarea value={form.additional_context} onChange={(e) => setForm({...form, additional_context: e.target.value})} className="rounded-xl mt-1" rows={2} placeholder="Kitchen setup, volume, special considerations..." /></div>
            <Button type="button" className="w-full rounded-xl gap-2 h-11" onClick={generatePlan} disabled={generating || !form.food_item}>
              {generating ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating HACCP Plan...</> : <><Sparkles className="w-4 h-4" /> Generate with AI</>}
            </Button>
            {generated && (
              <>
                <div><Label>Plan Title</Label><Input value={form.title || `HACCP - ${form.food_item}`} onChange={(e) => setForm({...form, title: e.target.value})} className="rounded-xl mt-1" /></div>
                {[
                  ["Hazards Identified", "hazards"],
                  ["Critical Control Points", "critical_control_points"],
                  ["Critical Limits", "critical_limits"],
                  ["Monitoring Procedures", "monitoring_procedures"],
                  ["Corrective Actions", "corrective_actions"],
                  ["Verification", "verification"],
                  ["Record Keeping", "record_keeping"]
                ].map(([label, key]) => (
                  <div key={key}>
                    <Label>{label}</Label>
                    <Textarea value={generated[key] || ""} onChange={(e) => setGenerated({...generated, [key]: e.target.value})} className="rounded-xl mt-1 text-sm" rows={3} />
                  </div>
                ))}
                <div className="flex justify-end gap-3 pt-2">
                  <Button type="button" variant="outline" className="rounded-xl" onClick={() => setShowCreate(false)}>Cancel</Button>
                  <Button type="submit" className="rounded-xl" disabled={createPlan.isPending}>Save HACCP Plan</Button>
                </div>
              </>
            )}
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!showView} onOpenChange={() => setShowView(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{showView?.title}</DialogTitle>
            <div className="flex gap-2 mt-1">{showView?.process_type && <Badge variant="outline">{showView.process_type} Process</Badge>}</div>
          </DialogHeader>
          <div className="flex gap-2 mb-4">
            <Button variant="outline" size="sm" className="rounded-xl gap-2" onClick={() => exportToWord(showView)}>
              <FileText className="w-3.5 h-3.5" /> Export to Word
            </Button>
            <Button variant="outline" size="sm" className="rounded-xl gap-2" onClick={() => exportToExcel(showView)}>
              <FileText className="w-3.5 h-3.5" /> Export to Excel
            </Button>
          </div>
          <div className="space-y-4">
            {sections.map(([label, key]) => showView?.[key] && (
              <div key={key} className="border border-border rounded-xl p-4">
                <h4 className="font-heading font-semibold text-sm text-foreground mb-2">{label}</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{showView[key]}</p>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}