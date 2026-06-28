import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Users, UserPlus, Shield, Building2, Activity,
  Monitor, ShieldCheck, AlertTriangle, CheckCircle, XCircle
} from "lucide-react";
import { useRole, ROLE_LABELS } from "@/hooks/useRole";

import UserTable from "@/components/security/UserTable";
import InviteUserDialog from "@/components/security/InviteUserDialog";
import EditUserDialog from "@/components/security/EditUserDialog";
import AuditLogPanel from "@/components/security/AuditLogPanel";
import SessionPanel from "@/components/security/SessionPanel";
import RolePermissionsMatrix from "@/components/security/RolePermissionsMatrix";


export default function UserPermissions() {
  const { user: currentUser, isGeneralManager, canManageUsers } = useRole();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: () => base44.entities.User.list(),
  });

  const { data: venues = [] } = useQuery({
    queryKey: ["venues"],
    queryFn: () => base44.entities.Venue.list(),
  });

  const activeCount = users.filter(u => u.is_active !== false).length;
  const inactiveCount = users.filter(u => u.is_active === false).length;
  const pendingCount = users.filter(u => !u.full_name && u.is_active !== false).length;
  const roleCounts = Object.fromEntries(
    ["owner", "director", "general_manager", "manager", "employee"].map(r => [r, users.filter(u => u.role === r).length])
  );

  if (!canManageUsers) {
    return (
      <div className="p-6 md:p-10 max-w-lg mx-auto text-center space-y-4 pt-20">
        <Shield className="w-16 h-16 mx-auto text-muted-foreground opacity-30" />
        <h2 className="font-display text-2xl font-bold">Access Restricted</h2>
        <p className="text-muted-foreground">You need General Manager access or above to manage users and permissions.</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold">Security &amp; Access</h1>
          <p className="text-muted-foreground mt-1">Manage team members, permissions, and account security</p>
        </div>
        <Button onClick={() => setInviteOpen(true)} className="gap-2 shrink-0">
          <UserPlus className="w-4 h-4" /> Invite Team Member
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Total", value: users.length, icon: Users, color: "" },
          { label: "Active", value: activeCount, icon: CheckCircle, color: "text-emerald-400" },
          { label: "Inactive", value: inactiveCount, icon: XCircle, color: "text-muted-foreground" },
          { label: "Pending", value: pendingCount, icon: AlertTriangle, color: "text-amber-400" },
          {
            label: "Managers+",
            value: (roleCounts.owner || 0) + (roleCounts.director || 0) + (roleCounts.general_manager || 0) + (roleCounts.manager || 0),
            icon: Shield, color: "text-purple-400"
          },
          { label: "Locations", value: venues.length, icon: Building2, color: "" },
        ].map(s => (
          <Card key={s.label}>
            <CardHeader className="pb-1 pt-3 px-4 flex flex-row items-center gap-2">
              <s.icon className={`w-3.5 h-3.5 ${s.color || "text-muted-foreground"}`} />
              <span className="text-xs text-muted-foreground">{s.label}</span>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="users">
        <TabsList className="flex flex-wrap h-auto gap-1 mb-4">
          <TabsTrigger value="users" className="gap-1.5 text-xs"><Users className="w-3.5 h-3.5" />Team Members</TabsTrigger>
          <TabsTrigger value="roles" className="gap-1.5 text-xs"><Shield className="w-3.5 h-3.5" />Role Matrix</TabsTrigger>
          <TabsTrigger value="audit" className="gap-1.5 text-xs"><Activity className="w-3.5 h-3.5" />Audit Logs</TabsTrigger>
          <TabsTrigger value="sessions" className="gap-1.5 text-xs"><Monitor className="w-3.5 h-3.5" />My Sessions</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <UserTable
            users={users}
            venues={venues}
            currentUser={currentUser}
            onEdit={setEditUser}
          />
        </TabsContent>

        <TabsContent value="roles">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-1">Role Permissions Matrix</h3>
              <p className="text-sm text-muted-foreground mb-4">Default access levels by role. Individual overrides can be set per-user in the Permissions tab.</p>
            </div>
            <RolePermissionsMatrix />
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4">
              {["owner", "director", "general_manager", "manager", "employee"].map(r => (
                <Card key={r} className="text-center py-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{ROLE_LABELS[r]}</p>
                  <p className="text-2xl font-bold mt-1">{roleCounts[r] || 0}</p>
                  <p className="text-xs text-muted-foreground">users</p>
                </Card>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="audit">
          {isGeneralManager ? (
            <AuditLogPanel />
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              <ShieldCheck className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p>Audit logs require General Manager access or above.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="sessions">
          <SessionPanel currentUser={currentUser} />
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <InviteUserDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        venues={venues}
        currentUser={currentUser}
      />

      <EditUserDialog
        open={!!editUser}
        onOpenChange={(o) => { if (!o) setEditUser(null); }}
        user={editUser}
        currentUser={currentUser}
        venues={venues}
      />
    </div>
  );
}