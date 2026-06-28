import Stripe from "npm:stripe@14";
import { createClientFromRequest } from "npm:@base44/sdk@0.8.31";

const PRICE_IDS = {
  starter_month:       "price_1TfpdAArNZymaJ7J6oIE4SaZ",
  starter_year:        "price_1TfpdAArNZymaJ7J6MucxG5n",
  professional_month:  "price_1TfpdAArNZymaJ7J6ysiabmP",
  professional_year:   "price_1TfpdAArNZymaJ7J1cnSlSAT",
  enterprise_month:    "price_1TfpdAArNZymaJ7J07eLxxVD",
  enterprise_year:     "price_1TfpdAArNZymaJ7JCPVgY0px",
};

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY"));

  const user = await base44.auth.me();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { action, plan, interval, return_url } = await req.json();

  // Get user's subscription
  const subs = await base44.entities.Subscription.filter({ user_id: user.id });
  const sub = subs[0];
  if (!sub) return Response.json({ error: "No active subscription found" }, { status: 404 });

  const stripeSubId = sub.stripe_subscription_id;
  const customerId = sub.stripe_customer_id;

  // --- CANCEL ---
  if (action === "cancel") {
    const updated = await stripe.subscriptions.update(stripeSubId, {
      cancel_at_period_end: true,
    });
    await base44.entities.Subscription.update(sub.id, {
      cancel_at_period_end: true,
      status: updated.status,
    });
    console.log("Subscription set to cancel at period end:", stripeSubId);
    return Response.json({ success: true, message: "Subscription will cancel at end of billing period." });
  }

  // --- REACTIVATE (undo cancel) ---
  if (action === "reactivate") {
    const updated = await stripe.subscriptions.update(stripeSubId, {
      cancel_at_period_end: false,
    });
    await base44.entities.Subscription.update(sub.id, {
      cancel_at_period_end: false,
      status: updated.status,
    });
    return Response.json({ success: true, message: "Subscription reactivated." });
  }

  // --- UPGRADE / DOWNGRADE ---
  if (action === "change_plan") {
    if (!plan || !interval) return Response.json({ error: "plan and interval required" }, { status: 400 });
    const priceKey = `${plan}_${interval}`;
    const newPriceId = PRICE_IDS[priceKey];
    if (!newPriceId) return Response.json({ error: `Unknown plan: ${priceKey}` }, { status: 400 });

    const stripeSub = await stripe.subscriptions.retrieve(stripeSubId);
    const itemId = stripeSub.items.data[0].id;

    const updated = await stripe.subscriptions.update(stripeSubId, {
      items: [{ id: itemId, price: newPriceId }],
      proration_behavior: "create_prorations",
    });

    const planInfo = { starter: 4900, professional: 12900, enterprise: 29900 };
    const yearInfo = { starter: 47000, professional: 124000, enterprise: 287000 };

    await base44.entities.Subscription.update(sub.id, {
      stripe_price_id: newPriceId,
      plan_name: plan,
      billing_interval: interval,
      amount_cents: interval === "year" ? yearInfo[plan] : planInfo[plan],
      status: updated.status,
      current_period_end: new Date(updated.current_period_end * 1000).toISOString(),
    });

    console.log("Plan changed to:", plan, interval, "for user:", user.id);
    return Response.json({ success: true, message: `Plan changed to ${plan} (${interval}ly).` });
  }

  // --- BILLING PORTAL ---
  if (action === "portal") {
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: return_url || `${req.headers.get("origin")}/pricing`,
    });
    return Response.json({ url: session.url });
  }

  return Response.json({ error: "Unknown action" }, { status: 400 });
});