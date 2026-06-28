import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Monitor, Smartphone, Tablet, Clock, MapPin, Wifi, AlertTriangle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { logAuditEvent } from "@/lib/auditLogger";

const DEVICE_ICONS = { mobile: Smartphone, tablet: Tablet, desktop: Monitor, unknown: Monitor };

export default function SessionPanel({ currentUser }) {
  const qc = useQueryClient();

  const { data: sessions = [] } = useQuery({
    queryKey: ["user-sessions", currentUser?.id],
    queryFn: () => base44.entities.UserSession.filter({ user_id: currentUser?.id, is_revoked: false }),
    enabled: !!currentUser?.id,
  });

  const revokeSession = useMutation({
    mutationFn: (sessionId) => base44.entities.UserSession.update(sessionId, {
      is_revoked: true,
      revoked_at: new Date().toISOString(),
      revoked_by: currentUser?.id,
    }),
    onSuccess: async (_, sessionId) => {
      await logAuditEvent({
        actor: currentUser, action: "session_revoked",
        description: "Session manually revoked", severity: "warning",
        entityType: "UserSession", entityId: sessionId,
      });
      toast.success("Session revoked");
      qc.invalidateQueries({ queryKey: ["user-sessions"] });
    },
  });

  const revokeAll = useMutation({
    mutationFn: async () => {
      const non_current = sessions.filter(s => !s.is_current);
      await Promise.all(non_current.map(s => base44.entities.UserSession.update(s.id, {
        is_revoked: true, revoked_at: new Date().toISOString(), revoked_by: currentUser?.id,
      })));
    },
    onSuccess: async () => {
      await logAuditEvent({
        actor: currentUser, action: "session_revoked",
        description: "All other sessions revoked", severity: "warning",
      });
      toast.success("All other sessions revoked");
      qc.invalidateQueries({ queryKey: ["user-sessions"] });
    },
  });

  const non_current = sessions.filter(s => !s.is_current);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">Active Sessions</p>
          <p className="text-xs text-muted-foreground mt-0.5">{sessions.length} session{sessions.length !== 1 ? "s" : ""} active</p>
        </div>
        {non_current.length > 0 && (
          <Button variant="destructive" size="sm" className="gap-2" onClick={() => revokeAll.mutate()}>
            <AlertTriangle className="w-3.5 h-3.5" /> Revoke All Others
          </Button>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground text-sm">
          No session data recorded yet. Sessions are logged when users sign in.
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map(session => {
            const DeviceIcon = DEVICE_ICONS[session.device_type] || Monitor;
            return (
              <div key={session.id} className={`border rounded-xl p-4 ${session.is_current ? "border-primary/40 bg-primary/5" : "border-border"}`}>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center shrink-0">
                    <DeviceIcon className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium">{session.device_name || "Unknown Device"}</p>
                      {session.is_current && (
                        <Badge className="text-[10px] bg-primary/10 text-primary border border-primary/20 px-1.5 py-0">Current</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      {session.browser && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Wifi className="w-3 h-3" /> {session.browser}
                        </span>
                      )}
                      {session.location_city && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {session.location_city}
                        </span>
                      )}
                      {session.last_active_at && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDistanceToNow(new Date(session.last_active_at), { addSuffix: true })}
                        </span>
                      )}
                    </div>
                    {session.ip_address && (
                      <p className="text-[10px] text-muted-foreground mt-0.5">IP: {session.ip_address}</p>
                    )}
                  </div>
                  {!session.is_current && (
                    <Button variant="ghost" size="sm" className="text-xs text-destructive hover:text-destructive shrink-0"
                      onClick={() => revokeSession.mutate(session.id)}>
                      Revoke
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}