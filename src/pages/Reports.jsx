import { Link } from "react-router-dom";
import { BarChart2, DollarSign, TrendingUp, Users, FileText, Receipt, Target, Wine, PieChart, ClipboardList, Star, AlertTriangle, Clock, Calendar, ShoppingBag, FlaskConical, Coins, Salad, Thermometer } from "lucide-react";

const REPORT_SECTIONS = [
  {
    label: "Finance & Cost",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/20",
    icon: DollarSign,
    reports: [
      { label: "Prime Cost Dashboard", path: "/prime-cost", desc: "Combined food & labor cost vs. revenue", icon: PieChart },
      { label: "P&L Report", path: "/profit-loss", desc: "Full profit & loss statement by month", icon: Receipt },
      { label: "Budget vs. Actual", path: "/budget-tracker", desc: "Track spending against budget targets", icon: Target },
      { label: "At-a-Glance Cost Sheet", path: "/cost-sheet", desc: "Weekly cost vs. budget with auto labor & food cost", icon: Target },
      { label: "Daily Journal / System Meeting", path: "/daily-journal", desc: "Daily sales entry and manager notes", icon: FileText },
      { label: "Daily Sales", path: "/daily-sales", desc: "Revenue by day, covers & avg check", icon: TrendingUp },
      { label: "POS Sales Import", path: "/pos-import", desc: "Import and sync POS sales data", icon: TrendingUp },
    ]
  },
  {
    label: "Food & Beverage Cost",
    color: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/20",
    icon: BarChart2,
    reports: [
      { label: "Food Cost Dashboard", path: "/food-cost-dashboard", desc: "Food cost % trend and invoice tracking", icon: BarChart2 },
      { label: "Liquor Cost Dashboard", path: "/liquor-cost-dashboard", desc: "Beverage cost % vs. liquor sales", icon: Wine },
      { label: "Food Cost Calculator", path: "/food-cost", desc: "Per-item food cost analysis", icon: DollarSign },
      { label: "Theoretical vs. Actual", path: "/theoretical-actual", desc: "Expected vs. real usage variances", icon: FlaskConical },
      { label: "Waste Log", path: "/waste-log", desc: "Track food waste by category & reason", icon: Salad },
      { label: "Price Trends", path: "/price-trends", desc: "Ingredient price history over time", icon: TrendingUp },
    ]
  },
  {
    label: "Labor & Payroll",
    color: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
    icon: Clock,
    reports: [
      { label: "Labor Reports", path: "/labor-reports", desc: "14 reports: actuals, overtime, punch audit, tip pooling & more", icon: ClipboardList },
      { label: "Labor Dashboard", path: "/labor-dashboard", desc: "Labor cost vs. projected sales chart", icon: BarChart2 },
      { label: "Payroll Runs", path: "/payroll-runs", desc: "Payroll history, pay stubs & processing", icon: DollarSign },
      { label: "Tip Calculator", path: "/tip-calculator", desc: "Tip distribution & minimum wage check", icon: Coins },
    ]
  },
  {
    label: "People & HR",
    color: "text-purple-400",
    bg: "bg-purple-500/10 border-purple-500/20",
    icon: Users,
    reports: [
      { label: "Performance Reviews", path: "/performance-reviews", desc: "Employee rating history and feedback", icon: Star },
      { label: "Incident Reports", path: "/incident-reports", desc: "Logged incidents by date and employee", icon: AlertTriangle },
      { label: "Time Off", path: "/time-off", desc: "Leave requests and approval history", icon: Calendar },
      { label: "Staff Availability", path: "/staff-availability", desc: "Employee availability by week", icon: Calendar },
      { label: "Venue Reports", path: "/venue-reports", desc: "Multi-location performance summary", icon: BarChart2 },
    ]
  },
  {
    label: "Operations",
    color: "text-cyan-400",
    bg: "bg-cyan-500/10 border-cyan-500/20",
    icon: ClipboardList,
    reports: [
      { label: "Temperature Logs", path: "/temperature-logs", desc: "Equipment temp compliance records", icon: Thermometer },
      { label: "Daily Checklists", path: "/daily-checklists", desc: "Opening/closing task completion audit", icon: ClipboardList },
      { label: "Equipment Log", path: "/equipment-log", desc: "Maintenance and equipment history", icon: ClipboardList },
      { label: "Purchase Orders", path: "/purchase-orders", desc: "PO history by vendor and status", icon: ShoppingBag },
      { label: "Banquets & Events", path: "/banquets", desc: "Event calendar and revenue reports", icon: Calendar },
    ]
  },
];

export default function Reports() {
  return (
    <div className="p-6 md:p-10 space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">Reports</h1>
        <p className="text-muted-foreground mt-1">All reports organized by category — click any to open.</p>
      </div>

      {REPORT_SECTIONS.map(section => {
        const SectionIcon = section.icon;
        return (
          <div key={section.label}>
            <div className="flex items-center gap-2 mb-3">
              <SectionIcon className={`w-4 h-4 ${section.color}`} />
              <h2 className={`font-semibold text-base ${section.color}`}>{section.label}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {section.reports.map(report => {
                const Icon = report.icon;
                return (
                  <Link
                    key={report.path}
                    to={report.path}
                    className={`group flex items-start gap-3 p-4 rounded-2xl border bg-card hover:bg-muted/40 transition-all duration-200 hover:scale-[1.01]`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${section.bg} border`}>
                      <Icon className={`w-4 h-4 ${section.color}`} />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground group-hover:text-primary transition-colors">{report.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{report.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}