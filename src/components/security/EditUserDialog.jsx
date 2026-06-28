import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Shield, Building2, Settings, UserX, RotateCcw, Info, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { logAuditEvent } from "@/lib/auditLogger";
import { ROLE_LABELS, ROLE_HIERARCHY, canManageRole, normalizeRole } from "@/hooks/useRole";
import RoleBadge from "./RoleBadge";

const PERMISSION_SECTIONS = [
  { label: "Scheduling", color: "text-blue-400", items: [
    { key: "schedule_manage", label: "Manage schedules" },
    { key: "schedule_delete", label: "Delete schedules" },
    { key: "schedule_labor_targets", label: "Manage labor targets" },
    { key: "schedule_approve_shift_pool", label: "Approve shift pool requests" },
  ]},
  { label: "Employees", color: "text-green-400", items: [
    { key: "employees_add", label: "Add employees" },
    { key: "employees_edit", label: "Edit employee profiles" },
    { key: "employees_deactivate", label: "Deactivate employees" },
    { key: "employees_view_wages", label: "View wages" },
    { key: "employees_approve_timeoff", label: "Approve time off" },
    { key: "employees_manage_roles", label: "Manage roles" },
  ]},
  { label: "Time & Payroll", color: "text-amber-400", items: [
    { key: "timeclock_manage_punches", label: "Manage time punches" },
    { key: "timeclock_close_timesheets", label: "Close timesheets" },
  ]},
  { label: "Reports & Finance", color: "text-cyan-400", items: [
    { key: "reports_run", label: "Run reports" },
    { key: "reports_financials", label: "View financial reports" },
    { key: "reports_tips", label: "Run tip reports" },
  ]},
  { label: "Operations", color: "text-purple-400", items: [
    { key: "sops_manage", label: "Manage SOPs" },
    { key: "meetings_host", label: "Host meetings" },
    { key: "checklists_manage", label: "Manage checklists" },
    { key: "inventory_manage", label: "Manage inventory" },
    { key: "vendor_manage", label: "Manage vendors" },
  ]},
  { label: "Admin", color: "text-rose-400", items: [
    { key: "hiring_manage_postings", label: "Manage job postings" },
    { key: "tips_create_pools", label: "Create tip pools" },
    { key: "payments_process", label: "Process payouts" },
    { key: "integrations_manage", label: "Manage integrations" },
  ]},
];

export default function EditUserDialog({ open, onOpenChange, user, currentUser, venues }) {
  const qc = useQueryClient();

  const [form, setForm] = useState({
    role: "employee",
    is_active: true,
    phone_number: "",
    hire_date: "",
    location_ids: [],
    primary_location_id: "",
    permissions: {},
    deactivation_reason: "",
    notes: "",
  });

  useEffect(() => {
    if (user) {
      setForm({
        role: user.role || "employee",
        is_active: user.is_active !== false,
        phone_number: user.phone_number || "",
        hire_date: user.hire_date || "",
        location_ids: user.location_ids || [],
        primary_location_id: user.primary_location_id || "",
        permissions: user.permissions || {},
        deactivation_reason: "",
        notes: user.notes || "",
      });
    }
  }, [user]);

  // NOTE: definitive isSelf/canEdit are computed after the null guard below
  // These early values are only used to skip mutations if dialog opens transiently
  const _isSelf = user?.id === currentUser?.id;
  const _canEdit = !_isSelf && canManageRole(currentUser?.role, user?.role);

  const updateUser = useMutation({
    mutationFn: ({ id, data }) => base44.entities.User.update(id, data),
    onSuccess: async (_, { data }) => {
      const changes = [];
      if (data.role !== user.role) changes.push({ field: "role", old_value: user.role, new_value: data.role });
      if (data.is_active !== user.is_active) changes.push({ field: "is_active", old_value: String(user.is_active), new_value: String(data.is_active) });

      await logAuditEvent({
        actor: currentUser,
        action: data.role !== user.role ? "change_role" : "change_permissions",
        description: `Updated user ${user.full_name || user.email}`,
        targetUserId: user.id,
        targetUserName: user.full_name || user.email,
        fieldChanges: changes,
        severity: data.role !== user.role ? "warning" : "info",
      });
      toast.success("User updated");
      qc.invalidateQueries({ queryKey: ["users"] });
      onOpenChange(false);
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const deactivateUser = useMutation({
    mutationFn: ({ id }) => base44.entities.User.update(id, {
      is_active: false,
      deactivated_at: new Date().toISOString(),
      deactivated_by: currentUser?.id,
      deactivation_reason: form.deactivation_reason,
    }),
    onSuccess: async () => {
      await logAuditEvent({
        actor: currentUser,
        action: "deactivate_user",
        description: `Deactivated ${user.full_name || user.email}. Reason: ${form.deactivation_reason || "none"}`,
        targetUserId: user.id, targetUserName: user.full_name || user.email, severity: "warning",
      });
      toast.success(`${user.full_name || user.email} deactivated`);
      qc.invalidateQueries({ queryKey: ["users"] });
      onOpenChange(false);
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const reactivateUser = useMutation({
    mutationFn: ({ id }) => base44.entities.User.update(id, {
      is_active: true, deactivated_at: null, deactivated_by: null, deactivation_reason: null,
    }),
    onSuccess: async () => {
      await logAuditEvent({
        actor: currentUser, action: "reactivate_user",
        description: `Reactivated ${user.full_name || user.email}`,
        targetUserId: user.id, targetUserName: user.full_name || user.email, severity: "info",
      });
      toast.success(`${user.full_name || user.email} reactivated`);
      qc.invalidateQueries({ queryKey: ["users"] });
      onOpenChange(false);
    },
  });

  const togglePerm = (key) => {
    setForm(prev => ({ ...prev, permissions: { ...prev.permissions, [key]: !prev.permissions[key] } }));
  };

  const toggleLocation = (id) => {
    setForm(prev => {
      const has = prev.location_ids.includes(id);
      const next = has ? prev.location_ids.filter(l => l !== id) : [...prev.location_ids, id];
      return { ...prev, location_ids: next, primary_location_id: next[0] || "" };
    });
  };

  if (!user) return null;

  // Recompute after null guard — avoids stale user?.role during dialog transition
  const isSelf = user.id === currentUser?.id;
  const canEdit = !isSelf && canManageRole(currentUser?.role, user.role);
  const isActive = user.is_active !== false;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
              {user.full_name?.charAt(0) || user.email?.charAt(0) || "?"}
            </div>
            <div>
              <DialogTitle className="font-display text-lg">{user.full_name || "Pending User"}</DialogTitle>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <RoleBadge role={user.role} />
              <Badge variant={isActive ? "default" : "secondary"} className="text-xs">
                {isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>
        </DialogHeader>

        {/* isSelf/canEdit are the safe post-null-guard values from below the early return */}
        {isSelf && (
          <div className="flex items-start gap-2 bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-sm">
            <Info className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
            <p className="text-blue-300">You cannot edit your own permissions. Ask a higher-level admin.</p>
          </div>
        )}
        {!isSelf && !canEdit && (
          <div className="flex items-start gap-2 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-sm">
            <Info className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
            <p className="text-amber-300">You can only manage users with a lower role than yours.</p>
          </div>
        )}

        {canEdit && (
          <Tabs defaultValue="profile" className="mt-2">
            <TabsList className="grid grid-cols-3 w-full">
              <TabsTrigger value="profile" className="gap-1.5 text-xs"><Settings className="w-3.5 h-3.5" />Profile</TabsTrigger>
              <TabsTrigger value="locations" className="gap-1.5 text-xs"><Building2 className="w-3.5 h-3.5" />Locations</TabsTrigger>
              <TabsTrigger value="permissions" className="gap-1.5 text-xs"><Shield className="w-3.5 h-3.5" />Permissions</TabsTrigger>
            </TabsList>

            {/* Profile Tab */}
            <TabsContent value="profile" className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Role</Label>
                  <Select value={form.role} onValueChange={v => setForm({ ...form, role: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ROLE_HIERARCHY.filter(r => canManageRole(currentUser?.role, r)).map(r => (
                        <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input value={form.phone_number} onChange={e => setForm({ ...form, phone_number: e.target.value })}
                    placeholder="+1 555 000 0000" className="mt-1" />
                </div>
                <div>
                  <Label>Hire Date</Label>
                  <Input type="date" value={form.hire_date} onChange={e => setForm({ ...form, hire_date: e.target.value })} className="mt-1" />
                </div>
              </div>
              <div>
                <Label>Internal Notes</Label>
                <Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
                  placeholder="Visible to admins only…" className="mt-1" />
              </div>

              {/* Account status */}
              <div className="border border-border rounded-xl p-4 space-y-3">
                <p className="text-sm font-semibold">Account Status</p>
                {isActive ? (
                  <div className="space-y-2">
                    <Input value={form.deactivation_reason} onChange={e => setForm({ ...form, deactivation_reason: e.target.value })}
                      placeholder="Deactivation reason (optional)…" className="text-sm" />
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="gap-2 w-full">
                          <UserX className="w-4 h-4" /> Deactivate Account
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Deactivate {user.full_name || user.email}?</AlertDialogTitle>
                          <AlertDialogDescription>
                            They will immediately lose access to the system. This action is logged and reversible.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deactivateUser.mutate({ id: user.id })}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Deactivate
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {user.deactivation_reason && (
                      <p className="text-xs text-muted-foreground">Reason: {user.deactivation_reason}</p>
                    )}
                    <Button variant="outline" size="sm" className="gap-2 w-full"
                      onClick={() => reactivateUser.mutate({ id: user.id })}>
                      <RotateCcw className="w-4 h-4" /> Reactivate Account
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Locations Tab */}
            <TabsContent value="locations" className="pt-4 space-y-3">
              <p className="text-sm text-muted-foreground">
                Select which locations this user can access. Leave all unchecked to grant access to all locations.
              </p>
              {venues.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No venues configured yet.</p>
              ) : (
                <div className="space-y-2">
                  {venues.map(v => (
                    <div key={v.id} className="flex items-center justify-between border border-border rounded-xl px-4 py-3">
                      <label className="flex items-center gap-2.5 cursor-pointer flex-1">
                        <Checkbox checked={form.location_ids.includes(v.id)} onCheckedChange={() => toggleLocation(v.id)} />
                        <span className="text-sm font-medium">{v.name}</span>
                      </label>
                      {form.location_ids.includes(v.id) && (
                        <Button variant={form.primary_location_id === v.id ? "default" : "ghost"}
                          size="sm" className="text-xs h-6 px-2"
                          onClick={() => setForm(p => ({ ...p, primary_location_id: v.id }))}>
                          {form.primary_location_id === v.id ? "Primary" : "Set Primary"}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Permissions Tab */}
            <TabsContent value="permissions" className="pt-4 space-y-4">
              <p className="text-xs text-muted-foreground">
                Override default role permissions for this user. Role defaults apply unless overridden here.
              </p>
              {PERMISSION_SECTIONS.map(section => (
                <div key={section.label}>
                  <p className={`text-xs font-semibold uppercase tracking-wide mb-2 ${section.color}`}>{section.label}</p>
                  <div className="space-y-1.5">
                    {section.items.map(item => (
                      <label key={item.key} className="flex items-center gap-2.5 cursor-pointer hover:bg-muted/30 rounded-lg px-2 py-1.5">
                        <Checkbox checked={!!form.permissions[item.key]} onCheckedChange={() => togglePerm(item.key)} />
                        <span className="text-sm">{item.label}</span>
                        {form.permissions[item.key] && (
                          <Badge className="ml-auto text-[9px] px-1 py-0 bg-primary/10 text-primary border-primary/20 border">Override</Badge>
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </TabsContent>
          </Tabs>
        )}

        <div className="flex justify-end gap-2 pt-4 border-t border-border mt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          {canEdit && (
            <Button onClick={() => updateUser.mutate({ id: user.id, data: form })} disabled={updateUser.isPending}>
              {updateUser.isPending ? "Saving…" : "Save Changes"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}