import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle, XCircle, Edit2, Search, Building2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import RoleBadge from "./RoleBadge";
import { ROLE_HIERARCHY, ROLE_LABELS, canManageRole } from "@/hooks/useRole";

export default function UserTable({ users, venues, currentUser, onEdit }) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const venueMap = Object.fromEntries((venues || []).map(v => [v.id, v.name]));

  const filtered = users.filter(u => {
    const matchSearch = !search ||
      u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    const matchStatus = statusFilter === "all" ||
      (statusFilter === "active" && u.is_active !== false) ||
      (statusFilter === "inactive" && u.is_active === false);
    return matchSearch && matchRole && matchStatus;
  });

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by name or email…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="All Roles" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            {ROLE_HIERARCHY.slice().reverse().map(r => (
              <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[130px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block bg-card border border-border rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                {["User", "Role", "Status", "Locations", "Last Active", ""].map(h => (
                  <th key={h} className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(user => {
                const isActive = user.is_active !== false;
                const locationNames = (user.location_ids || []).slice(0, 2).map(id => venueMap[id]).filter(Boolean);
                const canEdit = !!(currentUser && canManageRole(currentUser.role, user.role));
                return (
                  <tr key={user.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                          {user.full_name?.charAt(0) || user.email?.charAt(0) || "?"}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{user.full_name || <span className="text-muted-foreground italic">Pending</span>}</p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><RoleBadge role={user.role} /></td>
                    <td className="px-4 py-3">
                      <Badge variant={isActive ? "default" : "secondary"} className="gap-1 text-xs">
                        {isActive ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        {isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 flex-wrap">
                        {locationNames.length === 0
                          ? <span className="text-xs text-muted-foreground">All locations</span>
                          : <>
                              {locationNames.map(n => (
                                <Badge key={n} variant="outline" className="text-[10px] px-1.5 py-0">
                                  <Building2 className="w-2.5 h-2.5 mr-1" />{n}
                                </Badge>
                              ))}
                              {(user.location_ids?.length || 0) > 2 && (
                                <span className="text-[10px] text-muted-foreground">+{user.location_ids.length - 2}</span>
                              )}
                            </>
                        }
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {user.last_login_at
                        ? formatDistanceToNow(new Date(user.last_login_at), { addSuffix: true })
                        : user.invited_at
                          ? <span className="text-amber-400">Invite pending</span>
                          : "—"
                      }
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => onEdit(user)}
                        className="gap-1.5 text-xs" disabled={!canEdit && user.id !== currentUser?.id}>
                        <Edit2 className="w-3 h-3" /> Manage
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="py-10 text-center text-muted-foreground text-sm">No users match your filters</div>
        )}
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {filtered.map(user => {
          const isActive = user.is_active !== false;
          const canEdit = !!(currentUser && canManageRole(currentUser.role, user.role));
          return (
            <div key={user.id} className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0">
                {user.full_name?.charAt(0) || user.email?.charAt(0) || "?"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{user.full_name || "Pending"}</p>
                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <RoleBadge role={user.role} />
                  <Badge variant={isActive ? "default" : "secondary"} className="text-xs gap-1">
                    {isActive ? <CheckCircle className="w-2.5 h-2.5" /> : <XCircle className="w-2.5 h-2.5" />}
                    {isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onEdit(user)} disabled={!canEdit && user.id !== currentUser?.id}>
                <Edit2 className="w-4 h-4" />
              </Button>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="py-8 text-center text-muted-foreground text-sm">No users match your filters</div>
        )}
      </div>
    </div>
  );
}