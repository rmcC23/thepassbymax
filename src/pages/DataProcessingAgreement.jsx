import { Link } from "react-router-dom";
import { Database, ArrowLeft } from "lucide-react";

const EFFECTIVE = "June 1, 2025";
const COMPANY = "MAX OS, Inc.";
const EMAIL = "legal@maxos.app";
const PRODUCT = "MAX OS";

export default function DataProcessingAgreement() {
  return (
    <div className="min-h-screen" style={{ background: "#050B1E" }}>
      <div className="max-w-3xl mx-auto px-5 md:px-8 py-12">
        <Link to="/support" className="inline-flex items-center gap-2 text-sm mb-8 hover:opacity-70 transition-opacity" style={{ color: "#00E5FF" }}>
          <ArrowLeft className="w-4 h-4" /> Back to Support
        </Link>

        <div className="flex items-center gap-3 mb-2">
          <Database className="w-5 h-5" style={{ color: "#00E5FF" }} />
          <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#00E5FF" }}>Legal</p>
        </div>
        <h1 className="text-3xl font-bold mb-2" style={{ color: "#E2F0FF" }}>Data Processing Agreement</h1>
        <p className="text-sm mb-10" style={{ color: "rgba(148,185,230,0.45)" }}>
          Effective Date: {EFFECTIVE} · Applies to all {PRODUCT} subscribers
        </p>

        <div className="rounded-xl p-4 mb-8 text-sm" style={{ background: "rgba(0,229,255,0.06)", border: "1px solid rgba(0,229,255,0.15)", color: "rgba(148,185,230,0.75)" }}>
          <p><strong style={{ color: "#E2F0FF" }}>Note:</strong> This Data Processing Agreement ("DPA") supplements the {PRODUCT} Terms of Service and Privacy Policy. It applies when you use {PRODUCT} to process personal data of your employees, customers, or other individuals on your behalf, making {COMPANY} a data processor under applicable data protection laws (including GDPR).</p>
        </div>

        <div className="space-y-10 text-sm leading-relaxed" style={{ color: "rgba(148,185,230,0.75)" }}>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>1. Definitions</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong style={{ color: "#E2F0FF" }}>Controller</strong>: The entity (you, the customer) that determines the purposes and means of processing personal data.</li>
              <li><strong style={{ color: "#E2F0FF" }}>Processor</strong>: {COMPANY}, which processes personal data on behalf of the Controller.</li>
              <li><strong style={{ color: "#E2F0FF" }}>Data Subject</strong>: An identified or identifiable natural person whose personal data is processed.</li>
              <li><strong style={{ color: "#E2F0FF" }}>Personal Data</strong>: Any information relating to an identified or identifiable natural person.</li>
              <li><strong style={{ color: "#E2F0FF" }}>Processing</strong>: Any operation performed on personal data (collection, storage, retrieval, use, disclosure, deletion).</li>
              <li><strong style={{ color: "#E2F0FF" }}>Sub-processor</strong>: A third party engaged by {COMPANY} to process personal data in connection with the Service.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>2. Scope & Nature of Processing</h2>
            <p className="mb-3">{COMPANY} will process personal data only:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>As documented in this DPA and the Terms of Service</li>
              <li>On your documented instructions</li>
              <li>To the extent necessary to provide the Service</li>
              <li>In compliance with applicable data protection law</li>
            </ul>
            <div className="mt-4 p-4 rounded-lg" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.1)" }}>
              <p className="font-semibold mb-2" style={{ color: "#E2F0FF" }}>Categories of data processed:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Employee names, email addresses, phone numbers</li>
                <li>Employee roles, pay rates, schedules, and time clock records</li>
                <li>GPS coordinates and IP addresses (if clock-in verification is enabled)</li>
                <li>Training completion records and performance reviews</li>
                <li>Manager log entries and incident reports</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>3. Processor Obligations</h2>
            <p className="mb-3">{COMPANY} agrees to:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Process personal data only on your instructions (unless required by law)</li>
              <li>Ensure all authorized personnel are bound by confidentiality obligations</li>
              <li>Implement appropriate technical and organizational security measures</li>
              <li>Assist you in responding to data subject rights requests</li>
              <li>Notify you without undue delay (within 72 hours) of any personal data breach</li>
              <li>Support your compliance with security, breach notification, impact assessment, and consultation obligations</li>
              <li>Delete or return all personal data upon termination of the Service</li>
              <li>Make available all information necessary to demonstrate compliance with this DPA</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>4. Controller Obligations</h2>
            <p className="mb-3">You agree to:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Ensure you have lawful bases for any personal data you upload to the Service</li>
              <li>Obtain required consents from employees, customers, or other data subjects</li>
              <li>Comply with applicable data protection laws as a data controller</li>
              <li>Notify us promptly of any changes to your instructions or applicable legal requirements</li>
              <li>Not instruct us to process data in ways that violate applicable law</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>5. Security Measures</h2>
            <p className="mb-3">{COMPANY} implements and maintains the following technical and organizational measures:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>TLS 1.2+ encryption for all data in transit</li>
              <li>AES-256 encryption for data at rest</li>
              <li>Role-based access control (RBAC) limiting data access to authorized personnel</li>
              <li>Multi-factor authentication for administrative access</li>
              <li>Regular penetration testing and vulnerability assessments</li>
              <li>Automated backup systems with point-in-time recovery</li>
              <li>Monitoring and alerting for unauthorized access attempts</li>
              <li>Employee security training and background checks for data-handling staff</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>6. Sub-processors</h2>
            <p className="mb-3">You authorize {COMPANY} to engage the following sub-processors. We will notify you of any additions 30 days in advance:</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(56,189,248,0.15)" }}>
                    <th className="text-left py-2 pr-4 font-semibold" style={{ color: "#E2F0FF" }}>Sub-processor</th>
                    <th className="text-left py-2 pr-4 font-semibold" style={{ color: "#E2F0FF" }}>Purpose</th>
                    <th className="text-left py-2 font-semibold" style={{ color: "#E2F0FF" }}>Location</th>
                  </tr>
                </thead>
                <tbody className="space-y-1">
                  {[
                    ["Amazon Web Services", "Cloud hosting & storage", "USA / EU"],
                    ["Stripe, Inc.", "Payment processing", "USA"],
                    ["OpenAI", "AI assistant processing", "USA"],
                    ["SendGrid / Resend", "Transactional email delivery", "USA"],
                    ["Cloudflare", "CDN, DDoS protection", "USA / Global"],
                  ].map(([name, purpose, location]) => (
                    <tr key={name} style={{ borderBottom: "1px solid rgba(56,189,248,0.06)" }}>
                      <td className="py-2 pr-4" style={{ color: "#E2F0FF" }}>{name}</td>
                      <td className="py-2 pr-4">{purpose}</td>
                      <td className="py-2">{location}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>7. International Data Transfers</h2>
            <p>Some sub-processors are located outside the EU/EEA. {COMPANY} ensures such transfers are covered by appropriate safeguards, including Standard Contractual Clauses (SCCs) approved by the European Commission, or equivalent mechanisms under applicable law.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>8. Data Subject Rights</h2>
            <p>As the data controller, you are responsible for responding to data subject requests (access, rectification, erasure, portability, restriction, objection). {COMPANY} will assist you by providing appropriate technical tools and, upon request, cooperating in responding to legitimate requests. We will redirect any data subjects who contact us directly to you.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>9. Data Breach Notification</h2>
            <p>In the event of a personal data breach affecting your data, {COMPANY} will notify you without undue delay and no later than 72 hours after becoming aware of the breach. The notification will include the nature of the breach, categories and approximate number of data subjects and records affected, likely consequences, and measures taken or proposed.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>10. Audits</h2>
            <p>You may audit {COMPANY}'s compliance with this DPA up to once per year with 30 days' written notice, at your expense. We may provide our most recent third-party security audit report in lieu of an on-site audit.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>11. Termination</h2>
            <p>Upon expiration or termination of your subscription, {COMPANY} will delete all personal data within 90 days, unless retention is required by law. You may request a data export during this period at no cost.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#E2F0FF" }}>12. Contact</h2>
            <p>For DPA-related inquiries, contact us at <a href={`mailto:${EMAIL}`} style={{ color: "#00E5FF" }}>{EMAIL}</a>. For enterprise DPA customization or signed agreements, contact our sales team.</p>
          </section>

          <div className="pt-6 border-t flex flex-wrap gap-4 text-xs" style={{ borderColor: "rgba(56,189,248,0.1)" }}>
            <Link to="/terms-of-service" style={{ color: "#00E5FF" }}>Terms of Service</Link>
            <Link to="/privacy-policy" style={{ color: "#00E5FF" }}>Privacy Policy</Link>
            <Link to="/subscription-terms" style={{ color: "#00E5FF" }}>Subscription Terms</Link>
            <Link to="/refund-policy" style={{ color: "#00E5FF" }}>Refund Policy</Link>
          </div>
        </div>
      </div>
    </div>
  );
}