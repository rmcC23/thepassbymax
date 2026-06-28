import Stripe from "npm:stripe@14";
import { createClientFromRequest } from "npm:@base44/sdk@0.8.31";

const PRICE_IDS = {
  "max-starter_month":     "price_1ThcQ3ArNZymaJ7J3YpGDKtG",
  "max-starter_year":      "price_1ThcQ3ArNZymaJ7Jc9UkpoF6",
  starter_month:          "price_1TfpdAArNZymaJ7J6oIE4SaZ",
  starter_year:           "price_1TfpdAArNZymaJ7J6MucxG5n",
  professional_month:     "price_1TfpdAArNZymaJ7J6ysiabmP",
  professional_year:      "price_1TfpdAArNZymaJ7J1cnSlSAT",
  enterprise_month:       "price_1TfpdAArNZymaJ7J07eLxxVD",
  enterprise_year:        "price_1TfpdAArNZymaJ7JCPVgY0px",
  "large-restaurant_month": "price_1ThcS9ArNZymaJ7J2pLqRsTu",
  "large-restaurant_year":  "price_1ThcS9ArNZymaJ7J5vWxYzAb",
};

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY"));

  const user = await base44.auth.me();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { plan, interval, success_url, cancel_url, location_count = 1 } = await req.json();

  const priceKey = `${plan}_${interval}`;
  const priceId = PRICE_IDS[priceKey];
  if (!priceId) return Response.json({ error: `Unknown plan: ${priceKey}` }, { status: 400 });

  // Check if customer already exists
  const existing = await base44.entities.Subscription.filter({ user_id: user.id });
  let customerId = existing[0]?.stripe_customer_id;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      name: user.full_name,
      metadata: { user_id: user.id, base44_app_id: Deno.env.get("BASE44_APP_ID") },
    });
    customerId = customer.id;
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ["card"],
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    subscription_data: {
      trial_period_days: existing.length === 0 ? 14 : 0, // 14-day trial for new subscribers only
      metadata: {
        user_id: user.id,
        plan,
        interval,
        location_count: String(location_count),
      },
    },
    allow_promotion_codes: true,
    billing_address_collection: "auto",
    automatic_tax: { enabled: true },
    metadata: {
      user_id: user.id,
      user_email: user.email,
      user_name: user.full_name,
      plan,
      interval,
      location_count: String(location_count),
      base44_app_id: Deno.env.get("BASE44_APP_ID"),
    },
    success_url: success_url || `${req.headers.get("origin")}/pricing?success=1`,
    cancel_url: cancel_url || `${req.headers.get("origin")}/pricing?canceled=1`,
  });

  console.log("Checkout session created:", session.id, "for user:", user.id);
  return Response.json({ url: session.url, session_id: session.id });
});