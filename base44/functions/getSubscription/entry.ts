import Stripe from "npm:stripe@14";
import { createClientFromRequest } from "npm:@base44/sdk@0.8.31";

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY"));

  const user = await base44.auth.me();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { admin_user_id } = await req.json().catch(() => ({}));

  // Admin can look up any user's subscription
  const targetUserId = (user.role === "admin" && admin_user_id) ? admin_user_id : user.id;

  const subs = await base44.asServiceRole.entities.Subscription.filter({ user_id: targetUserId });
  const sub = subs[0] || null;

  if (!sub) {
    return Response.json({ subscription: null, invoices: [] });
  }

  // Optionally refresh from Stripe for live status
  let liveStatus = sub.status;
  if (sub.stripe_subscription_id) {
    try {
      const stripeSub = await stripe.subscriptions.retrieve(sub.stripe_subscription_id);
      liveStatus = stripeSub.status;
      if (liveStatus !== sub.status) {
        await base44.asServiceRole.entities.Subscription.update(sub.id, { status: liveStatus });
        sub.status = liveStatus;
      }
    } catch (e) {
      console.warn("Could not refresh from Stripe:", e.message);
    }
  }

  // Get recent invoices
  const invoices = await base44.asServiceRole.entities.BillingInvoice.filter(
    { user_id: targetUserId },
    "-created_date",
    20
  );

  return Response.json({ subscription: sub, invoices });
});