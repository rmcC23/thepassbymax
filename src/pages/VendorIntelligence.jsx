import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useRole } from "@/hooks/useRole";
import { Link } from "react-router-dom";
import {
  Building2, BarChart3, Star, Sparkles, TrendingDown,
  ShoppingBag, Lock
} from "lucide-react";
import VendorConnectPanel from "@/components/vendor/VendorConnectPanel";
import VendorPriceComparison from "@/components/vendor/VendorPriceComparison";
import VendorSavingsDashboard from "@/components/vendor/VendorSavingsDashboard";
import VendorScorecard from "@/components/vendor/VendorScorecard";
import VendorRecommendations from "@/components/vendor/VendorRecommendations";

const TABS = [
  { id: "connect",    label: "Vendors",       icon: Building2,  color: "#00E5FF" },
  { id: "compare",    label: "Price Compare",  icon: TrendingDown, color: "#4ADE80" },
  { id: "savings",    label: "Savings",        icon: BarChart3,  color: "#A78BFA" },
  { id: "scorecard",  label: "Scorecards",     icon: Star,       color: "#FACC15" },
  { id: "recs",       label: "Recommendations",icon: Sparkles,   color: "#FF4D7A" },
];

// Roles that can access this page
const ALLOWED_ROLES = ["general_manager", "foh_manager", "kitchen_manager", "owner", "director", "admin"];

export default function VendorIntelligence() {
  const [activeTab, setActiveTab] = useState("connect");
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const { role } = useRole();

  const hasAccess = !role || ALLOWED_ROLES.includes(role);

  useEffect(() => {
    if (!hasAccess) { setLoading(false); return; }
    base44.entities.Vendor.list("-created_date", 50)
      .then(v => setVendors(v.filter(x => x.connection_method))) // only "connected" vendors
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [hasAccess]);

  // Access guard
  if (!loading && !hasAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: "rgba(255,77,122,0.1)", border: "1px solid rgba(255,77,122,0.2)" }}>
            <Lock className="w-7 h-7" style={{ color: "#FF4D7A" }} />
          </div>
          <h2 className="text-lg font-bold mb-2" style={{ color: "#E2F0FF" }}>Manager Access Required</h2>
          <p className="text-sm mb-4" style={{ color: "rgba(148,185,230,0.5)" }}>
            Vendor Intelligence is available to General Managers and above.
          </p>
          <Link to="/" className="text-sm font-semibold" style={{ color: "#00E5FF" }}>← Back to Dashboard</Link>
        </div>
      </div>
    );
  }

  const totalMonthlySavings = 0; // now calculated inside VendorRecommendations from DB

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-6xl mx-auto">

      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <ShoppingBag className="w-4 h-4" style={{ color: "#4ADE80" }} />
          <p className="text-xs tracking-widest uppercase font-semibold" style={{ color: "#4ADE80" }}>
            Powered by Max
          </p>
        </div>
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "#E2F0FF" }}>Vendor Intelligence Center</h1>
            <p className="text-sm mt-1" style={{ color: "rgba(148,185,230,0.45)" }}>
              Connect vendors, compare prices, and let Max find your savings
            </p>
          </div>
          {totalMonthlySavings > 0 && (
            <div className="px-4 py-2.5 rounded-2xl flex items-center gap-2"
              style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.25)" }}>
              <TrendingDown className="w-4 h-4" style={{ color: "#4ADE80" }} />
              <div>
                <p className="text-xs font-semibold" style={{ color: "#4ADE80" }}>
                  ${totalMonthlySavings.toFixed(0)}/mo approved savings
                </p>
                <p className="text-[9px]" style={{ color: "rgba(74,222,128,0.6)" }}>
                  ${(totalMonthlySavings * 12).toFixed(0)}/year projected
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Vendors", value: vendors.length, color: "#00E5FF" },
          { label: "Products", value: vendors.reduce((s, v) => s + (v.item_count || 0), 0).toLocaleString(), color: "#4ADE80" },
          { label: "Pending Recs", value: "—", color: "#FACC15" },
          { label: "Approved", value: "—", color: "#A78BFA" },
        ].map(stat => (
          <div key={stat.label} className="rounded-2xl p-3 text-center"
            style={{ background: `${stat.color}08`, border: `1px solid ${stat.color}18` }}>
            <p className="text-xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
            <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)" }}>{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 flex-wrap mb-6 p-1 rounded-2xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
        {TABS.map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all flex-1 justify-center"
              style={{
                background: active ? `${tab.color}15` : "transparent",
                color: active ? tab.color : "rgba(148,185,230,0.45)",
                border: active ? `1px solid ${tab.color}30` : "1px solid transparent",
              }}>
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div>
        {activeTab === "connect" && (
          <VendorConnectPanel
            vendors={vendors}
            onVendorAdded={v => setVendors(prev => [v, ...prev])}
          />
        )}
        {activeTab === "compare" && (
          <VendorPriceComparison vendors={vendors} />
        )}
        {activeTab === "savings" && (
          <VendorSavingsDashboard vendors={vendors} recommendations={[]} />
        )}
        {activeTab === "scorecard" && (
          <VendorScorecard vendors={vendors} />
        )}
        {activeTab === "recs" && (
          <VendorRecommendations vendors={vendors} />
        )}
      </div>
    </div>
  );
}