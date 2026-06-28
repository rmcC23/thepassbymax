import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

/**
 * sendShiftNotifications
 * Runs daily (automated) — notifies employees of their shifts tomorrow.
 * Matches shifts → Employee records → real email for delivery.
 * Falls back to in-app TeamTask if no email found.
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    // Fetch tomorrow's shifts
    const tomorrowSchedules = await base44.asServiceRole.entities.Schedule.filter({
      date: tomorrowStr
    });

    if (tomorrowSchedules.length === 0) {
      return Response.json({ message: 'No shifts scheduled for tomorrow', count: 0 });
    }

    // Load Employee records (have real emails) + User records (for in-app notifications)
    const [allEmployees, allUsers] = await Promise.all([
      base44.asServiceRole.entities.Employee.list(),
      base44.asServiceRole.entities.User.list(),
    ]);

    let emailCount = 0;
    let inAppCount = 0;

    for (const schedule of tomorrowSchedules) {
      const empName = schedule.employee_name || "";
      if (!empName) continue;

      // --- Try to find Employee record by name ---
      const employee = allEmployees.find(e => {
        const displayName = e.display_name || `${e.first_name || ""} ${e.last_name || ""}`.trim();
        return displayName.toLowerCase() === empName.toLowerCase();
      });

      const shiftBody = `Hi ${empName},\n\nThis is a reminder that you have a shift scheduled for:\n\nDate: ${schedule.date}\nTime: ${schedule.start_time} – ${schedule.end_time}\nRole: ${schedule.role || 'Team Member'}\n\nSee you then!\n\n— The Pass Restaurant OS`;

      if (employee?.email) {
        // Send real email
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: employee.email,
          subject: `Shift Reminder: ${schedule.date} ${schedule.start_time}–${schedule.end_time}`,
          body: shiftBody,
        });
        emailCount++;
      } else {
        // Fallback: in-app notification via TeamTask
        const matchingUser = allUsers.find(u =>
          u.full_name?.toLowerCase() === empName.toLowerCase()
        );
        if (matchingUser) {
          await base44.asServiceRole.entities.TeamTask.create({
            title: `📅 Shift Reminder for ${schedule.date}`,
            description: `You have a shift from ${schedule.start_time} to ${schedule.end_time} as ${schedule.role || 'Team Member'}.`,
            assigned_to_id: matchingUser.id,
            assigned_to_name: empName,
            priority: 'medium',
            status: 'pending',
            due_date: schedule.date,
            category: 'shift_reminder',
          });
          inAppCount++;
        } else {
          console.warn(`sendShiftNotifications: No Employee or User found for "${empName}"`);
        }
      }
    }

    console.log(`sendShiftNotifications: ${emailCount} emails sent, ${inAppCount} in-app notifications`);
    return Response.json({
      message: `${emailCount} email notifications, ${inAppCount} in-app notifications sent`,
      email_count: emailCount,
      in_app_count: inAppCount,
      total_shifts: tomorrowSchedules.length
    });
  } catch (error) {
    console.error("sendShiftNotifications error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});