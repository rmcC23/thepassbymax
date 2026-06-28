import { Link, useLocation } from "react-router-dom";
import { Home, Activity, TrendingUp, Package, Users, Sprout, Brain, X, CalendarDays, CheckSquare, ClipboardList, FileText, TimerIcon, Repeat2, CalendarCheck, Activity as ActivityIcon, PieChart, Wine, Target, Receipt, Plug, ShoppingCart, ShoppingBag, Trash2, Thermometer, Truck, FlaskConical, Salad, BookOpen, GraduationCap, ScrollText, Star, DollarSign, CalendarOff, Heart, UtensilsCrossed, CalendarDays as CalendarDaysIcon, Globe, Sparkles, Mic } from "lucide-react";
import { useState } from "react";
import { useRole } from "@/hooks/useRole";

const MOBILE_SECTIONS = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    color: "#00E5FF",
    items: [
      { path: "/", label: "Dashboard", icon: Home },
      { path: "/manager-dashboard", label: "Operations Center", icon: Activity },
      { path: "/reports", label: "Reports", icon: TrendingUp },
    ]
  },
  {
    id: "operations",
    label: "Operations",
    icon: Activity,
    color: "#38BDF8",
    items: [
      { path: "/scheduling", label: "Scheduling", icon: CalendarDays },
      { path: "/team", label: "Staff", icon: Users },
      { path: "/tasks-checklists", label: "Tasks", icon: CheckSquare },
      { path: "/daily-checklists", label: "Checklists", icon: ClipboardList },
      { path: "/manager-logbook", label: "Logbook", icon: FileText },
      { path: "/clock-in", label: "Clock In/Out", icon: TimerIcon },
      { path: "/shift-swaps", label: "Shift Swaps", icon: Repeat2 },
      { path: "/staff-availability", label: "Availability", icon: CalendarCheck },
      { path: "/end-of-shift", label: "End of Shift", icon: ActivityIcon },
    ]
  },
  {
    id: "financials",
    label: "Financials",
    icon: TrendingUp,
    color: "#4ADE80",
    items: [
      { path: "/daily-sales", label: "Sales", icon: TrendingUp },
      { path: "/profit-loss", label: "P&L Report", icon: Receipt },
      { path: "/prime-cost", label: "Prime Cost", icon: Activity },
      { path: "/food-cost-dashboard", label: "Food Cost", icon: PieChart },
      { path: "/liquor-cost-dashboard", label: "Liquor Cost", icon: Wine },
      { path: "/budget-tracker", label: "Budget vs Actual", icon: Target },
      { path: "/price-trends", label: "Price Trends", icon: TrendingUp },
      { path: "/invoice-reader", label: "Invoices", icon: FileText },
      { path: "/accounts-payable", label: "Accounts Payable", icon: Receipt },
      { path: "/pos-import", label: "POS Import", icon: Plug },
    ]
  },
  {
    id: "inventory",
    label: "Inventory",
    icon: Package,
    color: "#FACC15",
    items: [
      { path: "/inventory", label: "Stock Counts", icon: Package },
      { path: "/order-guide", label: "Order Guide", icon: ShoppingCart },
      { path: "/purchase-orders", label: "Purchase Orders", icon: ShoppingBag },
      { path: "/waste-log", label: "Waste Log", icon: Trash2 },
      { path: "/temperature-logs", label: "HACCP / Temps", icon: Thermometer },
      { path: "/vendors", label: "Vendors", icon: Truck },
      { path: "/theoretical-actual", label: "Theoretical vs Actual", icon: FlaskConical },
      { path: "/allergen-matrix", label: "Allergen Matrix", icon: Salad },
    ]
  },
  {
    id: "people",
    label: "People",
    icon: Users,
    color: "#A78BFA",
    items: [
      { path: "/applicant-tracking", label: "Hiring", icon: Users },
      { path: "/onboarding", label: "Onboarding", icon: GraduationCap },
      { path: "/training-center", label: "Training Center", icon: GraduationCap },
      { path: "/training-library", label: "Training Library", icon: BookOpen },
      { path: "/sops", label: "SOP Library", icon: ScrollText },
      { path: "/performance-reviews", label: "Performance Reviews", icon: Star },
      { path: "/payroll-runs", label: "Payroll", icon: DollarSign },
      { path: "/tip-calculator", label: "Tip Calculator", icon: DollarSign },
      { path: "/time-off", label: "Time Off", icon: CalendarOff },
      { path: "/benefits", label: "Benefits", icon: Heart },
    ]
  },
  {
    id: "growth",
    label: "Growth",
    icon: Sprout,
    color: "#FF4D7A",
    items: [
      { path: "/menu-builder", label: "Menu Engineering", icon: UtensilsCrossed },
      { path: "/recipes", label: "Recipe Library", icon: BookOpen },
      { path: "/banquets", label: "Catering & Events", icon: CalendarDaysIcon },
      { path: "/landing", label: "Website Builder", icon: Globe },
      { path: "/integrations", label: "Integrations", icon: Plug },
    ]
  },
  {
    id: "max-ai",
    label: "Max AI",
    icon: Brain,
    color: "#00E5FF",
    items: [
      { path: "/ai-assistant", label: "Ask Max", icon: Sparkles },
      { path: "/voice-assistant", label: "Voice Assistant", icon: Mic },
      { path: "/max-scheduler", label: "Max Scheduler", icon: Brain },
      { path: "/labor-analytics-dashboard", label: "Labor Analytics", icon: TrendingUp },
      { path: "/production", label: "Production Assistant", icon: ClipboardList },
      { path: "/haccp", label: "HACCP Assistant", icon: Activity },
      { path: "/dish-costing", label: "Dish Costing", icon: DollarSign },
      { path: "/recipe-adjuster", label: "Recipe Adjuster", icon: Sparkles },
    ]
  },
];

export default function MaxOSBottomDock() {
  const location = useLocation();
  const [openSection, setOpenSection] = useState(null);
  const { canViewFinancials, isAdmin } = useRole();

  const handleSectionClick = (sectionId) => {
    setOpenSection(openSection === sectionId ? null : sectionId);
  };

  const handleClose = () => setOpenSection(null);

  const getFilteredItems = (items) => {
    return items.filter(item => {
      if (!canViewFinancials && ["/profit-loss", "/prime-cost", "/food-cost-dashboard", "/liquor-cost-dashboard", "/budget-tracker", "/accounts-payable"].includes(item.path)) return false;
      if (!isAdmin && ["/applicant-tracking", "/onboarding", "/payroll-runs", "/benefits"].includes(item.path)) return false;
      return true;
    });
  };

  return (
    <>
      {/* Bottom Dock */}
      <div
        className="fixed bottom-0 left-0 right-0 z-40 flex justify-around items-center px-1 py-2 md:hidden"
        style={{
          background: "rgba(5,11,30,0.95)",
          backdropFilter: "blur(24px)",
          borderTop: "1px solid rgba(56,189,248,0.12)",
        }}
      >
        {MOBILE_SECTIONS.map((section) => {
          const Icon = section.icon;
          const isActive = openSection === section.id;

          return (
            <button
              key={section.id}
              onClick={() => handleSectionClick(section.id)}
              className="flex flex-col items-center gap-0.5 py-1 px-1.5"
            >
              <Icon
                className="w-5 h-5"
                style={{ color: isActive ? section.color : "rgba(148,185,230,0.4)" }}
              />
              <span
                className="text-[8px] uppercase tracking-wide font-medium"
                style={{
                  color: isActive ? section.color : "rgba(148,185,230,0.35)",
                  fontFamily: "Inter, sans-serif"
                }}
              >
                {section.label}
              </span>
              {isActive && (
                <span className="w-0.5 h-0.5 rounded-full" style={{ background: section.color, boxShadow: `0 0 4px ${section.color}` }} />
              )}
            </button>
          );
        })}
      </div>

      {/* Expanded Section Overlay */}
      {openSection && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={handleClose}
          />
          
          {/* Bottom Sheet */}
          <div
            className="absolute bottom-0 left-0 right-0 rounded-t-2xl overflow-hidden"
            style={{
              background: "linear-gradient(180deg, #08152F 0%, #050B1E 100%)",
              maxHeight: "70vh",
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "rgba(56,189,248,0.1)" }}>
              <div className="flex items-center gap-2">
                {(() => {
                  const section = MOBILE_SECTIONS.find(s => s.id === openSection);
                  const Icon = section?.icon;
                  return Icon && <Icon className="w-4 h-4" style={{ color: section.color }} />;
                })()}
                <span className="text-sm font-semibold" style={{ color: "#E2F0FF", fontFamily: "Inter" }}>
                  {MOBILE_SECTIONS.find(s => s.id === openSection)?.label}
                </span>
              </div>
              <button onClick={handleClose} className="p-1" style={{ color: "rgba(148,185,230,0.5)" }}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Items */}
            <div className="overflow-y-auto max-h-[50vh] p-2">
              {getFilteredItems(MOBILE_SECTIONS.find(s => s.id === openSection)?.items || []).map((item) => {
                const ItemIcon = item.icon;
                const isActive = location.pathname === item.path;
                const section = MOBILE_SECTIONS.find(s => s.id === openSection);
                
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={handleClose}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1"
                    style={{
                      background: isActive ? "rgba(56,189,248,0.1)" : "transparent",
                      borderLeft: isActive ? `2px solid ${section?.color}` : "2px solid transparent",
                    }}
                  >
                    <ItemIcon className="w-4 h-4" style={{ color: isActive ? section?.color : "rgba(148,185,230,0.5)" }} />
                    <span
                      className="text-sm flex-1"
                      style={{
                        color: isActive ? "#E2F0FF" : "rgba(148,185,230,0.65)",
                        fontFamily: "Inter"
                      }}
                    >
                      {item.label}
                    </span>
                    {isActive && (
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: section?.color, boxShadow: `0 0 4px ${section?.color}` }} />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}