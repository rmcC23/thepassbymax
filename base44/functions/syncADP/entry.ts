import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const clientId = Deno.env.get("ADP_CLIENT_ID");
    const clientSecret = Deno.env.get("ADP_CLIENT_SECRET");

    if (!clientId || !clientSecret) {
      return Response.json({
        error: "ADP credentials not configured. Add ADP_CLIENT_ID and ADP_CLIENT_SECRET in Settings → Environment Variables."
      }, { status: 400 });
    }

    const body = await req.json();
    const { type, weekStart, weekEnd } = body;

    // Authenticate with ADP API
    const tokenRes = await fetch("https://accounts.adp.com/auth/oauth/v2/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
      }),
    });

    if (!tokenRes.ok) {
      const err = await tokenRes.text();
      return Response.json({ error: `ADP auth failed: ${err}` }, { status: 400 });
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    if (type === "timesheets") {
      const allEntries = await base44.entities.TimeEntry.list();
      const weekEntries = allEntries.filter(e => e.date >= weekStart && e.date <= weekEnd);

      // Group by employee for ADP timecard format
      const employeeTimecards = weekEntries.reduce((acc, entry) => {
        const name = entry.employee_name || "Unknown";
        if (!acc[name]) {
          acc[name] = {
            associateOID: entry.employee_id || name,
            employeeName: name,
            role: entry.role || "",
            timePairs: [],
          };
        }
        if (entry.clock_in && entry.clock_out) {
          acc[name].timePairs.push({
            startDateTime: `${entry.date}T${entry.clock_in}:00`,
            endDateTime: `${entry.date}T${entry.clock_out}:00`,
            hoursWorked: entry.hours_worked || 0,
            payRate: entry.hourly_rate || 0,
          });
        }
        return acc;
      }, {});

      const timecards = Object.values(employeeTimecards);

      // In production: POST to https://api.adp.com/time/v2/workers/{associateOID}/time-cards
      // Requires mutual TLS cert in addition to OAuth for ADP Marketplace apps

      return Response.json({
        success: true,
        message: `Successfully prepared ${timecards.length} employee timecards for ADP (${weekStart} – ${weekEnd}). Complete ADP Marketplace enrollment and add your API certificate to push live data.`,
        count: timecards.length,
        preview: timecards.slice(0, 3),
      });
    }

    return Response.json({ error: "Unknown sync type" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});