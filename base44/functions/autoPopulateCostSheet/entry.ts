import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // This runs on Sunday night — populate last week's cost sheet entries
    const now = new Date();
    // Find the most recent Sunday (end of work week)
    const dayOfWeek = now.getDay(); // 0 = Sunday
    const sundayOffset = dayOfWeek === 0 ? 0 : -(dayOfWeek);
    const weekEnd = new Date(now);
    weekEnd.setDate(now.getDate() + sundayOffset);
    weekEnd.setHours(23, 59, 59, 0);

    const weekStart = new Date(weekEnd);
    weekStart.setDate(weekEnd.getDate() - 6);
    weekStart.setHours(0, 0, 0, 0);

    const fmt = (d) => d.toISOString().slice(0, 10);
    const weekStartStr = fmt(weekStart);
    const weekEndStr = fmt(weekEnd);

    // Load budget config
    const budgets = await base44.asServiceRole.entities.CostSheetBudget.list();
    if (!budgets || budgets.length === 0) {
      return Response.json({ message: "No budget config found" });
    }
    const budget = budgets[0];

    // Load time entries for scheduled labor (Schedule entity) and actual labor (TimeEntry)
    const [schedules, timeEntries, invoices] = await Promise.all([
      base44.asServiceRole.entities.Schedule.filter({ week_start: weekStartStr }),
      base44.asServiceRole.entities.TimeEntry.list("-date", 500),
      base44.asServiceRole.entities.Invoice.list("-invoice_date", 500),
    ]);

    // Filter time entries for this week
    const weekTimeEntries = timeEntries.filter(t => t.date >= weekStartStr && t.date <= weekEndStr);
    const weekInvoices = invoices.filter(i => {
      const d = i.invoice_date || "";
      return d >= weekStartStr && d <= weekEndStr;
    });

    // Calculate scheduled labor cost
    const scheduledLaborCost = schedules.reduce((sum, s) => {
      if (!s.start_time || !s.end_time || !s.hourly_rate) return sum;
      const [sh, sm] = s.start_time.split(":").map(Number);
      const [eh, em] = s.end_time.split(":").map(Number);
      const hours = ((eh * 60 + em) - (sh * 60 + sm)) / 60;
      return sum + Math.max(0, hours) * s.hourly_rate;
    }, 0);

    // Calculate actual labor cost
    const actualLaborCost = weekTimeEntries.reduce((sum, t) => {
      return sum + ((t.hours_worked || 0) * (t.hourly_rate || 0));
    }, 0);

    // Calculate food & liquor cost from invoices
    const foodCost = weekInvoices
      .filter(i => (i.cost_type || "Food") === "Food")
      .reduce((s, i) => s + (i.total_amount || 0), 0);
    const liquorCost = weekInvoices
      .filter(i => i.cost_type === "Liquor")
      .reduce((s, i) => s + (i.total_amount || 0), 0);

    // Check if entry already exists for this week
    const existing = await base44.asServiceRole.entities.CostSheetEntry.filter({ week_start: weekStartStr });

    const autoMap = {
      scheduled_labor: scheduledLaborCost,
      actual_labor: actualLaborCost,
      food_cost_invoices: foodCost,
      liquor_cost_invoices: liquorCost,
    };

    const lineValues = (budget.line_items || []).map(item => ({
      line_id: item.id,
      line_name: item.name,
      actual_amount: item.auto_populate && item.auto_populate !== "none" ? (autoMap[item.auto_populate] || 0) : null,
      auto_populated: item.auto_populate && item.auto_populate !== "none",
    }));

    const entryData = {
      week_start: weekStartStr,
      week_end: weekEndStr,
      week_label: `${weekStartStr} – ${weekEndStr}`,
      budget_id: budget.id,
      line_values: lineValues,
      is_finalized: false,
    };

    if (existing && existing.length > 0) {
      // Only update the auto-populated fields, preserve manual entries
      const existingEntry = existing[0];
      const mergedValues = (existingEntry.line_values || []).map(lv => {
        const updated = lineValues.find(x => x.line_id === lv.line_id);
        if (updated && updated.auto_populated) return { ...lv, actual_amount: updated.actual_amount, auto_populated: true };
        return lv;
      });
      // Add any new line items not in existing
      lineValues.forEach(lv => {
        if (!mergedValues.find(x => x.line_id === lv.line_id)) mergedValues.push(lv);
      });
      await base44.asServiceRole.entities.CostSheetEntry.update(existingEntry.id, { line_values: mergedValues });
      return Response.json({ message: "Updated existing entry", week: weekStartStr });
    } else {
      await base44.asServiceRole.entities.CostSheetEntry.create(entryData);
      return Response.json({ message: "Created new entry", week: weekStartStr, scheduledLaborCost, actualLaborCost, foodCost, liquorCost });
    }
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});