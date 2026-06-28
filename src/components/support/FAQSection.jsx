import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  // Getting Started
  { category: "Getting Started", q: "How do I get started with MAX OS?", a: "Click the Setup Wizard in the sidebar — it walks you through adding your venue, departments, and employees in about 10 minutes. You can also load the Demo environment to explore with Joe's Pizza sample data first." },
  { category: "Getting Started", q: "Can multiple managers use the platform at the same time?", a: "Yes. MAX OS supports unlimited concurrent users. Each team member has their own account with role-based access. Changes sync in real-time across all sessions." },
  { category: "Getting Started", q: "Does MAX OS work on mobile?", a: "Fully. MAX OS is designed mobile-first. Managers can run checklists, log shift notes, and view schedules from the floor. Staff can clock in, view their schedule, and complete training from their phone." },
  { category: "Getting Started", q: "How do I import my existing employee data?", a: "Go to Team > Bulk Upload and download our CSV template. Fill it in with your employee data (name, role, department, hourly rate) and upload. The system imports all records in one step." },
  // Max AI
  { category: "Max AI", q: "What is Max AI and what can it do?", a: "Max is your AI restaurant manager — built into MAX OS and connected to all your data: schedules, SOPs, recipes, costs, and team records. Ask it anything: 'Who's working tonight?', 'What's our allergen policy?', 'Generate a quiz on food safety', or 'Summarize last week's labor cost'. Max gives direct answers instantly." },
  { category: "Max AI", q: "Is the Daily Executive Briefing from Max accurate?", a: "The Daily Briefing pulls live data from your account — actual schedules, logged sales, overtime hours, and inventory levels. The more data you enter into MAX OS, the more accurate and useful Max's briefings become. AI projections (like forecasted sales) are estimates based on your historical patterns." },
  { category: "Max AI", q: "Can Max build schedules automatically?", a: "Yes, with the AI Scheduling add-on. Describe what you need: 'Schedule 4 servers Friday 4–11pm, stay under $800 labor.' Max builds the schedule, checks for conflicts, and flags overtime risk before you publish." },
  // Scheduling
  { category: "Scheduling", q: "How does labor cost tracking work?", a: "Set your weekly labor target percentage in Scheduling Settings (gear icon). As you add shifts, the live bar calculates total labor cost vs. projected sales. It turns amber at 90% of target and red if exceeded. Max AI alerts you to at-risk shifts automatically." },
  { category: "Scheduling", q: "Can employees request time off or swap shifts?", a: "Yes. Employees submit swap or time-off requests from their profile. Managers receive a notification and can approve or deny from Shift Swaps in the sidebar. Approved swaps automatically update the schedule." },
  { category: "Scheduling", q: "Can I use schedule templates?", a: "Yes. Go to Scheduling > Templates to save any week as a template and re-apply it in future weeks. Great for recurring shift patterns." },
  // Locations
  { category: "Locations", q: "Can I use MAX OS for multiple locations?", a: "Yes. The Professional plan supports up to 3 locations. Enterprise is unlimited. Each location has its own schedule, checklists, and team — switch between them using the venue switcher in the top navigation." },
  { category: "Locations", q: "Can employees work across multiple locations?", a: "Yes. Assign employees to multiple locations under their profile. Labor hours roll up across all locations for overtime tracking." },
  // Billing
  { category: "Billing", q: "What happens after my free trial?", a: "After 14 days, your account prompts you to add a payment method to continue. We send reminder emails at day 10 and 3 days before expiration. You can cancel anytime before the trial ends with no charge." },
  { category: "Billing", q: "Can I get a refund?", a: "New subscribers can request a full refund within 7 days of their first paid charge — no questions asked. Annual plan holders who cancel within 30 days may receive a prorated refund for unused months. See our full Refund Policy for details." },
  { category: "Billing", q: "How do I cancel my subscription?", a: "Go to Pricing in the sidebar and click Cancel Subscription. Your access continues until the end of the current billing period. Your data is retained for 90 days after cancellation." },
  // Security
  { category: "Security & Data", q: "Is my data safe?", a: "All data is encrypted in transit (TLS) and at rest (AES-256). We use enterprise-grade infrastructure with role-based access controls and regular security audits. You can export your data at any time from Settings." },
  { category: "Security & Data", q: "Can employees see each other's data?", a: "By default, employees can only see their own schedule, training, and pay information. Managers see their team. Owners see everything. All permissions are configurable under User Permissions (admin only)." },
  // Technical
  { category: "Technical", q: "Can I connect my POS system?", a: "Yes. Go to Integrations in the sidebar to connect supported POS systems for automatic daily sales import. If your POS isn't listed, you can manually enter daily sales from the Daily Sales page." },
  { category: "Technical", q: "How do I report a bug or request a feature?", a: "Use the Bug Report tab right here in the Support Center. Describe what happened, what you expected, and your steps to reproduce. Our team reviews all reports within 1 business day." },
];

const CATEGORIES = ["All", ...Array.from(new Set(FAQS.map(f => f.category)))];

export default function FAQSection() {
  const [open, setOpen] = useState(null);
  const [cat, setCat] = useState("All");

  const filtered = cat === "All" ? FAQS : FAQS.filter(f => f.category === cat);

  return (
    <div className="space-y-5">
      {/* Category filter */}
      <div className="flex gap-2 flex-wrap">
        {CATEGORIES.map(c => (
          <button
            key={c}
            onClick={() => { setCat(c); setOpen(null); }}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all ${cat === c ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map((faq, i) => (
          <div key={i} className={`border rounded-xl overflow-hidden transition-all ${open === i ? "border-primary/40" : "border-border"}`}>
            <button
              className="w-full text-left flex items-center justify-between gap-4 p-4 hover:bg-muted/20 transition-colors"
              onClick={() => setOpen(open === i ? null : i)}
            >
              <span className="font-medium text-sm text-foreground leading-snug">{faq.q}</span>
              <ChevronDown className={`w-4 h-4 shrink-0 text-muted-foreground transition-transform ${open === i ? "rotate-180" : ""}`} />
            </button>
            {open === i && (
              <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed border-t border-border pt-3">
                {faq.a}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}