import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

const SPIKE_THRESHOLD = 0.05; // 5% change triggers analysis
const COOLDOWN_DAYS = 14;      // days before re-alerting on a dismissed item
const WEEKLY_VOLUME_FALLBACK = 5; // default units/week if unknown

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const payload = await req.json();

    // Support both direct API calls and entity automation payloads
    const priceLog = payload.data || payload;

    if (!priceLog?.ingredient_id || !priceLog?.cost_per_unit) {
      return Response.json({ error: 'Missing required fields: ingredient_id, cost_per_unit' }, { status: 400 });
    }

    const { ingredient_id, ingredient_name, vendor_name, cost_per_unit, unit, date } = priceLog;

    console.log(`[VendorMonitor] Analyzing price for ingredient: ${ingredient_name} (${ingredient_id})`);

    // 1. Fetch last 30 days of price history for this ingredient + vendor
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const cutoff = thirtyDaysAgo.toISOString().split('T')[0];

    const history = await base44.asServiceRole.entities.PriceLog.filter({ ingredient_id });
    const recentHistory = history.filter(h => h.date >= cutoff && h.vendor_name === vendor_name);

    if (recentHistory.length < 2) {
      console.log(`[VendorMonitor] Not enough history for ${ingredient_name}. Skipping.`);
      return Response.json({ skipped: true, reason: 'insufficient_history' });
    }

    // 2. Calculate 30-day average (excluding the new entry)
    const priorEntries = recentHistory.filter(h => h.id !== priceLog.id);
    const avg = priorEntries.reduce((sum, h) => sum + h.cost_per_unit, 0) / priorEntries.length;
    const changePct = (cost_per_unit - avg) / avg;
    const absChangePct = Math.abs(changePct);

    console.log(`[VendorMonitor] Avg: $${avg.toFixed(2)}, Current: $${cost_per_unit}, Change: ${(changePct * 100).toFixed(1)}%`);

    if (absChangePct < SPIKE_THRESHOLD) {
      console.log(`[VendorMonitor] Change below threshold. Skipping.`);
      return Response.json({ skipped: true, reason: 'below_threshold', changePct });
    }

    // 3. Cooldown check — don't re-alert if a recommendation was dismissed recently
    const existingRecs = await base44.asServiceRole.entities.VendorRecommendation.filter({ ingredient_id });
    const cooldownDate = new Date();
    cooldownDate.setDate(cooldownDate.getDate() - COOLDOWN_DAYS);

    const recentlyDismissed = existingRecs.find(r =>
      r.status === 'dismissed' &&
      r.dismissed_at &&
      new Date(r.dismissed_at) > cooldownDate
    );

    if (recentlyDismissed) {
      console.log(`[VendorMonitor] Recently dismissed recommendation exists. Cooling down.`);
      return Response.json({ skipped: true, reason: 'cooldown_active' });
    }

    // Avoid duplicate pending recommendations
    const pendingDuplicate = existingRecs.find(r => r.status === 'pending' && r.vendor_names?.includes(vendor_name));
    if (pendingDuplicate) {
      console.log(`[VendorMonitor] Pending recommendation already exists. Skipping.`);
      return Response.json({ skipped: true, reason: 'duplicate_pending' });
    }

    // 4. Determine recommendation type and calculate savings
    const isSpike = changePct > 0;
    const weeklyVolume = WEEKLY_VOLUME_FALLBACK;
    const monthlyVolume = weeklyVolume * 4.33;
    const monthlySavings = Math.abs(cost_per_unit - avg) * monthlyVolume;
    const recType = isSpike ? 'switch_vendor' : 'order_quantity';

    // 5. Ask Max (LLM) to generate a human-readable summary
    const llmPrompt = `
You are Max, an AI restaurant operations assistant. Analyze this ingredient price change and generate a short, actionable recommendation for a restaurant manager.

Ingredient: ${ingredient_name}
Vendor: ${vendor_name}
Unit: ${unit || 'unit'}
30-day average price: $${avg.toFixed(2)}
New price: $${cost_per_unit.toFixed(2)}
Price change: ${(changePct * 100).toFixed(1)}% ${isSpike ? 'INCREASE' : 'DECREASE'}
Estimated monthly impact: $${monthlySavings.toFixed(0)} (based on ~${monthlyVolume.toFixed(0)} units/month)

Generate a concise recommendation with:
1. A short title (max 8 words)
2. A 1-2 sentence summary with the key insight
3. A brief action suggestion
Return ONLY valid JSON.
    `.trim();

    const llmResult = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: llmPrompt,
      response_json_schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          summary: { type: 'string' },
          action: { type: 'string' }
        }
      }
    });

    const title = llmResult?.title || `${isSpike ? 'Price Spike' : 'Savings Opportunity'}: ${ingredient_name}`;
    const summary = llmResult?.summary || `${ingredient_name} from ${vendor_name} changed by ${(changePct * 100).toFixed(1)}% vs 30-day average.`;
    const details = JSON.stringify({
      avg_price: avg,
      new_price: cost_per_unit,
      change_pct: changePct,
      monthly_volume: monthlyVolume,
      monthly_savings: monthlySavings,
      action: llmResult?.action || '',
      history_count: priorEntries.length
    });

    // 6. Create the VendorRecommendation record
    const recommendation = await base44.asServiceRole.entities.VendorRecommendation.create({
      type: recType,
      title,
      summary,
      details,
      monthly_savings: monthlySavings,
      status: 'pending',
      vendor_names: vendor_name,
      ingredient_id,
      ingredient_name,
      old_price: avg,
      new_price: cost_per_unit,
      unit: unit || '',
      price_change_pct: changePct * 100,
      generated_at: new Date().toISOString()
    });

    console.log(`[VendorMonitor] Created recommendation: ${recommendation.id} — "${title}"`);

    // 7. If it's a spike and savings > $200/mo, also send an email digest to owners
    if (isSpike && monthlySavings > 200) {
      try {
        const owners = await base44.asServiceRole.entities.User.filter({ role: 'owner' });
        for (const owner of owners) {
          if (owner.email) {
            await base44.asServiceRole.integrations.Core.SendEmail({
              to: owner.email,
              subject: `⚠️ Price Alert: ${ingredient_name} up ${(changePct * 100).toFixed(1)}%`,
              body: `
Hi ${owner.full_name || 'there'},

Max detected a significant price change for ${ingredient_name}:

• Vendor: ${vendor_name}
• Previous avg: $${avg.toFixed(2)}/${unit || 'unit'}
• New price: $${cost_per_unit.toFixed(2)}/${unit || 'unit'}
• Change: +${(changePct * 100).toFixed(1)}%
• Estimated monthly impact: $${monthlySavings.toFixed(0)}

${summary}

Log in to The Pass to review and approve or dismiss this recommendation.

— Max, your restaurant operations AI
              `.trim()
            });
          }
        }
        console.log(`[VendorMonitor] Alert emails sent to ${owners.length} owner(s).`);
      } catch (emailErr) {
        console.error(`[VendorMonitor] Email send failed:`, emailErr.message);
      }
    }

    return Response.json({
      success: true,
      recommendation_id: recommendation.id,
      title,
      monthly_savings: monthlySavings,
      change_pct: changePct * 100
    });

  } catch (error) {
    console.error('[VendorMonitor] Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});