import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const FEATURES = {
  "max-starter": [
    { category: "Max AI Assistant", items: ["Sales Q&A", "Labor Q&A", "Employee Q&A", "Inventory Q&A", "SOP Q&A"] },
    { category: "Employee Scheduling", items: ["Drag-and-drop builder", "Weekly schedules", "Availability tracking", "Shift swaps", "Schedule publishing", "Mobile access"] },
    { category: "Time Clock", items: ["Punch in/out", "Break tracking", "Overtime alerts", "Hours tracking"] },
    { category: "Team Messaging", items: ["Individual messages", "Team announcements", "Schedule notifications", "Read receipts"] },
    { category: "Daily Operations", items: ["Opening checklists", "Mid-day checklists", "Closing checklists", "Digital procedures"] },
    { category: "SOP Library", items: ["Recipe storage", "Procedure manuals", "Service standards", "Mobile access"] },
    { category: "Basic Inventory", items: ["Stock tracking", "Low-stock alerts", "Ingredient management", "Par levels"] },
    { category: "Sales Dashboard", items: ["Daily sales", "Weekly trends", "Monthly reports", "Labor %", "Best sellers"] },
    { category: "Website Builder", items: ["Homepage", "Menu page", "Contact page", "Hours & location"], comingSoon: true },
    { category: "Marketing Tools", items: ["Email campaigns", "SMS announcements", "Social media generator", "Promotion builder"], comingSoon: true },
    { category: "Employee Training", items: ["Digital manuals", "Onboarding", "Training videos", "Progress tracking"] },
  ],
  starter: [
    { category: "Team Management", items: ["Employee Profiles", "Scheduling & Shift Management", "Quick Clock In / Clock Out", "Timecard Tracking", "Shift Swaps", "Availability Requests", "Time-Off Requests"] },
    { category: "Daily Operations", items: ["Opening Checklists", "Closing Checklists", "Sidework Management", "Manager Logbook", "Task Assignments", "Team Messaging"] },
    { category: "Financials", items: ["Daily Sales Tracking", "Labor Cost Tracking", "Cash Deposit Tracking", "Cash Over/Short Tracking", "Weekly Performance Reports", "Basic Financial Dashboard"] },
    { category: "Inventory Lite", items: ["Inventory Counts", "Low Stock Alerts", "Order Reminders"] },
    { category: "AI Assistant", items: ["Max AI Assistant", "Restaurant Operations Questions", "Labor Insights", "Daily Performance Suggestions"] },
    { category: "POS Integrations (1 Location)", items: ["Toast", "Square", "Clover", "SpotOn", "Lightspeed"] },
  ],
  professional: [
    { category: "Everything in Starter Plus, PLUS:", items: ["1 location · Up to 50 employees included · Additional employees: $1/mo"] },
    { category: "Advanced Labor Management", items: ["Labor Forecasting", "Sales vs Labor Analysis", "Overtime Monitoring", "Labor Budget Targets", "Department Labor Tracking", "Labor Trend Reports"] },
    { category: "Advanced Financials", items: ["Prime Cost Dashboard", "Food Cost Dashboard", "Labor Cost Dashboard", "Weekly & Monthly Performance Reports", "Profitability Tracking", "Budget Goals"] },
    { category: "Advanced Inventory", items: ["Recipe Costing", "Menu Costing", "Vendor Management", "Purchase Orders", "Waste Tracking", "Inventory Variance Reports"] },
    { category: "Team Development", items: ["SOP Library", "Training Center", "Employee Certifications", "Digital Training Checklists", "Onboarding Workflows"] },
    { category: "AI Operations Suite", items: ["AI Manager (Max)", "Sales Forecasting", "Labor Recommendations", "Scheduling Suggestions", "Food Cost Alerts", "Business Health Reports"] },
    { category: "Automation", items: ["Shift Swap Requests", "Automated Schedule Publishing", "Automated Task Assignments", "Daily Manager Reports"] },
    { category: "Priority Support", items: ["Faster Support Response", "Setup Assistance"] },
  ],
  enterprise: [
    { category: "Everything in Professional, PLUS:", items: ["1–3 Locations · $299/location/month"] },
    { category: "Multi-Location Management", items: ["Up To 3 Locations", "Company Dashboard", "Location Comparison Reports", "Consolidated Financial Reporting", "Consolidated Inventory Reporting", "Cross-Location Labor Reporting", "Company Wide Messaging", "Company Wide SOPs"] },
    { category: "Executive Reporting", items: ["Executive Dashboard", "Company KPI Tracking", "Location Ranking", "Store Performance Scorecards", "Trend Analysis", "Profitability Analysis"] },
    { category: "Max Executive AI", items: ["Multi-Location Forecasting", "Executive Summaries", "Business Health Monitoring", "Expansion Planning Assistance", "Staffing Optimization", "Purchasing Recommendations", "CEO Mode — Ask Executive Max"] },
    { category: "HR & Recruiting", items: ["Applicant Tracking", "Digital Hiring Pipeline", "Employee Onboarding", "Performance Reviews", "Employee Development Tracking"] },
    { category: "Catering & Events", items: ["Event Management", "Banquet Management", "Catering Proposals", "Lead Tracking", "Event Calendars", "Event Revenue Reporting"] },
    { category: "Accounting & Payroll", items: ["Payroll Runs Included", "Payroll Reports", "Multi-Location Labor Allocation", "Invoice Processing", "Vendor Tracking"] },
    { category: "Integrations", items: ["QuickBooks", "ADP", "Gusto", "Toast", "Square", "Clover", "SpotOn", "Lightspeed"] },
  ],
  franchise: [
    { category: "Everything in Growth Suite, PLUS:", items: ["Unlimited Locations · Unlimited Brands · Unlimited Users"] },
    { category: "Unlimited Scale", items: ["Unlimited Restaurants", "Unlimited Brands", "Unlimited Users", "Unlimited Departments", "Unlimited Managers"] },
    { category: "Franchise Command Center", items: ["Enterprise Dashboard", "Region & District Management", "Territory Configuration", "Brand-Level Reporting", "Corporate Scorecards", "Location Drill-Down"] },
    { category: "Corporate Scorecards", items: ["Sales Tracking", "Labor Tracking", "Food Cost Tracking", "Prime Cost Tracking", "Guest Satisfaction", "Training Compliance", "Inspection Scores"] },
    { category: "Executive Max — Virtual COO", items: ["Daily Executive Briefing", "Ask Executive Max", "Multi-Brand Forecasting", "Benchmarking Engine", "Best Practice Engine", "AI Regional Manager", "AI Expansion Planner"] },
    { category: "Franchise Intelligence", items: ["Store vs Network Benchmarking", "Underperformance Detection", "Top Performer Analysis", "Best Practice Recommendations", "Labor Model Optimization", "Scheduling Intelligence"] },
    { category: "Franchise Training System", items: ["Corporate SOP Control", "Training Videos", "Certifications & Assessments", "Cross-Location Compliance Tracking"] },
    { category: "Franchise Audit System", items: ["Food Safety Audits", "Brand Audits", "Operations Audits", "Secret Shopper Programs", "Automated Scoring"] },
    { category: "Accounting & Integrations", items: ["Multi-Brand Payroll", "Multi-Location Labor Allocation", "QuickBooks", "ADP", "Gusto", "Toast", "Square", "Clover", "SpotOn", "Lightspeed"] },
  ],
  "large-restaurant": [
    { category: "Operations Command Center", items: ["Real-time dashboard", "Daily manager log", "Shift notes", "Department dashboards", "Task management", "Opening/closing checklists", "SOP library", "Employee accountability"] },
    { category: "Advanced Scheduling", items: ["Drag-and-drop scheduling", "Department-based scheduling", "Labor budget controls", "Availability management", "Time-off requests", "Shift swaps", "AI schedule recommendations", "Schedule templates"] },
    { category: "Max AI Restaurant Manager", items: ["Answer operational questions", "Build schedules", "Create SOPs", "Generate employee write-ups", "Create training materials", "Build marketing campaigns", "Analyze labor performance", "Recommend staffing changes"] },
    { category: "Team Communication", items: ["Company announcements", "Team messaging", "Department messaging", "Read receipts", "Manager communication hub", "Digital communication board"] },
    { category: "Training Center", items: ["Employee onboarding", "Training videos", "Training checklists", "Position certifications", "Progress tracking", "Digital employee handbook"] },
    { category: "Food Cost & Inventory Lite", items: ["Food cost calculator", "Recipe costing", "Menu engineering reports", "Waste tracking", "Vendor contacts", "Order reminders"] },
    { category: "Marketing Hub", items: ["Social media content generator", "Email campaign builder", "Promotion creator", "Event marketing tools", "Loyalty campaign builder", "AI-generated marketing plans"] },
    { category: "Website Builder", items: ["Full website creation", "Menu management", "Online forms", "Event inquiry forms", "Catering inquiry forms", "SEO tools"] },
    { category: "Reporting Suite", items: ["Labor reporting", "Sales dashboards", "Training completion reports", "Task completion reports", "Employee performance tracking", "Custom reports"] },
    { category: "POS Integrations", items: ["Toast", "Square", "Clover", "Revel", "Lightspeed", "Sales & labor trend analysis"] },
    { category: "Premium Support", items: ["Priority support", "Live onboarding", "Monthly business review with Max", "System setup assistance"] },
  ],
};

const PLAN_NAMES = {
  "max-starter": "MAX Starter",
  starter: "Starter Plus",
  professional: "Professional",
  enterprise: "Growth Suite",
  franchise: "FranchiseOS by Max",
  "large-restaurant": "Large Restaurant",
};

const PLAN_SUBTITLES = {
  starter: "Built for independent operators with up to 15 employees. Additional employees: $1.50/month each.",
  professional: "Designed for independent restaurants that want deeper control, better reporting, and more automation.",
  enterprise: "Multi-unit management for growing operators. 2 locations = $598/mo · 3 locations = $897/mo",
  franchise: "Max becomes your virtual COO, regional manager, analyst, trainer, auditor, and strategist.",
};

const PRICES = {
  "max-starter":   { month: 79,  year: 790  },
  starter:        { month: 49,  year: 470  },
  professional:   { month: 129, year: 1240 },
  enterprise:     { month: 299, year: 2870, perLocation: true },
  franchise:      { month: 499, year: null, custom: true },
  "large-restaurant": { month: 399, year: 3830 },
};

const COLORS = {
  "max-starter":      "border-primary ring-2 ring-primary/30",
  starter:            "border-border",
  professional:       "border-primary ring-2 ring-primary/30",
  enterprise:         "border-border",
  franchise:          "border-violet-500/60 ring-2 ring-violet-500/20",
  "large-restaurant": "border-primary ring-2 ring-primary/30",
};

const BADGES = {
  "max-starter":      "Perfect for Ice Cream Shops",
  starter:            null,
  professional:       "⭐ Most Popular",
  enterprise:         "Multi-Unit · Per Location",
  franchise:          "🏢 Enterprise · Virtual COO",
  "large-restaurant": "For Full-Service Restaurants",
};

export default function PlanCard({ plan, interval, currentPlan, currentInterval, status, onSelect, loading }) {
  const price = PRICES[plan][interval];
  const monthlyEquiv = interval === "year" ? Math.round(PRICES[plan].year / 12) : price;
  const savings = interval === "year" ? Math.round((PRICES[plan].month * 12 - PRICES[plan].year) / (PRICES[plan].month * 12) * 100) : 0;
  const isCurrentPlan = currentPlan === plan && (!currentInterval || currentInterval === interval) && (status === "active" || status === "trialing");
  const isDowngrade = currentPlan === "professional" && plan === "starter"
    || currentPlan === "enterprise" && (plan === "starter" || plan === "professional");
  const isUpgrade = !isCurrentPlan && !isDowngrade && currentPlan;
  const badge = BADGES[plan];
  const features = FEATURES[plan];
  const isMaxStarter = plan === "max-starter";
  const isLargeRestaurant = plan === "large-restaurant";
  const isStarterPlus = plan === "starter";
  const isProfessional = plan === "professional";
  const isEnterprise = plan === "enterprise";
  const isFranchise = plan === "franchise";
  const isCategorizedPlan = isMaxStarter || isLargeRestaurant || isStarterPlus || isProfessional || isEnterprise || isFranchise;

  return (
    <div className={cn(
      "relative flex flex-col rounded-2xl border bg-card p-6 transition-all",
      COLORS[plan],
      isCurrentPlan && "opacity-90"
    )}>
      {badge && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <Badge className="bg-primary text-primary-foreground px-3 py-1 text-xs font-semibold">{badge}</Badge>
        </div>
      )}

      <div className="mb-5">
        <h3 className={`font-display text-xl font-bold mb-1 ${isFranchise ? "bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent" : ""}`}>{PLAN_NAMES[plan] || plan}</h3>
        {PLAN_SUBTITLES[plan] && <p className="text-xs text-muted-foreground mb-2">{PLAN_SUBTITLES[plan]}</p>}
        {isFranchise ? (
          <div>
            <div className="flex items-end gap-1.5">
              <span className="text-4xl font-bold text-foreground">$499+</span>
              <span className="text-muted-foreground text-sm mb-1">/location/mo</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Custom contract pricing available · Requires White Glove Launch ($4,999+)</p>
          </div>
        ) : (
        <div className="flex items-end gap-1.5">
          <span className="text-4xl font-bold text-foreground">${interval === "year" ? monthlyEquiv : price}</span>
          <span className="text-muted-foreground text-sm mb-1">{isEnterprise ? "/location/mo" : "/mo"}</span>
        </div>
        )}
        {interval === "year" && (
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-muted-foreground">Billed ${price}/year</span>
            <Badge variant="secondary" className="text-emerald-400 bg-emerald-500/10 border-emerald-500/20 text-[10px] px-1.5">
              Save {savings}%
            </Badge>
          </div>
        )}
        {!isFranchise && interval === "month" && <p className="text-xs text-muted-foreground mt-1">Billed monthly</p>}
      </div>

      {isCurrentPlan ? (
        <Button disabled className="w-full mb-5 gap-2">
          <CheckCircle2 className="w-4 h-4" />
          Current Plan {status === "trialing" ? "(Trial)" : ""}
        </Button>
      ) : isFranchise ? (
        <Button
          className="w-full mb-5 gap-2 bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 text-white border-0"
          onClick={() => window.open("mailto:sales@thepassbymaxapp.com?subject=FranchiseOS Demo Request&body=Hi, I'd like to schedule a demo for FranchiseOS.", "_blank")}
        >
          Contact Sales — Get a Demo
        </Button>
      ) : (
        <Button
          onClick={() => onSelect(plan, interval)}
          disabled={loading}
          variant={plan === "professional" || plan === "starter" ? "default" : "outline"}
          className="w-full mb-5 gap-2"
        >
          {loading ? "Loading…" : isUpgrade ? <><Zap className="w-4 h-4" />Upgrade</> : isDowngrade ? "Downgrade" : "Get Started — 14 days free"}
        </Button>
      )}

      {isCategorizedPlan ? (
        <div className="flex-1 space-y-4 max-h-[500px] overflow-y-auto pr-2">
          {features.map((section, idx) => (
            <div key={idx} className="space-y-1.5">
              <h4 className="text-xs font-semibold text-primary uppercase tracking-wide flex items-center gap-1.5">
                {section.category}
                {section.comingSoon && <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/25 normal-case tracking-normal">Coming Soon</span>}
              </h4>
              <ul className="space-y-1">
                {section.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {isMaxStarter && (
            <div className="pt-3 mt-3 border-t border-border">
              <h4 className="text-xs font-semibold text-destructive uppercase tracking-wide mb-2">Not Included (Upgrade to Access)</h4>
              <ul className="space-y-1">
                {["Food Cost Analysis", "Vendor Management", "Advanced Inventory", "Multi-Location Dashboard", "Banquet/Event Management", "Labor Forecasting AI", "Payroll Integrations", "Custom Reporting", "Executive Dashboards"].map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <span className="text-destructive shrink-0">✕</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <ul className="space-y-2.5 flex-1">
          {features.map(f => (
            <li key={f} className="flex items-start gap-2.5 text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span className="text-muted-foreground">{f}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}