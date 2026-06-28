import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

/**
 * Triggered by entity automation when a ScheduleShift is created or updated.
 * Sends email notifications to the affected employee when:
 * - A shift is newly published (status becomes "published")
 * - A published shift's time/date is updated
 *
 * Respects the employee's NotificationPreference for schedule_change.
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();

    const { event, data: shift, old_data } = body;

    if (!shift) {
      return Response.json({ skipped: true, reason: "No shift data" });
    }

    // Only notify on publish or meaningful time/date changes
    const isPublish = shift.status === "published" && old_data?.status !== "published";
    const isUpdate = shift.status === "published" && old_data?.status === "published" && (
      old_data?.date !== shift.date ||
      old_data?.start_time !== shift.start_time ||
      old_data?.end_time !== shift.end_time
    );

    if (!isPublish && !isUpdate) {
      return Response.json({ skipped: true, reason: "No relevant change" });
    }

    if (!shift.employee_name && !shift.employee_id) {
      return Response.json({ skipped: true, reason: "Open shift, no employee to notify" });
    }

    // Resolve employee email
    let employeeEmail = null;
    let employeeName = shift.employee_name || "";
    let prefs = null;

    const employees = await base44.asServiceRole.entities.Employee.filter({ status: "active" });

    let matched = null;
    if (shift.employee_id) {
      matched = employees.find(e => e.id === shift.employee_id);
    }
    if (!matched && shift.employee_name) {
      matched = employees.find(e => {
        const full = `${e.first_name} ${e.last_name}`.toLowerCase();
        const display = (e.display_name || "").toLowerCase();
        return full === shift.employee_name.toLowerCase() || display === shift.employee_name.toLowerCase();
      });
    }

    if (matched) {
      employeeEmail = matched.email;
      employeeName = matched.display_name || `${matched.first_name} ${matched.last_name}`;

      // Check notification preferences if user_id linked
      if (matched.user_id) {
        const prefRecords = await base44.asServiceRole.entities.NotificationPreference.filter({ user_id: matched.user_id });
        prefs = prefRecords[0];
      }
    }

    // Check if employee opted out of schedule_change emails
    const emailEnabled = prefs
      ? !prefs.global_mute && !prefs.schedule_change?.muted && prefs.schedule_change?.email !== false
      : true; // default: send if no prefs set

    if (!emailEnabled) {
      console.log(`Employee ${employeeName} has email disabled for schedule changes. Skipping.`);
      return Response.json({ skipped: true, reason: "Employee opted out of email notifications" });
    }

    if (!employeeEmail) {
      console.warn(`No email found for employee: ${employeeName}`);
      return Response.json({ skipped: true, reason: `No email on file for ${employeeName}` });
    }

    // Format shift date nicely
    const shiftDate = new Date(shift.date + "T00:00:00").toLocaleDateString("en-US", {
      weekday: "long", month: "long", day: "numeric"
    });

    const isPublishEvent = isPublish;
    const subject = isPublishEvent
      ? `📅 Your Shift Has Been Published — ${shiftDate}`
      : `⚠️ Your Shift Was Updated — ${shiftDate}`;

    const changeDetail = isUpdate
      ? `\n🔄 Change: Your shift time has been updated to ${shift.start_time} – ${shift.end_time}.\n   (Previously: ${old_data?.start_time} – ${old_data?.end_time}${old_data?.date !== shift.date ? `, on ${old_data?.date}` : ""})\n`
      : "";

    const body_text = `Hi ${employeeName},

${isPublishEvent ? "Your schedule for the upcoming week has been published!" : "Your shift has been updated by your manager."}
${changeDetail}
📅 Date: ${shiftDate}
⏰ Time: ${shift.start_time} – ${shift.end_time}
👔 Role: ${shift.position_name || shift.role || "Team Member"}
📍 Location: ${shift.location_name || "Main Location"}

If you have any questions or conflicts, please contact your manager as soon as possible.

— MAX OS · Restaurant Operations`;

    await base44.asServiceRole.integrations.Core.SendEmail({
      to: employeeEmail,
      subject,
      body: body_text,
    });

    // Also create an in-app notification record if employee has a user_id
    if (matched?.user_id && (!prefs || (!prefs.global_mute && !prefs.schedule_change?.muted && prefs.schedule_change?.in_app !== false))) {
      await base44.asServiceRole.entities.Notification.create({
        user_id: matched.user_id,
        type: "schedule_change",
        title: isPublishEvent ? "Shift Published" : "Shift Updated",
        body: `${shiftDate} · ${shift.start_time} – ${shift.end_time}${shift.position_name ? ` · ${shift.position_name}` : ""}`,
        is_read: false,
        link: "/scheduling",
      });
    }

    console.log(`Shift ${isPublishEvent ? "publish" : "update"} notification sent to ${employeeName} (${employeeEmail})`);
    return Response.json({ success: true, notified: employeeName, email: employeeEmail, type: isPublishEvent ? "published" : "updated" });

  } catch (error) {
    console.error("shiftPublishedNotifier error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});