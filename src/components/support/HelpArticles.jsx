import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, ChevronRight, X, BookOpen } from "lucide-react";

const ARTICLES = [
  // Getting Started
  { id: "gs1", category: "Getting Started", title: "Setting up your restaurant for the first time", tags: ["setup", "onboarding", "venue"], body: "After signing in, go to **Setup Wizard** in the sidebar. You'll walk through: adding your venue, creating departments, inviting your first employees, and setting labor targets. The whole process takes about 10 minutes.\n\n**Key steps:**\n1. Add your venue name and address under Settings\n2. Create departments (Kitchen, FOH, Bar, etc.)\n3. Invite team members via the Team page\n4. Set your weekly labor target (typically 28–32%)" },
  { id: "gs2", category: "Getting Started", title: "Inviting your team members", tags: ["invite", "team", "employees"], body: "Go to **Team > Invite Team Member**. Enter their email and select a role. They'll receive an email with a secure link to create their account.\n\n**Roles available:**\n- **Employee** — clock in/out, view schedule, training\n- **Manager** — all of the above plus scheduling, checklists, logbook\n- **General Manager** — full access to financials and team management\n- **Owner/Director** — full platform access including billing" },
  { id: "gs3", category: "Getting Started", title: "How to run the Demo environment", tags: ["demo", "sample data", "tour"], body: "Go to **Demo** in the sidebar. Click 'Load Demo Data & Start Tour' — this seeds 22 employees, 46 shifts, 6 SOPs, 6 training lessons, and more into your account. The guided tour walks you through each feature in 3 minutes.\n\nYou can reset demo data at any time from the same page." },

  // Scheduling
  { id: "sch1", category: "Scheduling", title: "Creating and editing shifts", tags: ["shift", "schedule", "week"], body: "Open **Scheduling** from the sidebar. Click any empty cell on the weekly grid to add a shift — enter the employee, role, and start/end times. Click an existing shift chip to edit or delete it.\n\nTo use the AI Scheduler (Max), click the Sparkles icon in the top bar and describe your needs: 'Schedule 3 servers Friday 4pm–11pm'." },
  { id: "sch2", category: "Scheduling", title: "Setting labor cost targets", tags: ["labor", "cost", "target"], body: "Go to **Scheduling > Labor Settings** (the gear icon). Set your weekly labor target percentage (recommended 28–32% for most restaurants). The live bar on the scheduling grid turns amber when approaching your limit and red when exceeded." },
  { id: "sch3", category: "Scheduling", title: "Handling shift swaps and time-off requests", tags: ["swap", "time-off", "request"], body: "Employees submit swap or time-off requests from their profile or the **Shift Swaps** page. Managers receive a notification and can approve or deny from **Shift Swaps** in the sidebar. Approved swaps automatically update the schedule." },

  // SOPs & Training
  { id: "sop1", category: "SOPs & Training", title: "Creating a new SOP", tags: ["sop", "procedure", "document"], body: "Go to **SOPs** and click **New SOP**. Fill in the title, category, department, and body content (Markdown supported). Set whether it requires employee acknowledgement or a quiz. Once published, you can assign it to specific employees.\n\nSOPs support version history — every save creates a new version you can compare." },
  { id: "sop2", category: "SOPs & Training", title: "Assigning SOPs to employees", tags: ["assign", "sop", "employee"], body: "Open any SOP and click **Assign**. Select employees by name or filter by department. Set a due date if needed. Assigned employees will see the SOP in their training queue and receive a notification." },
  { id: "sop3", category: "SOPs & Training", title: "Creating training lessons and quizzes", tags: ["training", "quiz", "lesson"], body: "Go to **Training Center** and click **New Lesson**. Write the lesson content in Markdown. To add a quiz, click **Generate Quiz with Max** — the AI reads the lesson and creates 5–10 multiple-choice questions automatically.\n\nTrack completion under **Training Progress**." },

  // Checklists
  { id: "cl1", category: "Checklists", title: "Creating a daily checklist template", tags: ["checklist", "template", "opening", "closing"], body: "Go to **Daily Checklists > Templates** and click **New Template**. Set the checklist type (opening, closing, line check, etc.), department, frequency, and due time. Add tasks with optional photo requirements.\n\nOnce active, the system generates a checklist run each day at the start of the shift." },
  { id: "cl2", category: "Checklists", title: "Completing a checklist on mobile", tags: ["mobile", "checklist", "complete"], body: "Open **Daily Checklists** on your phone. Tap the active checklist for your shift. Check off each task as you complete it. For photo tasks, tap the camera icon to take a photo directly. The progress bar updates in real-time and notifies the manager when complete." },

  // Manager Logbook
  { id: "log1", category: "Manager Logbook", title: "Logging a shift entry", tags: ["logbook", "shift", "notes"], body: "Go to **Manager Logbook** and click **New Entry**. Select the shift (AM/PM), category (shift notes, equipment, guest incident, etc.), and urgency level. Add your notes and any photos. Entries can be flagged for follow-up with an assigned manager and due date." },

  // Billing
  { id: "bill1", category: "Billing", title: "Upgrading or downgrading your plan", tags: ["billing", "plan", "upgrade"], body: "Go to **Pricing** in the sidebar. Select the plan you want and click **Switch to this plan**. Upgrades take effect immediately with prorated billing. Downgrades apply at the start of your next billing period." },
  { id: "bill2", category: "Billing", title: "Canceling your subscription", tags: ["cancel", "subscription"], body: "Go to **Pricing** and click **Cancel Subscription**. Your access continues until the end of the current billing period. Your data is retained for 90 days after cancellation. You can reactivate anytime from the Pricing page." },
  { id: "bill3", category: "Billing", title: "Updating payment method", tags: ["payment", "card", "billing"], body: "Go to **Pricing > Manage Billing**. This opens the Stripe customer portal where you can update your credit card, view payment history, and download invoices." },

  // Account
  { id: "acc1", category: "Account", title: "Changing user roles and permissions", tags: ["role", "permission", "user"], body: "Go to **User Permissions** (admin only). Find the team member in the table and click Edit. Change their role or set granular permission overrides. Changes take effect immediately on their next page load." },
  { id: "acc2", category: "Account", title: "Setting up multi-location access", tags: ["location", "venue", "multi"], body: "If you have a Professional or Enterprise plan, go to **Venues** to add additional locations. Assign employees to specific venues under their profile. Managers with multi-location access can switch between venues using the venue switcher in the top navigation." },
];

const CATEGORIES = ["All", ...Array.from(new Set(ARTICLES.map(a => a.category)))];

export default function HelpArticles() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [open, setOpen] = useState(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return ARTICLES.filter(a => {
      const matchCat = category === "All" || a.category === category;
      const matchSearch = !q || a.title.toLowerCase().includes(q) || a.tags.some(t => t.includes(q)) || a.body.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [search, category]);

  const article = open ? ARTICLES.find(a => a.id === open) : null;

  return (
    <div className="space-y-5">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          className="pl-10 h-11"
          placeholder="Search help articles..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {search && (
          <button className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setSearch("")}>
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category filter */}
      <div className="flex gap-2 flex-wrap">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all ${category === cat ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Article detail panel */}
      {article && (
        <div className="bg-card border border-primary/30 rounded-2xl p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Badge className="text-xs mb-2 bg-primary/10 text-primary border-primary/30">{article.category}</Badge>
              <h3 className="font-semibold text-foreground">{article.title}</h3>
            </div>
            <button onClick={() => setOpen(null)} className="text-muted-foreground hover:text-foreground shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground/90 whitespace-pre-line leading-relaxed">
            {article.body.replace(/\*\*(.*?)\*\*/g, '$1')}
          </div>
        </div>
      )}

      {/* Article list */}
      <div className="space-y-2">
        {filtered.length === 0 && (
          <div className="text-center py-10 text-muted-foreground">
            <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No articles match your search.</p>
          </div>
        )}
        {filtered.map(a => (
          <button
            key={a.id}
            onClick={() => setOpen(open === a.id ? null : a.id)}
            className={`w-full text-left flex items-center justify-between gap-3 p-4 rounded-xl border transition-all ${open === a.id ? "border-primary/40 bg-primary/5" : "border-border bg-card hover:border-primary/30"}`}
          >
            <div className="min-w-0">
              <p className="font-medium text-sm text-foreground truncate">{a.title}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-muted-foreground">{a.category}</span>
                <span className="text-muted-foreground/30 text-xs">•</span>
                <div className="flex gap-1">
                  {a.tags.slice(0, 2).map(t => (
                    <span key={t} className="text-[10px] text-muted-foreground/60">{t}</span>
                  ))}
                </div>
              </div>
            </div>
            <ChevronRight className={`w-4 h-4 shrink-0 text-muted-foreground transition-transform ${open === a.id ? "rotate-90" : ""}`} />
          </button>
        ))}
      </div>
    </div>
  );
}