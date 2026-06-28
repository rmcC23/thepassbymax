import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// FIX #AUTO-01: Gracefully falls back to all admin users if OWNER_EMAIL_LIST is not set,
// instead of hard-failing every Monday with a 400 error.

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Determine recipients: env var first, then fallback to all admin users
    let recipients = [];
    const ownerEmails = Deno.env.get("OWNER_EMAIL_LIST") || "";
    if (ownerEmails.trim()) {
      recipients = ownerEmails.split(",").map(e => e.trim()).filter(Boolean);
    } else {
      // Fallback: find all admin/owner users
      const allUsers = await base44.asServiceRole.entities.User.list();
      recipients = allUsers
        .filter(u => u.role === 'admin' || u.role === 'owner' || u.role === 'director')
        .map(u => u.email)
        .filter(Boolean);
    }

    if (recipients.length === 0) {
      console.warn("weeklyOwnerReport: No recipients found. Set OWNER_EMAIL_LIST secret or ensure admin users have emails.");
      return Response.json({ success: true, message: "No recipients configured, skipping." });
    }

    // Calculate last week's date range (Mon–Sun)
    const now = new Date();
    const dayOfWeek = now.getDay();
    const daysToLastMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const lastMonday = new Date(now);
    lastMonday.setDate(now.getDate() - daysToLastMonday - 7);
    lastMonday.setHours(0, 0, 0, 0);
    const lastSunday = new Date(lastMonday);
    lastSunday.setDate(lastMonday.getDate() + 6);
    lastSunday.setHours(23, 59, 59, 999);

    const toYMD = (d) => d.toISOString().slice(0, 10);
    const weekStart = toYMD(lastMonday);
    const weekEnd = toYMD(lastSunday);

    const allInvoices = await base44.asServiceRole.entities.Invoice.list("-invoice_date", 1000);
    const weekInvoices = allInvoices.filter(inv => {
      const d = inv.invoice_date || (inv.created_date || "").slice(0, 10);
      return d >= weekStart && d <= weekEnd;
    });

    const foodInvoices = weekInvoices.filter(i => (i.cost_type || "Food") === "Food");
    const liquorInvoices = weekInvoices.filter(i => i.cost_type === "Liquor");
    const foodTotal = foodInvoices.reduce((s, i) => s + (i.total_amount || 0), 0);
    const liquorTotal = liquorInvoices.reduce((s, i) => s + (i.total_amount || 0), 0);
    const grandTotal = foodTotal + liquorTotal;

    const allSales = await base44.asServiceRole.entities.DailySales.list("-date", 365);
    const weekSales = allSales.filter(s => s.date >= weekStart && s.date <= weekEnd);
    const totalRevenue = weekSales.reduce((s, e) => s + (e.total_sales || 0), 0);

    const foodPct = totalRevenue > 0 ? ((foodTotal / totalRevenue) * 100).toFixed(1) : null;
    const liquorPct = totalRevenue > 0 ? ((liquorTotal / totalRevenue) * 100).toFixed(1) : null;
    const combinedPct = totalRevenue > 0 ? ((grandTotal / totalRevenue) * 100).toFixed(1) : null;
    const fmt = (n) => `$${n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;

    const foodRows = foodInvoices.length > 0
      ? foodInvoices.map(i => `  • ${i.vendor || "—"}${i.invoice_number ? ` #${i.invoice_number}` : ""} | ${i.invoice_date || "—"} | ${fmt(i.total_amount || 0)}`).join("\n")
      : "  (no food invoices this week)";

    const liquorRows = liquorInvoices.length > 0
      ? liquorInvoices.map(i => `  • ${i.vendor || "—"}${i.invoice_number ? ` #${i.invoice_number}` : ""} | ${i.invoice_date || "—"} | ${fmt(i.total_amount || 0)}`).join("\n")
      : "  (no liquor invoices this week)";

    const revenueSection = totalRevenue > 0
      ? `REVENUE\n${"─".repeat(38)}\n  Total Sales:            ${fmt(totalRevenue)}\n  Food Cost %:            ${foodPct || "N/A"}%\n  Liquor Cost %:          ${liquorPct || "N/A"}%\n  Combined Cost %:        ${combinedPct || "N/A"}%\n\n`
      : "  (no sales data this week)\n\n";

    const body = `WEEKLY COST REPORT
Week of ${weekStart} – ${weekEnd}
Generated: ${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}

${"═".repeat(38)}
SUMMARY
${"─".repeat(38)}
  Total Food Cost:        ${fmt(foodTotal)} (${foodInvoices.length} invoice${foodInvoices.length !== 1 ? "s" : ""})
  Total Liquor Cost:      ${fmt(liquorTotal)} (${liquorInvoices.length} invoice${liquorInvoices.length !== 1 ? "s" : ""})
  Combined Total:         ${fmt(grandTotal)}

${revenueSection}${"═".repeat(38)}
FOOD INVOICES
${"─".repeat(38)}
${foodRows}

${"═".repeat(38)}
LIQUOR INVOICES
${"─".repeat(38)}
${liquorRows}

${"─".repeat(38)}
Sent automatically every Monday by MAX OS`;

    const subject = `Weekly Cost Report — Week of ${weekStart}`;
    const results = [];
    for (const email of recipients) {
      await base44.asServiceRole.integrations.Core.SendEmail({ to: email, subject, body });
      results.push(email);
    }

    console.log(`weeklyOwnerReport sent to: ${results.join(", ")}`);
    return Response.json({ success: true, sent_to: results, week: `${weekStart} – ${weekEnd}`, food_total: foodTotal, liquor_total: liquorTotal });
  } catch (error) {
    console.error("weeklyOwnerReport error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});