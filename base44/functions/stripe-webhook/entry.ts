import Stripe from "npm:stripe@14";
import { createClientFromRequest } from "npm:@base44/sdk@0.8.31";

const PLAN_MAP = {
  "price_1ThcQ3ArNZymaJ7J3YpGDKtG": { name: "max-starter",   interval: "month", amount: 7900  },
  "price_1ThcQ3ArNZymaJ7Jc9UkpoF6": { name: "max-starter",   interval: "year",  amount: 79000 },
  "price_1TfpdAArNZymaJ7J6oIE4SaZ": { name: "starter",       interval: "month", amount: 4900  },
  "price_1TfpdAArNZymaJ7J6MucxG5n": { name: "starter",       interval: "year",  amount: 47000 },
  "price_1TfpdAArNZymaJ7J6ysiabmP": { name: "professional",  interval: "month", amount: 12900 },
  "price_1TfpdAArNZymaJ7J1cnSlSAT": { name: "professional",  interval: "year",  amount: 124000},
  "price_1TfpdAArNZymaJ7J07eLxxVD": { name: "enterprise",       interval: "month", amount: 29900  },
  "price_1TfpdAArNZymaJ7JCPVgY0px": { name: "enterprise",       interval: "year",  amount: 287000 },
  "price_1ThcS9ArNZymaJ7J2pLqRsTu": { name: "large-restaurant", interval: "month", amount: 39900  },
  "price_1ThcS9ArNZymaJ7J5vWxYzAb": { name: "large-restaurant", interval: "year",  amount: 383000 },
};

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY"));
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");

  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret);
  } catch (err) {
    console.error("Webhook signature failed:", err.message);
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  console.log("Stripe event:", event.type);

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const userId = session.metadata?.user_id;
      const userEmail = session.metadata?.user_email;
      const userName = session.metadata?.user_name;

      if (!userId) {
        console.log("No user_id in metadata, skipping");
        return Response.json({ received: true });
      }

      // Retrieve full subscription from Stripe
      const stripeSub = await stripe.subscriptions.retrieve(session.subscription, {
        expand: ["default_payment_method", "latest_invoice"],
      });

      const priceId = stripeSub.items.data[0]?.price?.id;
      const planInfo = PLAN_MAP[priceId] || { name: "starter", interval: "month", amount: 4900 };
      const pm = stripeSub.default_payment_method;

      // Upsert subscription record
      const existing = await base44.asServiceRole.entities.Subscription.filter({ user_id: userId });
      const subData = {
        user_id: userId,
        user_email: userEmail,
        user_name: userName,
        stripe_customer_id: session.customer,
        stripe_subscription_id: stripeSub.id,
        stripe_price_id: priceId,
        plan_name: planInfo.name,
        billing_interval: planInfo.interval,
        status: stripeSub.status,
        amount_cents: planInfo.amount,
        trial_start: stripeSub.trial_start ? new Date(stripeSub.trial_start * 1000).toISOString() : null,
        trial_end: stripeSub.trial_end ? new Date(stripeSub.trial_end * 1000).toISOString() : null,
        current_period_start: new Date(stripeSub.current_period_start * 1000).toISOString(),
        current_period_end: new Date(stripeSub.current_period_end * 1000).toISOString(),
        cancel_at_period_end: stripeSub.cancel_at_period_end,
        payment_method_brand: pm?.card?.brand || "",
        payment_method_last4: pm?.card?.last4 || "",
        last_payment_status: "succeeded",
        last_payment_date: new Date().toISOString(),
      };

      if (existing.length > 0) {
        await base44.asServiceRole.entities.Subscription.update(existing[0].id, subData);
      } else {
        await base44.asServiceRole.entities.Subscription.create(subData);
      }
    }

    else if (event.type === "customer.subscription.updated") {
      const stripeSub = event.data.object;
      const priceId = stripeSub.items.data[0]?.price?.id;
      const planInfo = PLAN_MAP[priceId] || {};

      const existing = await base44.asServiceRole.entities.Subscription.filter({
        stripe_subscription_id: stripeSub.id
      });
      if (existing.length > 0) {
        await base44.asServiceRole.entities.Subscription.update(existing[0].id, {
          stripe_price_id: priceId,
          plan_name: planInfo.name || existing[0].plan_name,
          billing_interval: planInfo.interval || existing[0].billing_interval,
          amount_cents: planInfo.amount || existing[0].amount_cents,
          status: stripeSub.status,
          trial_end: stripeSub.trial_end ? new Date(stripeSub.trial_end * 1000).toISOString() : null,
          current_period_start: new Date(stripeSub.current_period_start * 1000).toISOString(),
          current_period_end: new Date(stripeSub.current_period_end * 1000).toISOString(),
          cancel_at_period_end: stripeSub.cancel_at_period_end,
          canceled_at: stripeSub.canceled_at ? new Date(stripeSub.canceled_at * 1000).toISOString() : null,
        });
      }
    }

    else if (event.type === "customer.subscription.deleted") {
      const stripeSub = event.data.object;
      const existing = await base44.asServiceRole.entities.Subscription.filter({
        stripe_subscription_id: stripeSub.id
      });
      if (existing.length > 0) {
        await base44.asServiceRole.entities.Subscription.update(existing[0].id, {
          status: "canceled",
          canceled_at: new Date().toISOString(),
        });
      }
    }

    else if (event.type === "invoice.paid") {
      const invoice = event.data.object;
      const existing = await base44.asServiceRole.entities.Subscription.filter({
        stripe_customer_id: invoice.customer
      });

      if (existing.length > 0) {
        const sub = existing[0];
        // Update subscription payment info
        await base44.asServiceRole.entities.Subscription.update(sub.id, {
          last_payment_status: "succeeded",
          last_payment_date: new Date().toISOString(),
          last_invoice_url: invoice.hosted_invoice_url,
          last_invoice_pdf: invoice.invoice_pdf,
          status: "active",
        });

        // Store invoice record
        const priceId = invoice.lines?.data[0]?.price?.id;
        const planInfo = PLAN_MAP[priceId] || {};
        await base44.asServiceRole.entities.BillingInvoice.create({
          user_id: sub.user_id,
          user_email: sub.user_email,
          user_name: sub.user_name,
          subscription_id: sub.id,
          stripe_invoice_id: invoice.id,
          stripe_customer_id: invoice.customer,
          invoice_number: invoice.number,
          plan_name: planInfo.name || sub.plan_name,
          billing_interval: planInfo.interval || sub.billing_interval,
          amount_cents: invoice.subtotal,
          tax_cents: invoice.tax || 0,
          total_cents: invoice.total,
          currency: invoice.currency,
          status: "paid",
          period_start: invoice.period_start ? new Date(invoice.period_start * 1000).toISOString() : null,
          period_end: invoice.period_end ? new Date(invoice.period_end * 1000).toISOString() : null,
          paid_at: new Date().toISOString(),
          invoice_url: invoice.hosted_invoice_url,
          invoice_pdf: invoice.invoice_pdf,
          payment_method_brand: invoice.payment_intent?.payment_method?.card?.brand || "",
          payment_method_last4: invoice.payment_intent?.payment_method?.card?.last4 || "",
          line_items: (invoice.lines?.data || []).map(l => ({
            description: l.description,
            amount_cents: l.amount,
            quantity: l.quantity || 1,
          })),
        });
      }
    }

    else if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object;
      const existing = await base44.asServiceRole.entities.Subscription.filter({
        stripe_customer_id: invoice.customer
      });
      if (existing.length > 0) {
        await base44.asServiceRole.entities.Subscription.update(existing[0].id, {
          last_payment_status: "failed",
          status: "past_due",
        });
      }
    }

    else if (event.type === "customer.subscription.trial_will_end") {
      // Trial ending in 3 days — log it
      const stripeSub = event.data.object;
      console.log("Trial ending soon for subscription:", stripeSub.id);
      // Could send notification here
    }

  } catch (err) {
    console.error("Error processing webhook:", err.message);
    return Response.json({ error: err.message }, { status: 500 });
  }

  return Response.json({ received: true });
});