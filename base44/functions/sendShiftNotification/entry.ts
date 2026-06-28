import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// FIX #AUTH-01: Looks up real employee email from Employee entity instead of using fake @example.com domain

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { schedule_id, employee_name, employee_id } = await req.json();

    if (!schedule_id) {
      return Response.json({ error: 'Schedule ID required' }, { status: 400 });
    }

    // Get the schedule record
    const schedules = await base44.entities.Schedule.filter({ id: schedule_id });
    const schedule = schedules[0];

    if (!schedule) {
      return Response.json({ error: 'Schedule not found' }, { status: 404 });
    }

    // Look up real employee email
    let employeeEmail = null;
    let resolvedName = employee_name;

    if (employee_id) {
      const employees = await base44.entities.Employee.filter({ id: employee_id });
      if (employees[0]?.email) {
        employeeEmail = employees[0].email;
        resolvedName = employees[0].display_name || `${employees[0].first_name} ${employees[0].last_name}`;
      }
    }

    // Fallback: search by name
    if (!employeeEmail && employee_name) {
      const allEmployees = await base44.entities.Employee.filter({ status: 'active' });
      const match = allEmployees.find(e => {
        const full = `${e.first_name} ${e.last_name}`.toLowerCase();
        const display = (e.display_name || '').toLowerCase();
        const search = employee_name.toLowerCase();
        return full === search || display === search;
      });
      if (match?.email) {
        employeeEmail = match.email;
        resolvedName = match.display_name || `${match.first_name} ${match.last_name}`;
      }
    }

    if (!employeeEmail) {
      console.warn(`No email found for employee: ${employee_name} (id: ${employee_id})`);
      return Response.json({ error: `No email on file for ${employee_name}. Please add an email to their employee record.` }, { status: 400 });
    }

    const shiftDate = new Date(schedule.date).toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    await base44.integrations.Core.SendEmail({
      to: employeeEmail,
      subject: `📅 Shift Reminder - ${shiftDate}`,
      body: `Hi ${resolvedName},\n\nYou have an upcoming shift scheduled:\n\n📅 Date: ${shiftDate}\n⏰ Time: ${schedule.start_time} - ${schedule.end_time}\n👔 Role: ${schedule.role || 'Team Member'}\n📍 Location: ${schedule.location_name || 'Main Venue'}\n\nPlease confirm your availability. If you need to request time off, do so at least 48 hours in advance.\n\nThank you!\nMAX OS — Restaurant Operations`
    });

    console.log(`Shift notification sent to ${resolvedName} at ${employeeEmail}`);
    return Response.json({ success: true, message: `Shift notification sent to ${resolvedName} (${employeeEmail})` });

  } catch (error) {
    console.error('sendShiftNotification error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});