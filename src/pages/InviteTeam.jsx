import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { UserPlus, Mail, CheckCircle, Users, ChevronRight, Copy, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Link } from "react-router-dom";

const ROLE_OPTIONS = {
  admin: [
    { value: "admin", label: "Admin", desc: "Full platform access" },
    { value: "manager", label: "Manager", desc: "Operations & financials" },
    { value: "kitchen", label: "Kitchen", desc: "Kitchen ops & recipes" },
    { value: "foh", label: "FOH", desc: "Front of house tools" },
    { value: "user", label: "Staff", desc: "Basic access" },
  ],
  manager: [
    { value: "kitchen", label: "Kitchen", desc: "Kitchen ops & recipes" },
    { value: "foh", label: "FOH", desc: "Front of house tools" },
    { value: "user", label: "Staff", desc: "Basic access" },
  ],
  default: [
    { value: "user", label: "Staff", desc: "Basic access" },
  ],
};

const ROLE_COLORS = {
  admin: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  manager: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  kitchen: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  foh: "bg-green-500/20 text-green-400 border-green-500/30",
  user: "bg-muted text-muted-foreground border-border",
};

export default function InviteTeam() {
  const qc = useQueryClient();
  const [currentUser, setCurrentUser] = useState(null);
  const [invites, setInvites] = useState([{ email: "", role: "user" }]);
  const [sent, setSent] = useState([]);

  useEffect(() => {
    base44.auth.me().then(setCurrentUser).catch(() => {});
  }, []);

  const role = currentUser?.role || "user";
  const roleOptions = ROLE_OPTIONS[role] || ROLE_OPTIONS.default;

  // People invited by this user (stored on their profile)
  const myInvitedUsers = useQuery({
    queryKey: ["my-invited-users", currentUser?.id],
    queryFn: () => base44.entities.User.filter({ invited_by: currentUser?.id }),
    enabled: !!currentUser?.id,
  });

  const inviteMutation = useMutation({
    mutationFn: async (inviteList) => {
      const results = [];
      for (const inv of inviteList) {
        if (!inv.email) continue;
        await base44.users.inviteUser(inv.email, inv.role);
        results.push(inv.email);
      }
      return results;
    },
    onSuccess: (emails) => {
      toast.success(`Invitation${emails.length > 1 ? "s" : ""} sent to ${emails.join(", ")}`);
      setSent(prev => [...prev, ...emails]);
      setInvites([{ email: "", role: "user" }]);
      qc.invalidateQueries({ queryKey: ["my-invited-users"] });
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const addRow = () => setInvites(prev => [...prev, { email: "", role: "user" }]);
  const removeRow = (i) => setInvites(prev => prev.filter((_, idx) => idx !== i));
  const updateRow = (i, field, value) => setInvites(prev => prev.map((inv, idx) => idx === i ? { ...inv, [field]: value } : inv));

  const canSend = invites.some(inv => inv.email.includes("@"));

  return (
    <div className="min-h-screen bg-background p-6 md:p-10 max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Invite Your Team</h1>
        <p className="text-muted-foreground mt-1">
          Invite colleagues to join The Pass. They'll be added under your oversight.
        </p>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 bg-primary/10 border border-primary/20 rounded-xl p-4">
        <Info className="w-4 h-4 text-primary mt-0.5 shrink-0" />
        <div className="text-sm">
          <p className="font-medium text-foreground">How invitations work</p>
          <p className="text-muted-foreground mt-0.5">
            Each person you invite will receive an email to create their account. Once they join, they'll appear in your team list.
            {role !== "admin" && " You can invite staff members to collaborate with you."}
          </p>
        </div>
      </div>

      {/* Invite Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserPlus className="w-4 h-4 text-primary" /> Send Invitations
          </CardTitle>
          <CardDescription>Add email addresses and assign roles for each person.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {invites.map((inv, i) => (
            <div key={i} className="flex gap-2 items-end flex-wrap sm:flex-nowrap">
              <div className="flex-1 min-w-0">
                <Label className="text-xs mb-1 block">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input
                    type="email"
                    placeholder="colleague@restaurant.com"
                    value={inv.email}
                    onChange={e => updateRow(i, "email", e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="w-full sm:w-40">
                <Label className="text-xs mb-1 block">Role</Label>
                <Select value={inv.role} onValueChange={v => updateRow(i, "role", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {roleOptions.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>
                        <div>
                          <span className="font-medium">{opt.label}</span>
                          <span className="text-muted-foreground text-xs ml-2">{opt.desc}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {invites.length > 1 && (
                <Button variant="ghost" size="icon" onClick={() => removeRow(i)} className="text-muted-foreground hover:text-destructive shrink-0">
                  ×
                </Button>
              )}
            </div>
          ))}

          <div className="flex items-center justify-between pt-2">
            <Button variant="ghost" size="sm" onClick={addRow} className="text-xs gap-1.5 text-muted-foreground">
              + Add another
            </Button>
            <Button
              onClick={() => inviteMutation.mutate(invites.filter(i => i.email))}
              disabled={!canSend || inviteMutation.isPending}
              className="gap-2"
            >
              {inviteMutation.isPending ? "Sending..." : (
                <><Mail className="w-4 h-4" /> Send {invites.filter(i => i.email).length > 1 ? `${invites.filter(i => i.email).length} Invites` : "Invite"}</>
              )}
            </Button>
          </div>

          {/* Recently sent in this session */}
          {sent.length > 0 && (
            <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3 space-y-1">
              {sent.map(email => (
                <div key={email} className="flex items-center gap-2 text-sm text-green-400">
                  <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                  Invitation sent to <span className="font-medium">{email}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Role Reference */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Role Permissions Reference</CardTitle>
          <CardDescription>What each role can access in The Pass.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {roleOptions.map(opt => (
              <div key={opt.value} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div>
                  <Badge className={`text-xs border ${ROLE_COLORS[opt.value]}`}>{opt.label}</Badge>
                  <span className="text-sm text-muted-foreground ml-3">{opt.desc}</span>
                </div>
              </div>
            ))}
          </div>
          {(role === "admin" || role === "manager") && (
            <p className="text-xs text-muted-foreground mt-4 flex items-center gap-1">
              For detailed permissions, visit{" "}
              <Link to="/user-permissions" className="text-primary hover:underline flex items-center gap-0.5">
                User Permissions <ChevronRight className="w-3 h-3" />
              </Link>
            </p>
          )}
        </CardContent>
      </Card>

      {/* Team members you've invited */}
      {myInvitedUsers.data?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="w-4 h-4 text-primary" /> People You've Invited
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {myInvitedUsers.data.map(u => (
                <div key={u.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                      {u.full_name?.charAt(0) || u.email?.charAt(0) || "?"}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{u.full_name || "Pending"}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </div>
                  </div>
                  <Badge className={`text-xs border ${ROLE_COLORS[u.role] || ROLE_COLORS.user}`}>
                    {u.role || "user"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}