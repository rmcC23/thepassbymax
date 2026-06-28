import { useState, useMemo } from "react";
import { ArrowUpDown, TrendingDown, TrendingUp, Minus } from "lucide-react";

export default function VendorPriceComparison({ vendors }) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("savings");

  // Parse all price items from all vendors and group by normalized name
  const priceMap = useMemo(() => {
    const map = {};
    vendors.forEach(vendor => {
      let items = [];
      try { items = vendor.price_items ? JSON.parse(vendor.price_items) : []; } catch {}
      items.forEach(item => {
        const key = (item.normalized_name || item.product_name || "").toLowerCase().trim();
        if (!key) return;
        if (!map[key]) map[key] = { name: item.normalized_name || item.product_name, category: item.category || "Other", vendors: {} };
        map[key].vendors[vendor.name] = { price: item.unit_price, unit: item.unit, pack_size: item.pack_size };
      });
    });
    // Only show items with 2+ vendor quotes
    return Object.values(map).filter(m => Object.keys(m.vendors).length >= 2);
  }, [vendors]);

  const enriched = useMemo(() => {
    return priceMap.map(item => {
      const prices = Object.values(item.vendors).map(v => v.price).filter(Boolean);
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      const savings = maxPrice - minPrice;
      const savingsPct = maxPrice > 0 ? ((savings / maxPrice) * 100).toFixed(0) : 0;
      const bestVendor = Object.entries(item.vendors).find(([, v]) => v.price === minPrice)?.[0];
      return { ...item, minPrice, maxPrice, savings, savingsPct, bestVendor };
    });
  }, [priceMap]);

  const filtered = useMemo(() => {
    const s = search.toLowerCase();
    return enriched
      .filter(i => !s || i.name.toLowerCase().includes(s) || i.category.toLowerCase().includes(s))
      .sort((a, b) => sortBy === "savings" ? b.savings - a.savings : a.name.localeCompare(b.name));
  }, [enriched, search, sortBy]);

  const vendorNames = [...new Set(vendors.map(v => v.name))];
  const COLORS = ["#00E5FF", "#4ADE80", "#A78BFA", "#FACC15", "#FF4D7A", "#F97316"];

  if (vendors.length < 2) {
    return (
      <div className="text-center py-12 rounded-2xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
        <p className="text-sm font-semibold mb-1" style={{ color: "rgba(148,185,230,0.5)" }}>Connect at least 2 vendors to compare prices</p>
        <p className="text-xs" style={{ color: "rgba(148,185,230,0.3)" }}>Max will automatically normalize and compare product names</p>
      </div>
    );
  }

  if (filtered.length === 0 && enriched.length === 0) {
    return (
      <div className="text-center py-12 rounded-2xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
        <p className="text-sm font-semibold mb-1" style={{ color: "rgba(148,185,230,0.5)" }}>No matching products found across vendors</p>
        <p className="text-xs" style={{ color: "rgba(148,185,230,0.3)" }}>Upload price sheets to enable comparison</p>
      </div>
    );
  }

  return (
    <div>
      {/* Controls */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search products…"
          className="flex-1 min-w-[180px] px-3 py-2 rounded-xl text-sm outline-none"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.12)", color: "#E2F0FF" }}
        />
        <button
          onClick={() => setSortBy(s => s === "savings" ? "name" : "savings")}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.12)", color: "rgba(148,185,230,0.6)" }}>
          <ArrowUpDown className="w-3.5 h-3.5" />
          Sort: {sortBy === "savings" ? "Best Savings" : "Name"}
        </button>
        <span className="text-xs" style={{ color: "rgba(148,185,230,0.35)" }}>{filtered.length} comparable items</span>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2 mb-4">
        {vendorNames.map((name, i) => (
          <span key={name} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold"
            style={{ background: `${COLORS[i % COLORS.length]}12`, border: `1px solid ${COLORS[i % COLORS.length]}30`, color: COLORS[i % COLORS.length] }}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
            {name}
          </span>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl" style={{ border: "1px solid rgba(56,189,248,0.1)" }}>
        <table className="w-full text-xs">
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(56,189,248,0.1)", background: "rgba(255,255,255,0.02)" }}>
              <th className="text-left px-4 py-3 font-semibold" style={{ color: "rgba(148,185,230,0.5)" }}>Product</th>
              {vendorNames.map((name, i) => (
                <th key={name} className="text-right px-4 py-3 font-semibold" style={{ color: COLORS[i % COLORS.length] }}>{name}</th>
              ))}
              <th className="text-right px-4 py-3 font-semibold" style={{ color: "rgba(148,185,230,0.5)" }}>Savings</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 40).map((item, idx) => (
              <tr key={idx} style={{ borderBottom: "1px solid rgba(56,189,248,0.05)" }}
                className="hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-3">
                  <p className="font-semibold" style={{ color: "#E2F0FF" }}>{item.name}</p>
                  <p className="text-[9px] mt-0.5" style={{ color: "rgba(148,185,230,0.35)" }}>{item.category}</p>
                </td>
                {vendorNames.map((name, i) => {
                  const v = item.vendors[name];
                  const isBest = name === item.bestVendor;
                  const isWorst = v && v.price === item.maxPrice && item.minPrice !== item.maxPrice;
                  return (
                    <td key={name} className="px-4 py-3 text-right">
                      {v ? (
                        <span className={`font-semibold px-2 py-0.5 rounded-lg`}
                          style={{
                            color: isBest ? "#4ADE80" : isWorst ? "#FF4D7A" : "#E2F0FF",
                            background: isBest ? "rgba(74,222,128,0.1)" : isWorst ? "rgba(255,77,122,0.08)" : "transparent",
                          }}>
                          ${v.price?.toFixed(2)}
                          {v.unit && <span className="text-[9px] ml-1" style={{ color: "rgba(148,185,230,0.4)" }}>/{v.unit}</span>}
                        </span>
                      ) : (
                        <span style={{ color: "rgba(148,185,230,0.2)" }}>—</span>
                      )}
                    </td>
                  );
                })}
                <td className="px-4 py-3 text-right">
                  {item.savings > 0 ? (
                    <span className="flex items-center justify-end gap-1 font-bold" style={{ color: "#4ADE80" }}>
                      <TrendingDown className="w-3 h-3" />
                      ${item.savings.toFixed(2)}
                      <span className="text-[9px] font-normal" style={{ color: "rgba(74,222,128,0.6)" }}>({item.savingsPct}%)</span>
                    </span>
                  ) : (
                    <Minus className="w-3 h-3 ml-auto" style={{ color: "rgba(148,185,230,0.3)" }} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}