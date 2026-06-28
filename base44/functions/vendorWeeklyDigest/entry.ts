import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

/**
 * Vendor Weekly Digest — runs every Sunday night.
 * Scans ALL pending VendorRecommendations and emails a consolidated
 * savings report to every owner on the platform.
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Must be admin or scheduled (no user context on scheduled runs)
    let user = null;
    try { user = await base44.auth.me(); } catch (_) {}
    if (user && user.role !== 'admin' && user.role !== 'owner') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 1. Fetch all pending recommendations
    const pending = await base44.asServiceRole.entities.VendorRecommendation.filter({ status: 'pending' });

    if (pending.length === 0) {
      console.log('[WeeklyDigest] No pending recommendations. Nothing to send.');
      return Response.json({ sent: false, reason: 'no_pending_recommendations' });
    }

    // 2. Aggregate totals
    const totalSavings = pending.reduce((sum, r) => sum + (r.monthly_savings || 0), 0);
    const spikes = pending.filter(r => r.type === 'switch_vendor');
    const opportunities = pending.filter(r => r.type === 'order_quantity');

    // 3. Build recommendation rows for the email
    const recRows = pending
      .sort((a, b) => (b.monthly_savings || 0) - (a.monthly_savings || 0))
      .slice(0, 10) // top 10 by savings impact
      .map(r => {
        const changePct = r.price_change_pct ? `${r.price_change_pct > 0 ? '+' : ''}${r.price_change_pct.toFixed(1)}%` : '';
        const savings = r.monthly_savings ? `$${r.monthly_savings.toFixed(0)}/mo` : '';
        return `• ${r.ingredient_name || 'Ingredient'} (${r.vendor_names || 'Vendor'}): ${changePct} — ${savings} potential savings\n  ${r.summary || ''}`;
      }).join('\n\n');

    const emailBody = `
Hi there,

Here is your weekly Vendor Intelligence Digest from Max.

━━━━━━━━━━━━━━━━━━━━━━━
📊 WEEKLY SUMMARY
━━━━━━━━━━━━━━━━━━━━━━━
Total Pending Recommendations: ${pending.length}
⚠️  Price Spikes:              ${spikes.length}
💰 Savings Opportunities:       ${opportunities.length}
💵 Total Monthly Savings Potential: $${totalSavings.toFixed(0)}

━━━━━━━━━━━━━━━━━━━━━━━
TOP RECOMMENDATIONS
━━━━━━━━━━━━━━━━━━━━━━━
${recRows}

━━━━━━━━━━━━━━━━━━━━━━━

Log in to The Pass → Vendor Intelligence to review and approve or dismiss these recommendations.

— Max, your restaurant operations AI
    `.trim();

    // 4. Send to all owners
    const owners = await base44.asServiceRole.entities.User.filter({ role: 'owner' });
    let sent = 0;
    for (const owner of owners) {
      if (owner.email) {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: owner.email,
          subject: `📦 Weekly Vendor Digest: ${pending.length} recommendations, $${totalSavings.toFixed(0)}/mo in savings`,
          body: emailBody
        });
        sent++;
      }
    }

    console.log(`[WeeklyDigest] Sent digest to ${sent} owner(s). ${pending.length} recommendations, $${totalSavings.toFixed(0)}/mo potential.`);

    return Response.json({ success: true, sent, recommendations: pending.length, total_savings: totalSavings });

  } catch (error) {
    console.error('[WeeklyDigest] Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});