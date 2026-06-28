import { Link } from "react-router-dom";
import { Shield, ArrowLeft } from "lucide-react";

const EFFECTIVE = "June 1, 2025";
const COMPANY = "MAX OS, Inc.";
const EMAIL = "legal@maxos.app";
const PRODUCT = "MAX OS";

export default function TermsOfService() {
  return (
    <div className="min-h-screen" style={{ background: "#050B1E" }}>
      <div className="max-w-3xl mx-auto px-5 md:px-8 py-12">
        <Link to="/support" className="inline-flex items-center gap-2 text-sm mb-8 hover:opacity-70 transition-opacity" style={{ color: "#00E5FF" }}>
          <ArrowLeft className="w-4 h-4" /> Back to Support
        </Link>

        <div className="flex items-center gap-3 mb-2">
          <Shield className="w-5 h-5" style={{ color: "#00E5FF" }} />
          <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#00E5FF" }}>Legal</p>
        </div>
        <h1 className="text-3xl font-bold mb-2" style={{ color: "#E2F0FF" }}>Terms of Service</h1>
        <p className="text-sm mb-10" style={{ color: "rgba(148,185,230,0.45)" }}>
          Effective Date: {EFFECTIVE} · Last Updated: {EFFECTIVE}
        </p>

        <div className="space-y-10 text-sm leading-relaxed" style={{ color: "rgba(148,185,230,0.75)" }}>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>1. Acceptance of Terms</h2>
            <p>By accessing or using {PRODUCT} ("the Service"), operated by {COMPANY} ("we," "us," or "our"), you agree to be bound by these Terms of Service. If you do not agree, do not use the Service. These terms apply to all visitors, users, and customers.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>2. Description of Service</h2>
            <p className="mb-3">{PRODUCT} is a restaurant operations management platform that provides tools for employee scheduling, time tracking, training, SOPs, inventory management, food cost tracking, compliance, and AI-assisted management. The Service is offered on a subscription basis.</p>
            <p>We reserve the right to modify, suspend, or discontinue any aspect of the Service at any time with reasonable notice to active subscribers.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>3. Account Registration & Eligibility</h2>
            <p className="mb-3">You must be at least 18 years old and have the legal authority to enter contracts on behalf of your business to create an account. You are responsible for maintaining the confidentiality of your login credentials and for all activity under your account.</p>
            <p>You agree to provide accurate, current, and complete information during registration. We may suspend or terminate accounts that contain false information.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>4. Subscriptions & Billing</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Subscriptions are billed monthly or annually in advance.</li>
              <li>Fees are non-refundable except as described in our Refund Policy.</li>
              <li>We may change pricing with 30 days' written notice to active subscribers.</li>
              <li>Failed payments may result in service suspension after a 7-day grace period.</li>
              <li>Downgrades take effect at the end of the current billing period.</li>
              <li>Upgrades take effect immediately with prorated billing.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>5. Free Trial</h2>
            <p>New accounts may receive a free trial period. At the end of the trial, your selected plan will begin billing automatically unless you cancel before the trial ends. We will send a reminder email at least 3 days before your trial expires.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>6. Acceptable Use</h2>
            <p className="mb-3">You agree not to:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Use the Service for any unlawful purpose or in violation of applicable laws.</li>
              <li>Attempt to gain unauthorized access to any part of the Service or its systems.</li>
              <li>Reverse engineer, decompile, or extract source code from the Service.</li>
              <li>Use automated scripts, bots, or crawlers to access the Service.</li>
              <li>Upload malicious code, viruses, or any content that disrupts the Service.</li>
              <li>Resell or sublicense the Service without our express written consent.</li>
              <li>Use the Service to store, transmit, or process illegal content.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>7. Intellectual Property</h2>
            <p className="mb-3">The Service, including its design, code, content, trademarks, and AI models, is the intellectual property of {COMPANY}. You retain ownership of your data and any content you upload. You grant us a limited license to process your data solely to provide the Service.</p>
            <p>Nothing in these Terms transfers ownership of any intellectual property to you.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>8. Data & Privacy</h2>
            <p>Your use of the Service is subject to our <Link to="/privacy-policy" style={{ color: "#00E5FF" }}>Privacy Policy</Link>, which is incorporated into these Terms. By using the Service, you consent to our collection and use of data as described therein.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>9. Disclaimers</h2>
            <p className="mb-3">THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT.</p>
            <p>We do not warrant that the Service will be uninterrupted, error-free, or free from security vulnerabilities. AI-generated content (including Max AI responses) may be inaccurate and should be reviewed before acting upon.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>10. Limitation of Liability</h2>
            <p>TO THE MAXIMUM EXTENT PERMITTED BY LAW, {COMPANY.toUpperCase()} SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING LOSS OF PROFITS, DATA, BUSINESS, OR GOODWILL, ARISING FROM YOUR USE OF THE SERVICE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGES. OUR TOTAL LIABILITY SHALL NOT EXCEED THE AMOUNT YOU PAID IN THE 3 MONTHS PRECEDING THE CLAIM.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>11. Indemnification</h2>
            <p>You agree to indemnify and hold harmless {COMPANY} and its officers, directors, employees, and agents from any claims, losses, liabilities, damages, costs, or expenses (including attorney's fees) arising from your use of the Service, your violation of these Terms, or your violation of any third-party rights.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>12. Termination</h2>
            <p className="mb-3">We may suspend or terminate your account at any time for violations of these Terms, non-payment, or actions that harm the Service or other users. You may cancel your subscription at any time from the Pricing page.</p>
            <p>Upon termination, your data is retained for 90 days and then permanently deleted. You may export your data during this period.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>13. Governing Law & Disputes</h2>
            <p>These Terms are governed by the laws of the State of Delaware, USA, without regard to conflict of law principles. Any disputes shall be resolved through binding arbitration under the rules of the American Arbitration Association, except you may bring claims in small claims court for qualifying disputes.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>14. Changes to Terms</h2>
            <p>We may update these Terms from time to time. We will notify you via email or in-app notification at least 14 days before material changes take effect. Continued use of the Service after changes constitutes acceptance.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>15. Contact</h2>
            <p>For questions about these Terms, contact us at <a href={`mailto:${EMAIL}`} style={{ color: "#00E5FF" }}>{EMAIL}</a> or {COMPANY}, Legal Department.</p>
          </section>

          <div className="pt-6 border-t flex flex-wrap gap-4 text-xs" style={{ borderColor: "rgba(56,189,248,0.1)", color: "rgba(148,185,230,0.4)" }}>
            <Link to="/privacy-policy" style={{ color: "#00E5FF" }}>Privacy Policy</Link>
            <Link to="/data-processing-agreement" style={{ color: "#00E5FF" }}>Data Processing Agreement</Link>
            <Link to="/subscription-terms" style={{ color: "#00E5FF" }}>Subscription Terms</Link>
            <Link to="/refund-policy" style={{ color: "#00E5FF" }}>Refund Policy</Link>
          </div>
        </div>
      </div>
    </div>
  );
}