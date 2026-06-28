import { Link } from "react-router-dom";
import { RefreshCw, ArrowLeft } from "lucide-react";

const EFFECTIVE = "June 1, 2025";
const COMPANY = "MAX OS, Inc.";
const EMAIL = "billing@maxos.app";
const PRODUCT = "MAX OS";

export default function RefundPolicy() {
  return (
    <div className="min-h-screen" style={{ background: "#050B1E" }}>
      <div className="max-w-3xl mx-auto px-5 md:px-8 py-12">
        <Link to="/support" className="inline-flex items-center gap-2 text-sm mb-8 hover:opacity-70 transition-opacity" style={{ color: "#00E5FF" }}>
          <ArrowLeft className="w-4 h-4" /> Back to Support
        </Link>

        <div className="flex items-center gap-3 mb-2">
          <RefreshCw className="w-5 h-5" style={{ color: "#00E5FF" }} />
          <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#00E5FF" }}>Legal</p>
        </div>
        <h1 className="text-3xl font-bold mb-2" style={{ color: "#E2F0FF" }}>Refund Policy</h1>
        <p className="text-sm mb-10" style={{ color: "rgba(148,185,230,0.45)" }}>
          Effective Date: {EFFECTIVE} · Last Updated: {EFFECTIVE}
        </p>

        <div className="space-y-10 text-sm leading-relaxed" style={{ color: "rgba(148,185,230,0.75)" }}>

          <div className="rounded-xl p-5" style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.2)" }}>
            <p className="font-semibold mb-1" style={{ color: "#4ADE80" }}>Our Commitment</p>
            <p>We want you to love {PRODUCT}. If something isn't working right or you're unhappy for any reason, contact us at <a href={`mailto:${EMAIL}`} style={{ color: "#00E5FF" }}>{EMAIL}</a> and we'll do our best to make it right before you consider cancelling.</p>
          </div>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>1. General Policy</h2>
            <p className="mb-3">All {PRODUCT} subscriptions are prepaid and non-refundable by default. You may cancel at any time, and your access continues through the end of the current billing period. We do not issue prorated refunds for partial months or unused time.</p>
            <p>However, we offer refunds in the specific circumstances described below.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>2. Eligible Refund Scenarios</h2>

            <div className="space-y-4">
              <div className="p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.1)" }}>
                <p className="font-semibold mb-2" style={{ color: "#E2F0FF" }}>a) 7-Day Satisfaction Guarantee (New Subscriptions)</p>
                <p>If you are a first-time {PRODUCT} subscriber and are not satisfied for any reason, you may request a full refund within 7 days of your first paid charge. This applies once per account. To claim, contact us at {EMAIL} within 7 days with your account email.</p>
              </div>

              <div className="p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.1)" }}>
                <p className="font-semibold mb-2" style={{ color: "#E2F0FF" }}>b) Service Outage Credits</p>
                <p>If {PRODUCT} experiences a verified service outage exceeding 4 consecutive hours that materially impacts your use of the Service, you are entitled to a prorated credit for the affected days applied to your next invoice. Credits must be requested within 30 days of the outage. Outages due to scheduled maintenance, third-party services, or force majeure events do not qualify.</p>
              </div>

              <div className="p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.1)" }}>
                <p className="font-semibold mb-2" style={{ color: "#E2F0FF" }}>c) Duplicate Charges</p>
                <p>If you were charged more than once for the same billing period due to a technical error on our part, we will refund the duplicate charge promptly.</p>
              </div>

              <div className="p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.1)" }}>
                <p className="font-semibold mb-2" style={{ color: "#E2F0FF" }}>d) Unauthorized Charges</p>
                <p>If you believe a charge was made without your authorization, contact us immediately at {EMAIL}. We will investigate and, if verified, refund the unauthorized amount.</p>
              </div>

              <div className="p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.1)" }}>
                <p className="font-semibold mb-2" style={{ color: "#E2F0FF" }}>e) Annual Plans — Cancellation Within 30 Days</p>
                <p>If you purchased an annual subscription and cancel within 30 days of purchase (and have not previously received a refund), you may request a prorated refund for the remaining months. The first month is non-refundable. For example, if you cancel on day 31, you may receive a refund for up to 11 months.</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>3. Non-Refundable Items</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Monthly subscription fees after the 7-day satisfaction window</li>
              <li>Annual subscription fees after the 30-day window</li>
              <li>Add-on modules (from the MAX Marketplace)</li>
              <li>White glove setup and onboarding services once work has commenced</li>
              <li>Accounts suspended for Terms of Service violations</li>
              <li>Charges more than 90 days old</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>4. How to Request a Refund</h2>
            <ol className="list-decimal pl-5 space-y-2">
              <li>Email <a href={`mailto:${EMAIL}`} style={{ color: "#00E5FF" }}>{EMAIL}</a> with the subject line "Refund Request"</li>
              <li>Include your account email address and the reason for the request</li>
              <li>If requesting a service outage credit, include the date and duration of the issue you experienced</li>
              <li>We will respond within 2 business days to acknowledge your request</li>
              <li>Eligible refunds are processed within 5–10 business days and returned to your original payment method</li>
            </ol>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>5. Chargebacks</h2>
            <p>We encourage you to contact us before initiating a chargeback with your card issuer. Most issues can be resolved faster through our support team. Accounts with open chargebacks may be suspended pending resolution. If a chargeback is filed for a charge that we determine was valid, we reserve the right to terminate the account and pursue collection.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>6. Changes to This Policy</h2>
            <p>We may update this policy periodically. Changes will be communicated via email or in-app notice. Continued use of the Service after changes take effect constitutes acceptance of the revised policy.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>7. Contact</h2>
            <p>For billing and refund questions, contact us at <a href={`mailto:${EMAIL}`} style={{ color: "#00E5FF" }}>{EMAIL}</a>. We typically respond within 1 business day.</p>
          </section>

          <div className="pt-6 border-t flex flex-wrap gap-4 text-xs" style={{ borderColor: "rgba(56,189,248,0.1)" }}>
            <Link to="/terms-of-service" style={{ color: "#00E5FF" }}>Terms of Service</Link>
            <Link to="/privacy-policy" style={{ color: "#00E5FF" }}>Privacy Policy</Link>
            <Link to="/data-processing-agreement" style={{ color: "#00E5FF" }}>Data Processing Agreement</Link>
            <Link to="/subscription-terms" style={{ color: "#00E5FF" }}>Subscription Terms</Link>
          </div>
        </div>
      </div>
    </div>
  );
}