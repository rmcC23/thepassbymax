import { useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

export default function ShiftNotifications() {
  const currentUserRef = useRef(null);

  useEffect(() => {
    base44.auth.me().then(u => { 
      currentUserRef.current = u; 
    }).catch(() => {});

    // Subscribe to new schedule entries
    const unsubscribe = base44.entities.Schedule.subscribe((event) => {
      if (event.type !== "create") return;
      const schedule = event.data;
      const user = currentUserRef.current;
      
      if (!user) return;
      
      // Check if this shift is assigned to the current user
      const isAssignedToUser = 
        schedule.employee_name === user.full_name ||
        schedule.employee_name.toLowerCase().includes(user.full_name?.toLowerCase() || "");
      
      if (isAssignedToUser) {
        const shiftDate = new Date(schedule.date);
        const today = new Date();
        const daysUntilShift = Math.ceil((shiftDate - today) / (1000 * 60 * 60 * 24));
        
        let notificationMessage = "";
        if (daysUntilShift === 0) {
          notificationMessage = "Today";
        } else if (daysUntilShift === 1) {
          notificationMessage = "Tomorrow";
        } else {
          notificationMessage = `in ${daysUntilShift} days`;
        }

        toast(`📅 Upcoming Shift`, {
          description: `${schedule.employee_name} - ${shiftDate.toLocaleDateString()} at ${schedule.start_time}`,
          duration: 8000,
          action: {
            label: "View Schedule",
            onClick: () => { window.location.href = "/scheduling"; },
          },
        });
      }
    });

    return () => unsubscribe();
  }, []);

  return null;
}