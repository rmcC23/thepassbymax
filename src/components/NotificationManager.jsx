/**
 * NotificationManager — Unified in-app notification watcher.
 * Replaces TaskNotifications + ShiftNotifications with a single subscription hub.
 * Listens to real-time entity changes, checks user preferences, then shows toasts
 * and persists Notification records.
 */
import { useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

const TYPE_EMOJI = {
  schedule_change:   "📅",
  task_reminder:     "📋",
  checklist_overdue: "⚠️",
  training_due:      "🎓",
  approval_needed:   "👍",
  announcement:      "📢",
  manager_message:   "💬",
  ai_recommendation: "✨",
};

async function createNotification(data) {
  try {
    await base44.entities.Notification.create(data);
  } catch {}
}

export default function NotificationManager() {
  const userRef = useRef(null);
  const prefsRef = useRef(null);

  useEffect(() => {
    let unsubTasks, unsubShifts, unsubChecklists, unsubLogs;

    async function init() {
      try {
        const user = await base44.auth.me();
        userRef.current = user;

        // Load preferences
        const prefs = await base44.entities.NotificationPreference.filter({ user_id: user.id });
        prefsRef.current = prefs[0] || null;
      } catch {
        return;
      }

      const user = userRef.current;
      if (!user) return;

      function isAllowed(type) {
        const prefs = prefsRef.current;
        if (!prefs) return true;
        if (prefs.global_mute) return false;
        const typePref = prefs[type];
        if (!typePref) return true;
        if (typePref.muted) return false;
        return typePref.in_app !== false;
      }

      function showToast(type, title, body, url, label) {
        if (!isAllowed(type)) return;
        const emoji = TYPE_EMOJI[type] || "🔔";
        toast(`${emoji} ${title}`, {
          description: body,
          duration: 7000,
          action: url ? { label: label || "View", onClick: () => { window.location.href = url; } } : undefined,
        });
      }

      // ── Task assignments ──
      unsubTasks = base44.entities.TeamTask.subscribe((event) => {
        if (event.type !== "create") return;
        const task = event.data;
        if (!task) return;
        const u = userRef.current;
        const isMe = (task.assigned_to_id && task.assigned_to_id === u.id) ||
                     (task.assigned_to_name && task.assigned_to_name === u.full_name);
        if (!isMe) return;
        showToast("task_reminder", "New task assigned", task.title, "/team", "View Task");
        createNotification({
          recipient_id: u.id,
          recipient_name: u.full_name,
          type: "task_reminder",
          priority: "normal",
          title: "New task assigned to you",
          body: task.title,
          action_url: "/team",
          action_label: "View Task",
          related_entity_type: "TeamTask",
          related_entity_id: task.id,
        });
      });

      // ── Shift / schedule ──
      unsubShifts = base44.entities.ScheduleShift.subscribe((event) => {
        if (!["create", "update"].includes(event.type)) return;
        const shift = event.data;
        if (!shift) return;
        const u = userRef.current;
        const isMe = shift.employee_id === u.id ||
                     shift.employee_name === u.full_name;
        if (!isMe) return;

        const label = event.type === "create" ? "Shift scheduled" : "Shift updated";
        const body = `${shift.date} · ${shift.start_time}–${shift.end_time}`;
        showToast("schedule_change", label, body, "/scheduling", "View Schedule");

        if (event.type === "create") {
          createNotification({
            recipient_id: u.id,
            recipient_name: u.full_name,
            type: "schedule_change",
            priority: "normal",
            title: label,
            body,
            action_url: "/scheduling",
            action_label: "View Schedule",
            related_entity_type: "ScheduleShift",
            related_entity_id: shift.id,
          });
        }
      });

      // ── Checklist overdue ──
      unsubChecklists = base44.entities.ChecklistRun.subscribe((event) => {
        if (event.type !== "update") return;
        const run = event.data;
        if (run?.status !== "overdue") return;
        const u = userRef.current;
        showToast("checklist_overdue", "Checklist overdue", run.template_name || "A checklist is overdue", "/tasks-checklists", "View");
        createNotification({
          recipient_id: u.id,
          recipient_name: u.full_name,
          type: "checklist_overdue",
          priority: "high",
          title: "Checklist overdue",
          body: run.template_name,
          action_url: "/tasks-checklists",
          action_label: "View Checklist",
          related_entity_type: "ChecklistRun",
          related_entity_id: run.id,
        });
      });

      // ── Manager log messages (if pinned or high urgency) ──
      unsubLogs = base44.entities.ManagerLog.subscribe((event) => {
        if (event.type !== "create") return;
        const log = event.data;
        if (!log) return;
        const u = userRef.current;
        if (log.author_id === u.id) return; // don't notify author
        if (!["high", "critical"].includes(log.urgency) && !log.is_pinned) return;
        const title = log.urgency === "critical" ? "🚨 Critical manager log" : "📌 Important logbook entry";
        showToast("manager_message", title, log.title || log.body?.slice(0, 80), "/manager-logbook", "View");
        createNotification({
          recipient_id: u.id,
          recipient_name: u.full_name,
          type: "manager_message",
          priority: log.urgency === "critical" ? "urgent" : "high",
          title,
          body: log.title || log.body?.slice(0, 100),
          action_url: "/manager-logbook",
          action_label: "View Logbook",
          related_entity_type: "ManagerLog",
          related_entity_id: log.id,
          sender_name: log.author_name,
        });
      });
    }

    init();

    return () => {
      try { unsubTasks?.(); } catch {}
      try { unsubShifts?.(); } catch {}
      try { unsubChecklists?.(); } catch {}
      try { unsubLogs?.(); } catch {}
    };
  }, []);

  return null;
}