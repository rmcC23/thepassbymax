const inter = { fontFamily: "Inter, sans-serif" };

const TOOLS = [
  "Scheduling", "SOP Library", "Max AI", "Training Center", "Daily Checklists",
  "Labor Analytics", "Food Cost Dashboard", "Invoice Reader", "Shift Swaps",
  "Time Off Manager", "Applicant Tracking", "Onboarding", "Performance Reviews",
  "Tip Calculator", "Payroll Runs", "Temperature Logs", "HACCP Plans",
  "Allergen Matrix", "Waste Log", "Order Guide", "Inventory", "Purchase Orders",
  "Vendor Portal", "Budget Tracker", "P&L Reports", "Prime Cost Tracker",
  "Recipe Costing", "Menu Builder", "Clock In / Out", "Labor Reports",
  "Team Messaging", "Video Rooms", "Banquet Reports", "Accounts Payable",
];

export default function ToolsScrollSection() {
  return (
    <section className="py-16 border-y border-[#c9a96e]/10 overflow-hidden bg-[#0a0a0a]">
      <p className="text-center text-[10px] tracking-[0.4em] text-[#c9a96e] uppercase mb-8" style={inter}>
        60+ tools inside The Pass
      </p>

      {/* Row 1 — left to right */}
      <div className="relative overflow-hidden mb-4">
        <div className="flex gap-8 whitespace-nowrap" style={{ animation: "scroll-ltr 45s linear infinite" }}>
          {[...TOOLS, ...TOOLS].map((t, i) => (
            <span key={i} className="text-[11px] text-[#f0ead8]/22 tracking-[0.15em] uppercase shrink-0 hover:text-[#c9a96e] transition-colors cursor-default" style={inter}>
              ✦ {t}
            </span>
          ))}
        </div>
      </div>

      {/* Row 2 — right to left */}
      <div className="relative overflow-hidden">
        <div className="flex gap-8 whitespace-nowrap" style={{ animation: "scroll-rtl 55s linear infinite" }}>
          {[...TOOLS.slice(15), ...TOOLS.slice(0, 15), ...TOOLS.slice(15), ...TOOLS.slice(0, 15)].map((t, i) => (
            <span key={i} className="text-[11px] text-[#f0ead8]/15 tracking-[0.15em] uppercase shrink-0 hover:text-[#c9a96e] transition-colors cursor-default" style={inter}>
              · {t}
            </span>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes scroll-ltr { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @keyframes scroll-rtl { from { transform: translateX(-50%); } to { transform: translateX(0); } }
      `}</style>
    </section>
  );
}