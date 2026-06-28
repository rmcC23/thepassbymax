/**
 * Max Proactive Monitor — Backend
 * Runs on a schedule to perform deeper analysis and push
 * critical findings as manager log entries for persistence.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { format, subDays, startOfWeek } from 'npm:date-fns@3.6.0';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Allow both authenticated admin calls AND scheduled (unauthenticated) calls
    let isScheduled = false;
    try {
      const user = await base44.auth.me();
      if (user?.role !== 'admin') {
        return Response.json({ error: 'Forbidden' }, { status: 403 });
      }
    } catch (_) {
      // Called from scheduler (no user token) — use service role
      isScheduled = true;
    }

    const db = isScheduled ? base44.asServiceRole : base44;
    const today = format(new Date(), 'yyyy-MM-dd');
    const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const findings = [];

    // ── 1. Sales vs budget ──────────────────────────────────────
    try {
      const [sales, budgets] = await Promise.all([
        db.entities.ActualSales.list('-date', 30),
        db.entities.BudgetTarget.list('-month_key', 2),
      ]);

      const monthKey = format(new Date(), 'yyyy-MM');
      const budget = budgets.find(b => b.month_key === monthKey);
      const monthSales = sales
        .filter(s => s.date?.startsWith(monthKey.slice(0, 7)))
        .reduce((sum, s) => sum + (s.total_sales || 0), 0);

      if (budget?.target_revenue && monthSales > 0) {
        const dayOfMonth = new Date().getDate();
        const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
        const expectedByNow = (budget.target_revenue / daysInMonth) * dayOfMonth;
        const gapPct = ((monthSales - expectedByNow) / expectedByNow) * 100;

        if (Math.abs(gapPct) > 10) {
          findings.push({
            type: gapPct < 0 ? 'warning' : 'info',
            area: 'Sales',
            detail: gapPct < 0
              ? `Month-to-date sales are ${Math.abs(gapPct).toFixed(1)}% below pace for the budget target.`
              : `Month-to-date sales are ${gapPct.toFixed(1)}% ahead of budget pace.`,
          });
        }
      }
    } catch (e) {
      console.error('Sales check error:', e.message);
    }

    // ── 2. Labor cost trend ─────────────────────────────────────
    try {
      const [shifts, sales] = await Promise.all([
        db.entities.ScheduleShift.filter({ week_start: weekStart }),
        db.entities.ActualSales.list('-date', 7),
      ]);

      const weekLaborCost = shifts.reduce((s, sh) => s + (sh.labor_cost || 0), 0);
      const weekRevenue = sales.slice(0, 7).reduce((s, r) => s + (r.total_sales || 0), 0);

      if (weekRevenue > 0 && weekLaborCost > 0) {
        const laborPct = (weekLaborCost / weekRevenue) * 100;
        if (laborPct > 35) {
          findings.push({
            type: 'critical',
            area: 'Labor',
            detail: `Labor is ${laborPct.toFixed(1)}% of revenue this week — significantly above the 30% target. Investigate scheduling or cut hours.`,
          });
        }
      }
    } catch (e) {
      console.error('Labor check error:', e.message);
    }

    // ── 3. Inventory critical items ─────────────────────────────
    try {
      const items = await db.entities.Ingredient.list('-updated_date', 300);
      const critical = items.filter(i => i.in_stock === false);
      const low = items.filter(i => i.in_stock !== false && i.low_stock_threshold && (i.quantity || 0) <= i.low_stock_threshold);

      if (critical.length > 0 || low.length >= 3) {
        findings.push({
          type: critical.length > 0 ? 'critical' : 'warning',
          area: 'Inventory',
          detail: `${critical.length} items are out of stock and ${low.length} items are below threshold. Immediate restocking may be required.`,
        });
      }
    } catch (e) {
      console.error('Inventory check error:', e.message);
    }

    // ── 4. Waste cost trend ─────────────────────────────────────
    try {
      const waste = await db.entities.WasteLog.list('-date', 7);
      const totalWaste = waste.reduce((s, w) => s + (w.total_cost || 0), 0);

      if (totalWaste > 300) {
        findings.push({
          type: totalWaste > 600 ? 'critical' : 'warning',
          area: 'Waste',
          detail: `$${totalWaste.toFixed(0)} in waste logged this week. Top reasons: ${
            [...new Set(waste.slice(0, 5).map(w => w.reason))].join(', ')
          }. Review prep and storage.`,
        });
      }
    } catch (e) {
      console.error('Waste check error:', e.message);
    }

    // ── 5. Unresolved manager log items ─────────────────────────
    try {
      const logs = await db.entities.ManagerLog.filter({ is_resolved: false, urgency: 'critical' });
      if (logs.length > 0) {
        findings.push({
          type: 'critical',
          area: 'Manager Logs',
          detail: `${logs.length} critical unresolved log item${logs.length > 1 ? 's' : ''} require attention: ${logs.slice(0, 2).map(l => l.title || 'Untitled').join('; ')}.`,
        });
      }
    } catch (e) {
      console.error('Log check error:', e.message);
    }

    // ── Save as a pinned manager log if findings exist ─────────
    if (findings.length > 0) {
      const body = [
        `Max Proactive Analysis — ${format(new Date(), 'MMMM d, yyyy')}`,
        '',
        ...findings.map(f => `[${f.type.toUpperCase()}] ${f.area}: ${f.detail}`),
        '',
        'Review each area in the dashboard for details.',
      ].join('\n');

      const urgency = findings.some(f => f.type === 'critical') ? 'critical'
                    : findings.some(f => f.type === 'warning') ? 'high'
                    : 'normal';

      await db.entities.ManagerLog.create({
        date: today,
        title: `Max Daily Analysis — ${findings.length} item${findings.length > 1 ? 's' : ''} flagged`,
        body,
        category: 'general',
        urgency,
        is_pinned: urgency === 'critical',
        author_name: 'Max AI',
      });

      console.log(`Max monitor: ${findings.length} findings saved.`);
    } else {
      console.log('Max monitor: All clear, no findings.');
    }

    return Response.json({
      success: true,
      findings: findings.length,
      summary: findings.map(f => `[${f.type}] ${f.area}`),
      date: today,
    });

  } catch (error) {
    console.error('Max proactive monitor error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});