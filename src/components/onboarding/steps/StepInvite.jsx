import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, CheckCircle2, Plus, X, Send } from "lucide-react";
import { toast } from "sonner";
import StepShell from "../StepShell";
import { STEPS } from "../OnboardingProgress";

const ROLES = [
  { value: "manager", label: "Manager — Daily operations" },
  { value: "general_manager", label: "General Manager — Full location" },
  { value: "director", label: "Director — Multi-location" },
  { value: "employee", label: "Employee — Basic access" },
];

export default function StepInvite({ onComplete, onSkip }) {
  const step = STEPS.find(s => s.id === "invite");
  const [invites, setInvites] = useState([{ email: "", role: "manager" }]);
  const [sent, setSent] = useState([]);

  const addRow = () => setInvites(prev => [...prev, { email: "", role: "manager" }]);
  const removeRow = (idx) => setInvites(prev => prev.filter((_, i) => i !== idx));
  const update = (idx, key, val) => setInvites(prev => prev.map((r, i) => i === idx ? { ...r, [key]: val } : r));

  const sendInvites = useMutation({
    mutationFn: async () => {
      const valid = invites.filter(i => i.email.trim() && i.email.includes("@"));
      if (!valid.length) throw new Error("Add at least one valid email");
      const results = [];
      for (const inv of valid) {
        await base44.users.inviteUser(inv.email.trim(), inv.role);
        results.push(inv.email.trim());
      }
      return results;
    },
    onSuccess: (emails) => {
      setSent(emails);
      toast.success(`Invited ${emails.length} team member${emails.length !== 1 ? "s" : ""}`);
    },
    onError: (e) => toast.error(e.message),
  });

  const hasValid = invites.some(i => i.email.trim() && i.email.includes("@"));

  return (
    <StepShell
      step={step}
      title="Invite your managers"
      subtitle="Send login invitations so your team can start using The Pass immediately."
      maxTip="Invite at least one manager who will handle daily scheduling. They'll get an email with login instructions."
      onNext={() => sent.length > 0 ? onComplete(sent) : sendInvites.mutate()}
      onSkip={onSkip}
      nextLoading={sendInvites.isPending}
      nextDisabled={sent.length === 0 && !hasValid}
      nextLabel={sent.length > 0 ? "Continue" : "Send Invitations"}
    >
      {sent.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-emerald-400">Invitations sent!</p>
              <p className="text-xs text-muted-foreground">{sent.join(", ")}</p>
            </div>
          </div>
          <Button variant="outline" className="w-full gap-2" onClick={() => setSent([])}>
            <Plus className="w-4 h-4" /> Invite More
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {invites.map((inv, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="manager@yourrestaurant.com"
                  value={inv.email}
                  onChange={e => update(idx, "email", e.target.value)}
                  className="pl-9 text-sm"
                />
              </div>
              <Select value={inv.role} onValueChange={v => update(idx, "role", v)}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map(r => <SelectItem key={r.value} value={r.value}>{r.label.split(" — ")[0]}</SelectItem>)}
                </SelectContent>
              </Select>
              {invites.length > 1 && (
                <Button variant="ghost" size="icon" className="shrink-0 w-8 h-8 text-muted-foreground hover:text-destructive"
                  onClick={() => removeRow(idx)}>
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          ))}
          <Button variant="outline" className="w-full gap-2 border-dashed text-sm" onClick={addRow}>
            <Plus className="w-4 h-4" /> Add Another
          </Button>
        </div>
      )}
    </StepShell>
  );
}