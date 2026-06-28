import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import {
  Bell, BellOff, Check, CheckCheck, Trash2, Filter, X,
  Calendar, ClipboardList, AlertTriangle, GraduationCap,
  ThumbsUp, Megaphone, MessageSquare, Sparkles, ChevronRight,
  Settings, Archive, Clock
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";

const TYPE_CONFIG = {
  schedule_change:    { icon: Calendar, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20", label: "Schedule" },
  task_reminder:      { icon: ClipboardList, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20", label: "Task" },
  checklist_overdue:  { icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20", label: "Overdue" },
  training_due:       { icon: GraduationCap, color: "text-violet-400", bg: "bg-violet-500/10 border-violet-500/20", label: "Training" },
  approval_needed:    { icon: ThumbsUp, color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20", label: "Approval" },
  announcement:       { icon: Megaphone, color: "text-cyan-400", bg: "bg-cyan-500/10 border-cyan-500/20", label: "Announcement" },
  manager_message:    { icon: MessageSquare, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", label: "Message" },
  ai_recommendation:  { icon: Sparkles, color: "text-primary", bg: "bg-primary/10 border-primary/20", label: "AI Tip" },
};

const PRIORITY_BADGE = {
  urgent: "bg-red-500/20 text-red-400 border-red-500/30",
  high:   "bg-orange-500/20 text-orange-400 border-orange-500/30",
  normal: "",
  low:    "bg-muted text-muted-foreground border-border",
};

const FILTERS = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "schedule_change", label: "Schedule" },
  { id: "task_reminder", label: "Tasks" },
  { id: "checklist_overdue", label: "Checklists" },
  { id: "approval_needed", label: "Approvals" },
  { id: "announcement", label: "Announcements" },
  { id: "ai_recommendation", label: "AI Tips" },
];

function NotificationItem({ notif, onRead, onArchive }) {
  const navigate = useNavigate();
  const cfg = TYPE_CONFIG[notif.type] || TYPE_CONFIG.announcement;
  const Icon = cfg.icon;
  const isUnread = !notif.is_read;

  const handleClick = () => {
    if (isUnread) onRead(notif.id);
    if (notif.action_url) navigate(notif.action_url);
  };

  return (
    <div
      onClick={handleClick}
      className={`relative flex items-start gap-3 px-4 py-4 border-b border-border transition-colors cursor-pointer group hover:bg-muted/40 ${
        isUnread ? "bg-primary/5" : ""
      }`}
    >
      {/* Unread dot */}
      {isUnread && (
        <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-primary" />
      )}

      {/* Icon */}
      <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${cfg.bg}`}>
        <Icon className={`w-4 h-4 ${cfg.color}`} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={`text-sm leading-snug ${isUnread ? "font-semibold text-foreground" : "text-foreground/80"}`}>
            {notif.title}
          </p>
          {notif.priority && notif.priority !== "normal" && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded border shrink-0 font-medium ${PRIORITY_BADGE[notif.priority]}`}>
              {notif.priority}
            </span>
          )}
        </div>
        {notif.body && (
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{notif.body}</p>
        )}
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-[10px] text-muted-foreground">
            {formatDistanceToNow(new Date(notif.created_date), { addSuffix: true })}
          </span>
          {notif.sender_name && (
            <span className="text-[10px] text-muted-foreground">· {notif.sender_name}</span>
          )}
          {notif.action_url && notif.action_label && (
            <span className="text-[10px] text-primary font-medium flex items-center gap-0.5 ml-auto">
              {notif.action_label} <ChevronRight className="w-3 h-3" />
            </span>
          )}
        </div>
      </div>

      {/* Archive button — appears on hover */}
      <button
        onClick={e => { e.stopPropagation(); onArchive(notif.id); }}
        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-muted transition-all shrink-0 mt-0.5"
        title="Archive"
      >
        <Archive className="w-3.5 h-3.5 text-muted-foreground" />
      </button>
    </div>
  );
}

export default function Notifications() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [showArchived, setShowArchived] = useState(false);

  const { data: user } = useQuery({
    queryKey: ["me"],
    queryFn: () => base44.auth.me(),
  });

  const { data: allNotifs = [], isLoading } = useQuery({
    queryKey: ["notifications", user?.id],
    queryFn: () => base44.entities.Notification.filter(
      { recipient_id: user.id },
      "-created_date",
      100
    ),
    enabled: !!user?.id,
  });

  const readMutation = useMutation({
    mutationFn: (id) => base44.entities.Notification.update(id, {
      is_read: true,
      read_at: new Date().toISOString(),
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const archiveMutation = useMutation({
    mutationFn: (id) => base44.entities.Notification.update(id, { is_archived: true }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      const unread = displayed.filter(n => !n.is_read);
      await Promise.all(unread.map(n => base44.entities.Notification.update(n.id, {
        is_read: true, read_at: new Date().toISOString(),
      })));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const visible = allNotifs.filter(n => showArchived ? n.is_archived : !n.is_archived);

  const displayed = useMemo(() => {
    return visible.filter(n => {
      if (filter === "unread") return !n.is_read;
      if (filter === "all") return true;
      return n.type === filter;
    });
  }, [visible, filter]);

  const unreadCount = visible.filter(n => !n.is_read).length;

  // Group by date
  const grouped = useMemo(() => {
    const groups = {};
    displayed.forEach(n => {
      const d = new Date(n.created_date);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);

      let label;
      if (d.toDateString() === today.toDateString()) label = "Today";
      else if (d.toDateString() === yesterday.toDateString()) label = "Yesterday";
      else label = d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

      if (!groups[label]) groups[label] = [];
      groups[label].push(n);
    });
    return groups;
  }, [displayed]);

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-2xl mx-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-card/95 backdrop-blur border-b border-border">
        <div className="px-4 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            <h1 className="font-bold text-lg text-foreground">Notifications</h1>
            {unreadCount > 0 && (
              <span className="bg-primary text-primary-foreground text-xs font-bold rounded-full px-2 py-0.5 min-w-[20px] text-center">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </Button>
            )}
            <Link to="/notification-preferences">
              <Button variant="ghost" size="icon" className="rounded-xl">
                <Settings className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Filter pills */}
        <div className="flex gap-1.5 px-4 pb-3 overflow-x-auto">
          {FILTERS.map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`shrink-0 text-xs px-3 py-1.5 rounded-full border transition-colors font-medium ${
                filter === f.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
              {f.id === "unread" && unreadCount > 0 && ` (${unreadCount})`}
            </button>
          ))}
        </div>

        {/* Archive toggle */}
        <div className="px-4 pb-3 flex items-center justify-between">
          <button
            onClick={() => setShowArchived(v => !v)}
            className={`text-xs flex items-center gap-1.5 transition-colors ${showArchived ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Archive className="w-3 h-3" />
            {showArchived ? "Hide archived" : "Show archived"}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1">
        {isLoading ? (
          <div className="flex flex-col gap-3 p-4">
            {[1,2,3,4,5].map(i => (
              <div key={i} className="h-16 bg-card border border-border rounded-xl animate-pulse" />
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Bell className="w-8 h-8 text-muted-foreground/40" />
            </div>
            <p className="font-semibold text-muted-foreground text-lg">All caught up</p>
            <p className="text-sm text-muted-foreground mt-1">
              {filter === "unread" ? "No unread notifications" : "No notifications yet"}
            </p>
          </div>
        ) : (
          <div>
            {Object.entries(grouped).map(([dateLabel, notifs]) => (
              <div key={dateLabel}>
                <div className="px-4 py-2 bg-muted/30 border-b border-border">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{dateLabel}</p>
                </div>
                {notifs.map(n => (
                  <NotificationItem
                    key={n.id}
                    notif={n}
                    onRead={(id) => readMutation.mutate(id)}
                    onArchive={(id) => archiveMutation.mutate(id)}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}