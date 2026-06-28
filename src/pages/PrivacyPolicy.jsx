import { Link } from "react-router-dom";
import { Lock, ArrowLeft } from "lucide-react";

const EFFECTIVE = "June 1, 2025";
const COMPANY = "MAX OS, Inc.";
const EMAIL = "privacy@maxos.app";
const PRODUCT = "MAX OS";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen" style={{ background: "#050B1E" }}>
      <div className="max-w-3xl mx-auto px-5 md:px-8 py-12">
        <Link to="/support" className="inline-flex items-center gap-2 text-sm mb-8 hover:opacity-70 transition-opacity" style={{ color: "#00E5FF" }}>
          <ArrowLeft className="w-4 h-4" /> Back to Support
        </Link>

        <div className="flex items-center gap-3 mb-2">
          <Lock className="w-5 h-5" style={{ color: "#00E5FF" }} />
          <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#00E5FF" }}>Legal</p>
        </div>
        <h1 className="text-3xl font-bold mb-2" style={{ color: "#E2F0FF" }}>Privacy Policy</h1>
        <p className="text-sm mb-10" style={{ color: "rgba(148,185,230,0.45)" }}>
          Effective Date: {EFFECTIVE} · Last Updated: {EFFECTIVE}
        </p>

        <div className="space-y-10 text-sm leading-relaxed" style={{ color: "rgba(148,185,230,0.75)" }}>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>1. Introduction</h2>
            <p>{COMPANY} ("we," "us," or "our") operates {PRODUCT} (the "Service"). This Privacy Policy explains what information we collect, how we use it, and your rights regarding your data. We are committed to protecting your privacy and handling your data responsibly.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>2. Information We Collect</h2>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2" style={{ color: "#E2F0FF" }}>Account & Business Information</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Name, email address, and password (hashed)</li>
                  <li>Business name, address, and phone number</li>
                  <li>Billing information (processed by Stripe — we do not store card numbers)</li>
                  <li>User role and permissions</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2" style={{ color: "#E2F0FF" }}>Restaurant Operations Data</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Employee records (names, contact info, roles, schedules, pay rates)</li>
                  <li>Time clock entries (clock-in/out times, IP addresses, GPS coordinates if enabled)</li>
                  <li>Sales, inventory, and food cost data you enter</li>
                  <li>SOPs, training content, checklists, and manager logs you create</li>
                  <li>Photos uploaded to checklists or incident reports</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2" style={{ color: "#E2F0FF" }}>Usage Data</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Pages visited, features used, and time spent in the app</li>
                  <li>Device type, browser, and operating system</li>
                  <li>IP address and approximate location</li>
                  <li>Error logs and crash reports</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2" style={{ color: "#E2F0FF" }}>AI Interaction Data</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Prompts and conversations with Max AI</li>
                  <li>AI-generated content (schedules, summaries, quiz questions)</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>3. How We Use Your Information</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>To provide, operate, and improve the Service</li>
              <li>To process payments and manage subscriptions</li>
              <li>To generate AI-powered insights, scheduling suggestions, and responses</li>
              <li>To send transactional emails (receipts, account alerts, shift notifications)</li>
              <li>To send product updates and feature announcements (you may opt out)</li>
              <li>To detect, investigate, and prevent fraudulent or unauthorized activity</li>
              <li>To comply with legal obligations</li>
              <li>To improve our AI models using anonymized and aggregated data</li>
            </ul>
            <p className="mt-3">We do not sell your personal data to third parties.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>4. Data Sharing</h2>
            <p className="mb-3">We share data only as necessary to provide the Service:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong style={{ color: "#E2F0FF" }}>Stripe</strong> — payment processing. Stripe's privacy policy governs payment data.</li>
              <li><strong style={{ color: "#E2F0FF" }}>OpenAI / AI Providers</strong> — to process AI assistant requests. Data is transmitted under data processing agreements.</li>
              <li><strong style={{ color: "#E2F0FF" }}>Cloud Infrastructure</strong> — hosting and storage providers (e.g., AWS, GCP). All providers are bound by data processing agreements.</li>
              <li><strong style={{ color: "#E2F0FF" }}>Legal Compliance</strong> — we may disclose data to law enforcement if required by law or valid legal process.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>5. Employee Data</h2>
            <p className="mb-3">If you use {PRODUCT} to manage employee records, you are the data controller for your employees' personal data. We process this data on your behalf as a data processor. You are responsible for:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Obtaining appropriate consent from your employees where required by law</li>
              <li>Ensuring your use of the Service complies with applicable employment and privacy laws</li>
              <li>Responding to employee data subject requests</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>6. Data Retention</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Active accounts: Data is retained for the duration of your subscription.</li>
              <li>Cancelled accounts: Data is retained for 90 days, then permanently deleted.</li>
              <li>Billing records: Retained for 7 years for legal and accounting purposes.</li>
              <li>Audit logs: Retained for 2 years.</li>
            </ul>
            <p className="mt-3">You may request early deletion of your data by contacting us at <a href={`mailto:${EMAIL}`} style={{ color: "#00E5FF" }}>{EMAIL}</a>.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>7. Security</h2>
            <p>We implement industry-standard security measures including TLS encryption in transit, AES-256 encryption at rest, role-based access controls, regular security audits, and multi-factor authentication options. However, no system is completely secure. We encourage you to use strong passwords and enable 2FA.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>8. Cookies</h2>
            <p>We use essential cookies for authentication and session management, and optional analytics cookies to understand how the Service is used. You may disable non-essential cookies in your browser, though some features may be affected.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>9. Your Rights</h2>
            <p className="mb-3">Depending on your jurisdiction, you may have the right to:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Access the personal data we hold about you</li>
              <li>Correct inaccurate or incomplete data</li>
              <li>Request deletion of your data ("right to be forgotten")</li>
              <li>Export your data in a portable format</li>
              <li>Object to or restrict certain processing activities</li>
              <li>Withdraw consent at any time (where processing is consent-based)</li>
            </ul>
            <p className="mt-3">To exercise any of these rights, contact us at <a href={`mailto:${EMAIL}`} style={{ color: "#00E5FF" }}>{EMAIL}</a>. We respond within 30 days.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>10. GDPR & CCPA</h2>
            <p className="mb-3">For EU/EEA users: We process your data on the legal bases of contract performance, legitimate interests, and where required, consent. You may lodge a complaint with your local data protection authority.</p>
            <p>For California residents: Under the CCPA, you have the right to know, delete, and opt out of the sale of personal information. We do not sell personal information. To make a request, contact us at {EMAIL}.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>11. Children's Privacy</h2>
            <p>The Service is not directed to individuals under 18. We do not knowingly collect personal data from minors. If you believe we have collected data from a minor, contact us immediately at {EMAIL}.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>12. Changes to This Policy</h2>
            <p>We may update this policy periodically. We will notify you via email or in-app notice before material changes take effect. Continued use of the Service after changes constitutes acceptance.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>13. Contact</h2>
            <p>For privacy-related questions or requests, contact our Privacy Team at <a href={`mailto:${EMAIL}`} style={{ color: "#00E5FF" }}>{EMAIL}</a>.</p>
          </section>

          <div className="pt-6 border-t flex flex-wrap gap-4 text-xs" style={{ borderColor: "rgba(56,189,248,0.1)", color: "rgba(148,185,230,0.4)" }}>
            <Link to="/terms-of-service" style={{ color: "#00E5FF" }}>Terms of Service</Link>
            <Link to="/data-processing-agreement" style={{ color: "#00E5FF" }}>Data Processing Agreement</Link>
            <Link to="/subscription-terms" style={{ color: "#00E5FF" }}>Subscription Terms</Link>
            <Link to="/refund-policy" style={{ color: "#00E5FF" }}>Refund Policy</Link>
          </div>
        </div>
      </div>
    </div>
  );
}