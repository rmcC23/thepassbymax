import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const dateStr = yesterday.toISOString().split("T")[0];
    const monthKey = dateStr.substring(0, 7);
    const monthStart = `${monthKey}-01`;
    const monthEnd = dateStr;

    // Fetch all data in parallel
    const [salesAll, invoices, schedules, users] = await Promise.all([
      base44.asServiceRole.entities.DailySales.list(),
      base44.asServiceRole.entities.Invoice.list(),
      base44.asServiceRole.entities.Schedule.list(),
      base44.asServiceRole.entities.User.list(),
    ]);

    // Yesterday's sales
    const yesterdaySales = salesAll.filter(s => s.date === dateStr);
    const dailyRevenue = yesterdaySales.reduce((a, s) => a + (s.total_sales || 0), 0);
    const dailyCovers = yesterdaySales.reduce((a, s) => a + (s.covers || 0), 0);
    const avgCheck = dailyCovers > 0 ? dailyRevenue / dailyCovers : 0;

    // MTD sales
    const mtdSales = salesAll.filter(s => s.date >= monthStart && s.date <= monthEnd);
    const mtdRevenue = mtdSales.reduce((a, s) => a + (s.total_sales || 0), 0);

    // MTD food cost
    const mtdFoodCost = invoices
      .filter(i => i.invoice_date >= monthStart && i.invoice_date <= monthEnd && i.cost_type !== "Liquor")
      .reduce((a, i) => a + (i.total_amount || 0), 0);
    const mtdLiquorCost = invoices
      .filter(i => i.invoice_date >= monthStart && i.invoice_date <= monthEnd && i.cost_type === "Liquor")
      .reduce((a, i) => a + (i.total_amount || 0), 0);

    // Yesterday labor
    const yesterdaySchedules = schedules.filter(s => s.date === dateStr && !s.is_archived);
    const dailyLaborCost = yesterdaySchedules.reduce((a, s) => a + ((s.hours || 0) * (s.hourly_rate || 0)), 0);

    // MTD labor
    const mtdSchedules = schedules.filter(s => s.date >= monthStart && s.date <= monthEnd && !s.is_archived);
    const mtdLaborCost = mtdSchedules.reduce((a, s) => a + ((s.hours || 0) * (s.hourly_rate || 0)), 0);

    // Prime cost MTD
    const mtdPrimeCost = mtdFoodCost + mtdLiquorCost + mtdLaborCost;
    const mtdPrimePct = mtdRevenue > 0 ? ((mtdPrimeCost / mtdRevenue) * 100).toFixed(1) : "N/A";
    const foodCostPct = mtdRevenue > 0 ? ((mtdFoodCost / mtdRevenue) * 100).toFixed(1) : "N/A";
    const laborCostPct = mtdRevenue > 0 ? ((mtdLaborCost / mtdRevenue) * 100).toFixed(1) : "N/A";

    const fmt = (n) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const subject = `📊 Daily Flash Report — ${new Date(dateStr).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}`;

    const body = `
DAILY FLASH REPORT
${dateStr}
${"=".repeat(40)}

YESTERDAY'S PERFORMANCE
------------------------
Revenue:        ${fmt(dailyRevenue)}
Covers:         ${dailyCovers}
Avg Check:      ${fmt(avgCheck)}
Labor Cost:     ${fmt(dailyLaborCost)}
Labor %:        ${dailyRevenue > 0 ? ((dailyLaborCost / dailyRevenue) * 100).toFixed(1) : "N/A"}%

MONTH-TO-DATE (${monthKey})
------------------------
Revenue:        ${fmt(mtdRevenue)}
Food Cost:      ${fmt(mtdFoodCost)} (${foodCostPct}%)
Liquor Cost:    ${fmt(mtdLiquorCost)}
Labor Cost:     ${fmt(mtdLaborCost)} (${laborCostPct}%)
Prime Cost:     ${fmt(mtdPrimeCost)} (${mtdPrimePct}%)

${parseFloat(mtdPrimePct) > 60 ? "⚠️  ALERT: Prime Cost exceeds 60% target! Review food & labor costs immediately." : "✅  Prime Cost is within target range."}

${"=".repeat(40)}
Powered by The Pass
    `.trim();

    // Send to all admin users
    const admins = users.filter(u => u.role === "admin" && u.email);
    const emails = admins.length > 0 ? admins : [{ email: users[0]?.email }];

    for (const admin of emails) {
      if (!admin.email) continue;
      await base44.asServiceRole.integrations.Core.SendEmail({
        to: admin.email,
        subject,
        body,
      });
    }

    return Response.json({
      success: true,
      date: dateStr,
      daily_revenue: dailyRevenue,
      mtd_revenue: mtdRevenue,
      prime_cost_pct: mtdPrimePct,
      emails_sent: emails.filter(e => e.email).length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});