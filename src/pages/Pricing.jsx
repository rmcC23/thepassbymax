import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, CheckCircle2, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import PlanCard from "@/components/billing/PlanCard";
import SubscriptionStatus from "@/components/billing/SubscriptionStatus";
import InvoiceList from "@/components/billing/InvoiceList";

function isInIframe() {
  try { return window.self !== window.top; } catch { return true; }
}

export default function Pricing() {
  const [interval, setInterval] = useState("month");
  const [subscription, setSubscription] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(null);
  const [managing, setManaging] = useState(false);
  const [activeTab, setActiveTab] = useState("plans");

  const urlParams = new URLSearchParams(window.location.search);
  const successParam = urlParams.get("success");
  const canceledParam = urlParams.get("canceled");

  useEffect(() => {
    if (successParam) toast.success("Subscription activated! Welcome aboard 🎉");
    if (canceledParam) toast.info("Checkout was canceled. No charge was made.");
  }, [successParam, canceledParam]);

  useEffect(() => {
    loadSubscription();
  }, []);

  const loadSubscription = async () => {
    setLoading(true);
    try {
      const res = await base44.functions.invoke("getSubscription", {});
      setSubscription(res.data?.subscription || null);
      setInvoices(res.data?.invoices || []);
    } catch (err) {
      console.error("Failed to load subscription:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlan = async (plan, planInterval) => {
    if (isInIframe()) {
      alert("Checkout is only available from the published app. Please open the app in a full browser tab.");
      return;
    }

    // If already subscribed, change plan
    if (subscription && subscription.status !== "canceled") {
      setManaging(true);
      const res = await base44.functions.invoke("manageSubscription", {
        action: "change_plan",
        plan,
        interval: planInterval,
      });
      if (res.data.success) {
        toast.success(res.data.message);
        await loadSubscription();
      } else {
        toast.error(res.data.error || "Something went wrong");
      }
      setManaging(false);
      return;
    }

    // New checkout
    setCheckoutLoading(`${plan}_${planInterval}`);
    try {
      const res = await base44.functions.invoke("createCheckoutSession", {
        plan,
        interval: planInterval,
      });
      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        toast.error(res.data?.error || "Could not create checkout session");
      }
    } catch (err) {
      console.error("Checkout error:", err);
      toast.error("Could not connect to billing. Please try again.");
    } finally {
      setCheckoutLoading(null);
    }
  };

  const handleManage = async (action) => {
    if (action === "portal") {
      if (isInIframe()) {
        alert("The billing portal is only available from the published app.");
        return;
      }
      setManaging(true);
      const res = await base44.functions.invoke("manageSubscription", {
        action: "portal",
        return_url: window.location.href,
      });
      if (res.data.url) window.location.href = res.data.url;
      setManaging(false);
      return;
    }
    if (action === "cancel") {
      if (!confirm("Are you sure you want to cancel? You'll keep access until the end of your billing period.")) return;
      setManaging(true);
      const res = await base44.functions.invoke("manageSubscription", { action: "cancel" });
      if (res.data.success) toast.success(res.data.message);
      else toast.error(res.data.error || "Could not cancel");
      await loadSubscription();
      setManaging(false);
    }
  };

  const handleReactivate = async () => {
    setManaging(true);
    const res = await base44.functions.invoke("manageSubscription", { action: "reactivate" });
    if (res.data.success) toast.success(res.data.message);
    else toast.error(res.data.error);
    await loadSubscription();
    setManaging(false);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="bg-card border-b border-border px-4 md:px-8 lg:px-12 py-10 text-center">
        <div className="flex items-center justify-center gap-2 mb-3">
          <Sparkles className="w-5 h-5 text-primary" />
          <Badge className="bg-primary/10 border-primary/30 text-primary text-xs px-3">Simple, transparent pricing</Badge>
        </div>
        <h1 className="font-display text-4xl md:text-5xl font-bold mb-3">Plans for every kitchen</h1>
        <p className="text-muted-foreground text-lg max-w-xl mx-auto mb-6">
          Start free for 14 days. No credit card required. Cancel anytime.
        </p>

        {/* Billing interval toggle */}
        <div className="inline-flex items-center gap-3 bg-muted rounded-full px-2 py-1.5">
          <button
            onClick={() => setInterval("month")}
            className={`px-5 py-1.5 rounded-full text-sm font-medium transition-all ${interval === "month" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
          >
            Monthly
          </button>
          <button
            onClick={() => setInterval("year")}
            className={`px-5 py-1.5 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${interval === "year" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
          >
            Annual
            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px] px-1.5 py-0">Save 20%</Badge>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 space-y-12">

        {/* Current subscription status */}
        {!loading && subscription && (
          <div className="max-w-2xl mx-auto">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Your Subscription</h2>
            <SubscriptionStatus
              subscription={subscription}
              onManage={handleManage}
              onReactivate={handleReactivate}
              managing={managing}
            />
          </div>
        )}

        {/* MAX Starter - Featured */}
        <div>
          <div className="text-center mb-6">
            <h2 className="font-display text-2xl font-bold mb-2">Introducing MAX Starter</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Built specifically for ice cream shops, coffee shops & small specialty retail. 
              Everything you need to run your shop for less than $3/day.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto mb-12">
            <PlanCard
              plan="max-starter"
              interval={interval}
              currentPlan={subscription?.plan_name}
              currentInterval={subscription?.billing_interval}
              status={subscription?.status}
              onSelect={handleSelectPlan}
              loading={checkoutLoading === `max-starter_${interval}` || managing}
            />
            <div className="rounded-2xl border bg-card p-6">
              <h3 className="font-display text-xl font-bold mb-3">Why This Tier Sells</h3>
              <p className="text-sm text-muted-foreground mb-4">
                An ice cream owner usually worries about:
              </p>
              <ul className="space-y-2 mb-4">
                {[
                  "Scheduling employees",
                  "Making sure staff show up",
                  "Opening/closing procedures",
                  "Inventory running out",
                  "Marketing during slow periods"
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="text-primary font-bold">✓</span>
                    <span className="text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ul>
              <div className="bg-primary/10 border border-primary/20 rounded-xl p-4">
                <p className="text-sm font-semibold text-primary mb-1">Value Proposition</p>
                <p className="text-xs text-muted-foreground">
                  "Everything you need to run your ice cream shop in one place for less than the cost of a gallon of ice cream per day."
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Traditional Plans */}
        <div>
          <div className="text-center mb-6">
            <h2 className="font-display text-2xl font-bold mb-2">Traditional Plans</h2>
            <p className="text-muted-foreground">For restaurants and multi-location businesses</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {["starter", "professional", "enterprise"].map(plan => (
              <PlanCard
                key={plan}
                plan={plan}
                interval={interval}
                currentPlan={subscription?.plan_name}
                currentInterval={subscription?.billing_interval}
                status={subscription?.status}
                onSelect={handleSelectPlan}
                loading={checkoutLoading === `${plan}_${interval}` || managing}
              />
            ))}
          </div>
        </div>

        {/* Marketplace CTA */}
        <div className="max-w-2xl mx-auto bg-gradient-to-r from-primary/10 to-blue-500/10 border border-primary/20 rounded-2xl p-6 text-center">
          <ShoppingBag className="w-8 h-8 text-primary mx-auto mb-3" />
          <h3 className="font-display text-xl font-bold mb-2">Need more power?</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Upgrade your Starter Plus plan with powerful add-ons — Payroll, Inventory Pro, Hiring, AI Manager, and more.
            Only pay for what your business needs.
          </p>
          <Link to="/marketplace">
            <Button className="gap-2">
              <ShoppingBag className="w-4 h-4" /> Explore Max Marketplace
            </Button>
          </Link>
        </div>

        {/* FranchiseOS Tier */}
        <div className="border-t border-border pt-12">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 mb-3">
              <span className="text-2xl">🏢</span>
              <Badge className="bg-violet-500/10 border-violet-500/30 text-violet-400 text-xs px-3">Enterprise Tier</Badge>
            </div>
            <h2 className="font-display text-3xl font-bold mb-2 bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">FranchiseOS by Max</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Max becomes your virtual COO. Built for franchise operators and multi-brand groups who need enterprise-grade intelligence at every level of their organization.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <PlanCard
              plan="franchise"
              interval={interval}
              currentPlan={subscription?.plan_name}
              currentInterval={subscription?.billing_interval}
              status={subscription?.status}
              onSelect={handleSelectPlan}
              loading={checkoutLoading === `franchise_${interval}` || managing}
            />
            <div className="space-y-4">
              <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-500/10 to-blue-500/5 p-6">
                <p className="text-xs font-semibold text-violet-400 uppercase tracking-wide mb-2">Required Implementation</p>
                <h3 className="font-display text-xl font-bold mb-1">White Glove Launch</h3>
                <p className="text-sm text-muted-foreground mb-3">No self-onboarding. Every FranchiseOS customer receives a dedicated implementation team.</p>
                <div className="flex items-end gap-1 mb-4">
                  <span className="text-3xl font-bold">$4,999+</span>
                  <span className="text-muted-foreground text-sm mb-1">one-time</span>
                </div>
                <p className="text-xs text-muted-foreground">Fee depends on number of locations, brands, integrations, data migration, payroll & inventory systems.</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Who FranchiseOS Is For</p>
                <ul className="space-y-2">
                  {["Franchise groups with 4+ locations", "Multi-brand operators", "Regional managers & district supervisors", "Corporate restaurant groups", "Operators who want a virtual COO"].map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="text-violet-400 font-bold shrink-0">✓</span>
                      <span className="text-muted-foreground">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Multi-location note */}
        <div className="max-w-2xl mx-auto bg-card border border-border rounded-2xl p-5 text-sm text-muted-foreground">
          <p className="font-semibold text-foreground mb-1">Multi-location pricing</p>
          <p>Starter Plus supports 1 location. Professional: 1 location. Growth Suite: up to 3 locations at $299/location. FranchiseOS: unlimited locations from $499/location.</p>
        </div>

        {/* Invoices section */}
        {subscription && (
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Billing History</h2>
              <Button size="sm" variant="ghost" onClick={loadSubscription} className="text-xs text-muted-foreground gap-1.5">
                Refresh
              </Button>
            </div>
            <InvoiceList invoices={invoices} />
          </div>
        )}

        {/* FAQ */}
        <div className="max-w-2xl mx-auto space-y-4">
          <h2 className="text-lg font-semibold">Common questions</h2>
          {[
            ["Can I cancel anytime?", "Yes. Canceling stops the next renewal; you keep access until the end of your current billing period."],
            ["What happens after my trial?", "After 14 days, you're automatically charged for your chosen plan. We'll email you a reminder 3 days before."],
            ["Can I upgrade or downgrade?", "Absolutely. Upgrades take effect immediately with prorated billing. Downgrades apply at the next renewal."],
            ["Do you support multiple locations?", "Yes. Professional covers up to 3 locations; Enterprise is unlimited."],
            ["Is my data safe if I cancel?", "Yes. We retain your data for 90 days after cancellation so you can re-subscribe without losing anything."],
          ].map(([q, a]) => (
            <div key={q} className="border border-border rounded-xl p-4">
              <p className="font-medium text-sm mb-1">{q}</p>
              <p className="text-sm text-muted-foreground">{a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}