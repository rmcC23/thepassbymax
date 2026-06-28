import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Shield, Search, Clock, User, AlertTriangle, Info, ChevronDown, ChevronRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const ACTION_LABELS = {
  invite_user: "User Invited",
  deactivate_user: "User Deactivated",
  reactivate_user: "User Reactivated",
  change_role: "Role Changed",
  change_permissions: "Permissions Changed",
  change_location_access: "Location Access Changed",
  password_reset: "Password Reset",
  login: "Login",
  logout: "Logout",
  session_revoked: "Session Revoked",
  account_recovery: "Account Recovery",
  create: "Record Created",
  update: "Record Updated",
  delete: "Record Deleted",
};

const SEVERITY_CONFIG = {
  info: { color: "bg-blue-500/10 text-blue-400 border-blue-500/20", icon: Info, dot: "bg-blue-400" },
  warning: { color: "bg-amber-500/10 text-amber-400 border-amber-500/20", icon: AlertTriangle, dot: "bg-amber-400" },
  critical: { color: "bg-red-500/10 text-red-400 border-red-500/20", icon: AlertTriangle, dot: "bg-red-400" },
};

function LogRow({ log }) {
  const [expanded, setExpanded] = useState(false);
  const sev = SEVERITY_CONFIG[log.severity || "info"];

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded(p => !p)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors text-left"
      >
        <div className={`w-2 h-2 rounded-full shrink-0 ${sev.dot}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium">{ACTION_LABELS[log.action] || log.action}</span>
            {log.target_user_name && (
              <span className="text-xs text-muted-foreground">→ {log.target_user_name}</span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-0.5">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <User className="w-3 h-3" /> {log.actor_name || log.actor_id}
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {log.occurred_at ? formatDistanceToNow(new Date(log.occurred_at), { addSuffix: true }) : "—"}
            </span>
          </div>
        </div>
        <Badge className={`text-[10px] border ${sev.color} shrink-0`}>{log.severity || "info"}</Badge>
        {log.field_changes?.length > 0
          ? (expanded ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />)
          : null
        }
      </button>
      {expanded && (
        <div className="px-4 pb-3 bg-muted/20 border-t border-border space-y-2">
          {log.description && <p className="text-xs text-muted-foreground">{log.description}</p>}
          {log.field_changes?.length > 0 && (
            <div className="space-y-1">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Changes</p>
              {log.field_changes.map((c, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground w-24 truncate">{c.field}</span>
                  <span className="text-red-400 line-through">{c.old_value}</span>
                  <span className="text-muted-foreground">→</span>
                  <span className="text-green-400">{c.new_value}</span>
                </div>
              ))}
            </div>
          )}
          {log.ip_address && <p className="text-[10px] text-muted-foreground">IP: {log.ip_address}</p>}
        </div>
      )}
    </div>
  );
}

export default function AuditLogPanel() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 25;

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: () => base44.entities.AuditLog.list("-occurred_at", 200),
  });

  const filtered = logs.filter(l => {
    const matchSearch = !search ||
      l.actor_name?.toLowerCase().includes(search.toLowerCase()) ||
      l.target_user_name?.toLowerCase().includes(search.toLowerCase()) ||
      l.description?.toLowerCase().includes(search.toLowerCase()) ||
      l.action?.toLowerCase().includes(search.toLowerCase());
    const matchCat = categoryFilter === "all" || l.category === categoryFilter;
    return matchSearch && matchCat;
  });

  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search logs…" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} className="pl-9" />
        </div>
        <Select value={categoryFilter} onValueChange={v => { setCategoryFilter(v); setPage(0); }}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="user_management">User Management</SelectItem>
            <SelectItem value="permissions">Permissions</SelectItem>
            <SelectItem value="authentication">Authentication</SelectItem>
            <SelectItem value="scheduling">Scheduling</SelectItem>
            <SelectItem value="data_change">Data Changes</SelectItem>
            <SelectItem value="system">System</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-muted-foreground">Loading audit logs…</div>
      ) : paged.length === 0 ? (
        <div className="py-12 text-center space-y-2">
          <Shield className="w-10 h-10 mx-auto opacity-20" />
          <p className="text-muted-foreground">No audit logs found</p>
          <p className="text-xs text-muted-foreground">Logs will appear here as actions are taken</p>
        </div>
      ) : (
        <div className="space-y-2">
          {paged.map(log => <LogRow key={log.id} log={log} />)}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-muted-foreground">{filtered.length} total entries</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 0}>Previous</Button>
            <span className="text-xs text-muted-foreground flex items-center px-2">{page + 1} / {totalPages}</span>
            <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1}>Next</Button>
          </div>
        </div>
      )}
    </div>
  );
}