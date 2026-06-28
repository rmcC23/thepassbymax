import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Bell, Check, ChevronRight, X, Settings } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import {
  Calendar, ClipboardList, AlertTriangle, GraduationCap,
  ThumbsUp, Megaphone, MessageSquare, Sparkles
} from "lucide-react";

const TYPE_ICON = {
  schedule_change:   Calendar,
  task_reminder:     ClipboardList,
  checklist_overdue: AlertTriangle,
  training_due:      GraduationCap,
  approval_needed:   ThumbsUp,
  announcement:      Megaphone,
  manager_message:   MessageSquare,
  ai_recommendation: Sparkles,
};

const TYPE_COLOR = {
  schedule_change:   "text-blue-400",
  task_reminder:     "text-amber-400",
  checklist_overdue: "text-red-400",
  training_due:      "text-violet-400",
  approval_needed:   "text-orange-400",
  announcement:      "text-cyan-400",
  manager_message:   "text-emerald-400",
  ai_recommendation: "text-primary",
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ["me"],
    queryFn: () => base44.auth.me(),
  });

  const { data: notifs = [] } = useQuery({
    queryKey: ["notifications", user?.id],
    queryFn: () => base44.entities.Notification.filter(
      { recipient_id: user.id, is_archived: false },
      "-created_date",
      20
    ),
    enabled: !!user?.id,
    refetchInterval: 30000, // poll every 30s
  });

  // Real-time subscription
  useEffect(() => {
    if (!user?.id) return;
    const unsub = base44.entities.Notification.subscribe((event) => {
      if (event.type === "create" && event.data?.recipient_id === user.id) {
        qc.invalidateQueries({ queryKey: ["notifications"] });
      }
    });
    return () => unsub();
  }, [user?.id, qc]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const unread = notifs.filter(n => !n.is_read);
  const count = unread.length;

  const markRead = useMutation({
    mutationFn: (id) => base44.entities.Notification.update(id, {
      is_read: true, read_at: new Date().toISOString(),
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const handleNotifClick = (notif) => {
    if (!notif.is_read) markRead.mutate(notif.id);
    setOpen(false);
    if (notif.action_url) navigate(notif.action_url);
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => setOpen(o => !o)}
        className="relative p-2 rounded-xl hover:bg-muted transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5 text-muted-foreground" />
        {count > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-primary text-primary-foreground text-[9px] font-bold rounded-full flex items-center justify-center">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-card border border-border rounded-2xl shadow-2xl z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              <p className="font-semibold text-sm">Notifications</p>
              {count > 0 && (
                <span className="bg-primary text-primary-foreground text-[10px] font-bold rounded-full px-1.5 py-0.5">{count}</span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Link to="/notification-preferences" onClick={() => setOpen(false)}>
                <button className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                  <Settings className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </Link>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                <X className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {notifs.length === 0 ? (
              <div className="py-10 text-center">
                <Bell className="w-8 h-8 text-muted-foreground/20 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">All caught up!</p>
              </div>
            ) : notifs.slice(0, 10).map(n => {
              const Icon = TYPE_ICON[n.type] || Bell;
              const colorClass = TYPE_COLOR[n.type] || "text-muted-foreground";
              return (
                <button
                  key={n.id}
                  onClick={() => handleNotifClick(n)}
                  className={`w-full flex items-start gap-3 px-4 py-3 hover:bg-muted/40 transition-colors text-left ${!n.is_read ? "bg-primary/5" : ""}`}
                >
                  {!n.is_read && <span className="absolute left-2 mt-2 w-1.5 h-1.5 rounded-full bg-primary" />}
                  <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${colorClass}`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs leading-snug ${!n.is_read ? "font-semibold" : "text-foreground/80"}`}>{n.title}</p>
                    {n.body && <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{n.body}</p>}
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(n.created_date), { addSuffix: true })}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="border-t border-border px-4 py-2.5">
            <Link to="/notifications" onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-1.5 text-xs text-primary hover:underline font-medium">
              View all notifications <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}