import { Link } from "react-router-dom";
import { CreditCard, ArrowLeft } from "lucide-react";

const EFFECTIVE = "June 1, 2025";
const COMPANY = "MAX OS, Inc.";
const EMAIL = "billing@maxos.app";
const PRODUCT = "MAX OS";

export default function SubscriptionTerms() {
  return (
    <div className="min-h-screen" style={{ background: "#050B1E" }}>
      <div className="max-w-3xl mx-auto px-5 md:px-8 py-12">
        <Link to="/support" className="inline-flex items-center gap-2 text-sm mb-8 hover:opacity-70 transition-opacity" style={{ color: "#00E5FF" }}>
          <ArrowLeft className="w-4 h-4" /> Back to Support
        </Link>

        <div className="flex items-center gap-3 mb-2">
          <CreditCard className="w-5 h-5" style={{ color: "#00E5FF" }} />
          <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#00E5FF" }}>Legal</p>
        </div>
        <h1 className="text-3xl font-bold mb-2" style={{ color: "#E2F0FF" }}>Subscription Terms</h1>
        <p className="text-sm mb-10" style={{ color: "rgba(148,185,230,0.45)" }}>
          Effective Date: {EFFECTIVE} · Last Updated: {EFFECTIVE}
        </p>

        <div className="space-y-10 text-sm leading-relaxed" style={{ color: "rgba(148,185,230,0.75)" }}>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>1. Subscription Plans</h2>
            <p className="mb-4">{PRODUCT} offers the following subscription plans. Prices are listed in USD and are subject to change with 30 days' notice:</p>
            <div className="space-y-3">
              {[
                { name: "Starter", monthly: "$49/mo", annual: "$470/yr", desc: "1 location, up to 25 employees, core scheduling, SOPs, checklists, and AI assistant." },
                { name: "Professional", monthly: "$129/mo", annual: "$1,240/yr", desc: "Up to 3 locations, up to 100 employees, full feature access including payroll prep and advanced analytics." },
                { name: "Enterprise", monthly: "$299/mo", annual: "$2,870/yr", desc: "Unlimited locations, unlimited employees, FranchiseOS, dedicated support, custom onboarding, and SLAs." },
                { name: "MAX Starter", monthly: "$79/mo", annual: "$790/yr", desc: "Single location with MAX AI features including executive briefing, AI scheduling, and proactive alerts." },
              ].map(plan => (
                <div key={plan.name} className="p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.1)" }}>
                  <div className="flex items-start justify-between gap-4 mb-1">
                    <p className="font-semibold" style={{ color: "#E2F0FF" }}>{plan.name}</p>
                    <div className="text-right text-xs" style={{ color: "#00E5FF" }}>
                      <span>{plan.monthly}</span> · <span>{plan.annual}</span>
                    </div>
                  </div>
                  <p className="text-xs">{plan.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>2. Billing Cycles</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong style={{ color: "#E2F0FF" }}>Monthly billing:</strong> Charged on the same day each month (the subscription start date). If the start date falls on the 29th–31st, billing occurs on the last day of shorter months.</li>
              <li><strong style={{ color: "#E2F0FF" }}>Annual billing:</strong> Charged once per year on the anniversary of your subscription start. Annual plans receive a discount equivalent to approximately 2 months free.</li>
              <li>All subscriptions automatically renew unless cancelled before the renewal date.</li>
              <li>You will receive a renewal reminder email 7 days before each billing date.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>3. Free Trial</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>New accounts receive a 14-day free trial on the Professional plan.</li>
              <li>No credit card is required to start the trial.</li>
              <li>To continue after the trial, you must add a payment method and select a plan.</li>
              <li>We send reminder emails at trial day 10 and 3 days before expiration.</li>
              <li>If you do not add payment details, access is suspended at trial end. Your data is retained for 30 days before deletion.</li>
              <li>One free trial per person or business. Creating duplicate accounts to extend a trial is a violation of our Terms of Service.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>4. Upgrades & Downgrades</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong style={{ color: "#E2F0FF" }}>Upgrades</strong> take effect immediately. You are charged a prorated amount for the remaining days in the current billing period at the higher plan rate.</li>
              <li><strong style={{ color: "#E2F0FF" }}>Downgrades</strong> take effect at the start of your next billing period. You continue to have access to your current plan features until then.</li>
              <li>When downgrading, if your current data (employees, locations) exceeds the limits of the new plan, you must reduce to within the new plan's limits before the downgrade date or access to excess data may be restricted.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>5. Payment Methods</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>We accept Visa, Mastercard, American Express, and Discover via Stripe.</li>
              <li>Enterprise customers may request invoice billing (Net-30 terms, minimum $299/mo commitment).</li>
              <li>All prices are in USD. Currency conversion fees are your responsibility.</li>
              <li>Payment card details are processed and stored by Stripe. We never store card numbers.</li>
              <li>You may update your payment method at any time from the Pricing page (Manage Billing).</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>6. Failed Payments</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>If a payment fails, we will retry the charge up to 3 times over 7 days.</li>
              <li>You will receive email notifications for each failed attempt.</li>
              <li>After 7 days of failed payment, your account will be suspended (read-only access).</li>
              <li>After 30 days of non-payment, your account may be terminated and data deleted.</li>
              <li>To restore access, update your payment method from the Pricing page.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>7. Add-Ons</h2>
            <p className="mb-3">Add-on modules (available from the MAX Marketplace) are billed separately at their listed monthly price and added to your monthly invoice. Add-ons:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Are billed monthly regardless of your base plan billing interval</li>
              <li>Can be added or removed at any time; removal takes effect at the next billing date</li>
              <li>Require an active base subscription; if your subscription is cancelled, all add-ons are cancelled</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>8. Price Changes</h2>
            <p>We may change subscription pricing with 30 days' written notice to your billing email. If you do not agree to a price change, you may cancel before the new pricing takes effect. Continued use after the effective date constitutes acceptance of the new pricing.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>9. Taxes</h2>
            <p>Prices listed do not include applicable taxes (sales tax, VAT, GST, etc.). We will add required taxes to your invoice based on your billing address. You are responsible for providing accurate billing address information. If you are tax-exempt, contact us at {EMAIL} before subscribing.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>10. Cancellation</h2>
            <p className="mb-3">You may cancel your subscription at any time from the Pricing page. Upon cancellation:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Your access continues until the end of the current billing period.</li>
              <li>No partial refunds are issued for the remainder of the billing period (see Refund Policy for exceptions).</li>
              <li>Your data is retained for 90 days after the subscription end date.</li>
              <li>You may reactivate your subscription within 90 days and recover all data.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>11. Contact</h2>
            <p>For billing questions, contact us at <a href={`mailto:${EMAIL}`} style={{ color: "#00E5FF" }}>{EMAIL}</a>.</p>
          </section>

          <div className="pt-6 border-t flex flex-wrap gap-4 text-xs" style={{ borderColor: "rgba(56,189,248,0.1)" }}>
            <Link to="/terms-of-service" style={{ color: "#00E5FF" }}>Terms of Service</Link>
            <Link to="/privacy-policy" style={{ color: "#00E5FF" }}>Privacy Policy</Link>
            <Link to="/data-processing-agreement" style={{ color: "#00E5FF" }}>Data Processing Agreement</Link>
            <Link to="/refund-policy" style={{ color: "#00E5FF" }}>Refund Policy</Link>
          </div>
        </div>
      </div>
    </div>
  );
}