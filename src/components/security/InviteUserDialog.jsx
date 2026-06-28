import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Info, UserPlus, Mail } from "lucide-react";
import { toast } from "sonner";
import { logAuditEvent } from "@/lib/auditLogger";
import { ROLE_LABELS, ROLE_HIERARCHY, canManageRole } from "@/hooks/useRole";

export default function InviteUserDialog({ open, onOpenChange, venues, currentUser }) {
  // Derive invitable roles from the single source of truth (canManageRole)
  const invitableRoles = ROLE_HIERARCHY.filter(r => canManageRole(currentUser?.role, r));

  const qc = useQueryClient();
  const [form, setForm] = useState({
    email: "",
    role: "employee",
    location_ids: [],
    primary_location_id: "",
  });

  const invite = useMutation({
    mutationFn: async (data) => {
      // Server-side guard: verify role is one the current user can actually assign
      if (!canManageRole(currentUser?.role, data.role)) {
        throw new Error("You don't have permission to assign this role.");
      }
      await base44.users.inviteUser(data.email, data.role);
    },
    onSuccess: async () => {
      await logAuditEvent({
        actor: currentUser,
        action: "invite_user",
        description: `Invited ${form.email} as ${ROLE_LABELS[form.role]}`,
        severity: "info",
        metadata: { email: form.email, role: form.role, location_ids: form.location_ids },
      });
      toast.success(`Invitation sent to ${form.email}`);
      qc.invalidateQueries({ queryKey: ["users"] });
      onOpenChange(false);
      setForm({ email: "", role: "employee", location_ids: [], primary_location_id: "" });
    },
    onError: (e) => toast.error(`Failed to invite: ${e.message}`)
  });

  const toggleLocation = (id) => {
    setForm(prev => {
      const has = prev.location_ids.includes(id);
      const next = has ? prev.location_ids.filter(l => l !== id) : [...prev.location_ids, id];
      return { ...prev, location_ids: next, primary_location_id: next[0] || "" };
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-primary" /> Invite Team Member
          </DialogTitle>
          <DialogDescription>They'll receive an email to create their account.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          <div className="flex items-start gap-2 bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-xs text-blue-300">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <p>New team members start with <strong>basic access only</strong>. You can adjust their permissions after they join.</p>
          </div>

          <div>
            <Label>Email Address *</Label>
            <div className="relative mt-1">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="employee@restaurant.com" className="pl-9" />
            </div>
          </div>

          <div>
            <Label>Role *</Label>
            <Select value={form.role} onValueChange={v => setForm({ ...form, role: v })}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {invitableRoles.map(r => (
                  <SelectItem key={r} value={r}>
                    {ROLE_LABELS[r]}
                    <span className="ml-2 text-xs text-muted-foreground">
                      {r === "director" && "— Cross-location operations"}
                      {r === "general_manager" && "— Full location management"}
                      {r === "manager" && "— Daily operations"}
                      {r === "employee" && "— Basic access"}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {venues.length > 0 && (
            <div>
              <Label>Location Access</Label>
              <p className="text-xs text-muted-foreground mb-2 mt-0.5">Leave all unchecked to grant access to all locations.</p>
              <div className="space-y-2 max-h-40 overflow-y-auto border border-border rounded-xl p-3">
                {venues.map(v => (
                  <label key={v.id} className="flex items-center gap-2.5 cursor-pointer hover:bg-muted/30 rounded-lg px-1 py-0.5">
                    <Checkbox checked={form.location_ids.includes(v.id)} onCheckedChange={() => toggleLocation(v.id)} />
                    <span className="text-sm">{v.name}</span>
                    {form.primary_location_id === v.id && (
                      <Badge className="text-[10px] px-1.5 py-0 ml-auto bg-primary/10 text-primary border-primary/20 border">Primary</Badge>
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={() => invite.mutate(form)} disabled={!form.email || invite.isPending} className="gap-2">
              {invite.isPending ? "Sending..." : <><UserPlus className="w-4 h-4" /> Send Invitation</>}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}