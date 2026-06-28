import { useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

export default function TaskNotifications() {
  const currentUserRef = useRef(null);

  useEffect(() => {
    base44.auth.me().then(u => { currentUserRef.current = u; }).catch(() => {});

    const unsubscribe = base44.entities.TeamTask.subscribe((event) => {
      if (event.type !== "create") return;
      const task = event.data;
      const user = currentUserRef.current;
      if (!user) return;
      // Notify if assigned to current user
      if (
        (task.assigned_to_id && task.assigned_to_id === user.id) ||
        (task.assigned_to_name && user.full_name && task.assigned_to_name === user.full_name)
      ) {
        toast(`📋 New task assigned to you`, {
          description: task.title,
          duration: 6000,
          action: {
            label: "View",
            onClick: () => { window.location.href = "/team"; },
          },
        });
      }
    });

    return () => unsubscribe();
  }, []);

  return null;
}