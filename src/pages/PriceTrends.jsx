import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import {
  TrendingUp, TrendingDown, Minus, Search, Package, AlertTriangle, ChevronDown, ChevronRight
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from "recharts";
import { subMonths, parseISO, isAfter, isBefore, format, startOfMonth } from "date-fns";

function getQuarterBounds() {
  const now = new Date();
  const quarterStart = subMonths(now, 3);
  const prevQuarterStart = subMonths(now, 6);
  return { now, quarterStart, prevQuarterStart };
}

function avgPrice(records) {
  if (!records.length) return null;
  return records.reduce((s, r) => s + r.unit_price, 0) / records.length;
}

export default function PriceTrends() {
  const [search, setSearch] = useState("");
  const [costType, setCostType] = useState("All");
  const [expandedItem, setExpandedItem] = useState(null);
  const [sortBy, setSortBy] = useState("change_pct"); // change_pct | name | latest_price

  const { data: lineItems = [], isLoading } = useQuery({
    queryKey: ["invoice-line-items"],
    queryFn: () => base44.entities.InvoiceLineItem.list("-invoice_date", 2000),
  });

  const { now, quarterStart, prevQuarterStart } = getQuarterBounds();

  const itemAnalysis = useMemo(() => {
    const map = {};

    lineItems.forEach((li) => {
      if (!li.item_name || li.unit_price == null) return;
      if (costType !== "All" && (li.cost_type || "Food") !== costType) return;
      const key = li.item_name.toLowerCase().trim();
      if (!map[key]) map[key] = { name: li.item_name, unit: li.unit || "", vendor: li.vendor || "", all: [], current: [], previous: [] };

      const date = li.invoice_date ? parseISO(li.invoice_date) : null;
      const record = { unit_price: li.unit_price, date: li.invoice_date || "", vendor: li.vendor || "", quantity: li.quantity };

      map[key].all.push(record);

      if (date) {
        if (isAfter(date, quarterStart)) {
          map[key].current.push(record);
        } else if (isAfter(date, prevQuarterStart) && isBefore(date, quarterStart)) {
          map[key].previous.push(record);
        }
      }
    });

    return Object.values(map).map((item) => {
      const currentAvg = avgPrice(item.current);
      const previousAvg = avgPrice(item.previous);
      const changePct = (currentAvg != null && previousAvg != null)
        ? ((currentAvg - previousAvg) / previousAvg) * 100
        : null;
      const changeAbs = (currentAvg != null && previousAvg != null)
        ? currentAvg - previousAvg
        : null;

      const sortedAll = [...item.all].sort((a, b) => a.date.localeCompare(b.date));
      const latestPrice = sortedAll.length ? sortedAll[sortedAll.length - 1].unit_price : null;

      // Build monthly chart data from all history
      const monthMap = {};
      sortedAll.forEach((r) => {
        if (!r.date) return;
        const month = r.date.slice(0, 7);
        if (!monthMap[month]) monthMap[month] = [];
        monthMap[month].push(r.unit_price);
      });
      const chartData = Object.entries(monthMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, prices]) => ({
          month,
          price: prices.reduce((s, p) => s + p, 0) / prices.length,
        }));

      return {
        name: item.name,
        unit: item.unit,
        vendor: item.vendor,
        currentAvg,
        previousAvg,
        changePct,
        changeAbs,
        latestPrice,
        dataPoints: item.all.length,
        chartData,
        history: sortedAll,
      };
    });
  }, [lineItems, costType, quarterStart, prevQuarterStart]);

  const filteredItems = useMemo(() => {
    let items = itemAnalysis.filter((item) =>
      item.name.toLowerCase().includes(search.toLowerCase())
    );
    if (sortBy === "change_pct") {
      items = items.sort((a, b) => Math.abs(b.changePct ?? 0) - Math.abs(a.changePct ?? 0));
    } else if (sortBy === "name") {
      items = items.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "latest_price") {
      items = items.sort((a, b) => (b.latestPrice ?? 0) - (a.latestPrice ?? 0));
    }
    return items;
  }, [itemAnalysis, search, sortBy]);

  // Top movers (items with biggest % change, with comparison data)
  const topMovers = useMemo(() => {
    return [...itemAnalysis]
      .filter((i) => i.changePct != null)
      .sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct))
      .slice(0, 5);
  }, [itemAnalysis]);

  const biggestIncreases = topMovers.filter((i) => i.changePct > 0).slice(0, 3);
  const biggestDecreases = topMovers.filter((i) => i.changePct < 0).slice(0, 3);

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Price Fluctuation Report</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Comparing last 90 days vs. prior 90 days · Based on invoice line items
        </p>
      </div>

      {/* Summary callout cards */}
      {!isLoading && topMovers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Biggest increases */}
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <span className="text-sm font-semibold text-red-700">Biggest Cost Increases</span>
            </div>
            {biggestIncreases.length === 0 ? (
              <p className="text-xs text-red-400">No price increases found</p>
            ) : (
              <div className="space-y-2">
                {biggestIncreases.map((item) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <span className="text-sm font-medium text-red-900 truncate mr-2">{item.name}</span>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-bold text-red-600">+{item.changePct.toFixed(1)}%</span>
                      <span className="text-xs text-red-400 ml-1">(+${item.changeAbs?.toFixed(2)})</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Biggest decreases */}
          <div className="bg-green-50 border border-green-200 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <TrendingDown className="w-4 h-4 text-green-600" />
              <span className="text-sm font-semibold text-green-700">Biggest Cost Decreases</span>
            </div>
            {biggestDecreases.length === 0 ? (
              <p className="text-xs text-green-400">No price decreases found</p>
            ) : (
              <div className="space-y-2">
                {biggestDecreases.map((item) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <span className="text-sm font-medium text-green-900 truncate mr-2">{item.name}</span>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-bold text-green-600">{item.changePct.toFixed(1)}%</span>
                      <span className="text-xs text-green-400 ml-1">(${item.changeAbs?.toFixed(2)})</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search ingredients..."
            className="pl-9 rounded-xl"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={costType} onValueChange={setCostType}>
          <SelectTrigger className="w-36 rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Types</SelectItem>
            <SelectItem value="Food">Food</SelectItem>
            <SelectItem value="Liquor">Liquor</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-44 rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="change_pct">Sort: Biggest Change</SelectItem>
            <SelectItem value="latest_price">Sort: Highest Price</SelectItem>
            <SelectItem value="name">Sort: Name A–Z</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-16 text-center">
          <Package className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="font-heading font-semibold text-foreground">No item data yet</p>
          <p className="text-muted-foreground text-sm mt-1">Upload invoices to start tracking price history</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const isExpanded = expandedItem === item.name;
            const hasChange = item.changePct != null;

            return (
              <div
                key={item.name}
                className="bg-card rounded-2xl border border-border overflow-hidden"
              >
                {/* Row */}
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setExpandedItem(isExpanded ? null : item.name)}
                >
                  <div className="text-muted-foreground shrink-0">
                    {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.vendor}{item.unit ? ` · per ${item.unit}` : ""} · {item.dataPoints} data point{item.dataPoints !== 1 ? "s" : ""}
                    </p>
                  </div>

                  {/* Previous quarter avg */}
                  {hasChange && (
                    <div className="text-right shrink-0 hidden sm:block">
                      <p className="text-xs text-muted-foreground">Prev Qtr Avg</p>
                      <p className="text-sm font-medium text-muted-foreground">${item.previousAvg?.toFixed(2)}</p>
                    </div>
                  )}

                  {/* Current quarter avg */}
                  <div className="text-right shrink-0">
                    <p className="text-xs text-muted-foreground">Current Avg</p>
                    <p className="text-sm font-bold text-foreground">
                      {item.currentAvg != null ? `$${item.currentAvg.toFixed(2)}` : `$${item.latestPrice?.toFixed(2) ?? "—"}`}
                    </p>
                  </div>

                  {/* Change badge */}
                  {hasChange ? (
                    <div className={`flex items-center gap-1 shrink-0 px-3 py-1.5 rounded-xl text-sm font-bold min-w-[80px] justify-center ${
                      item.changePct > 5 ? "bg-red-100 text-red-600" :
                      item.changePct > 0 ? "bg-orange-100 text-orange-600" :
                      item.changePct < -5 ? "bg-green-100 text-green-600" :
                      item.changePct < 0 ? "bg-emerald-50 text-emerald-600" :
                      "bg-muted text-muted-foreground"
                    }`}>
                      {item.changePct > 0 ? <TrendingUp className="w-3.5 h-3.5" /> :
                       item.changePct < 0 ? <TrendingDown className="w-3.5 h-3.5" /> :
                       <Minus className="w-3.5 h-3.5" />}
                      {item.changePct > 0 ? "+" : ""}{item.changePct.toFixed(1)}%
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0 px-3 py-1.5 rounded-xl text-xs bg-muted text-muted-foreground min-w-[80px] justify-center">
                      Not enough data
                    </div>
                  )}
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="border-t border-border p-4 space-y-4">
                    {/* Qtr comparison bar */}
                    {hasChange && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-muted/50 rounded-xl p-3">
                          <p className="text-xs text-muted-foreground mb-1">Previous Quarter Avg</p>
                          <p className="text-xl font-bold text-foreground">${item.previousAvg?.toFixed(2)}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(prevQuarterStart, "MMM d")} – {format(quarterStart, "MMM d")}
                          </p>
                        </div>
                        <div className={`rounded-xl p-3 ${item.changePct > 0 ? "bg-red-50" : "bg-green-50"}`}>
                          <p className="text-xs text-muted-foreground mb-1">This Quarter Avg</p>
                          <p className={`text-xl font-bold ${item.changePct > 0 ? "text-red-600" : "text-green-700"}`}>
                            ${item.currentAvg?.toFixed(2)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(quarterStart, "MMM d")} – {format(now, "MMM d")}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Chart */}
                    {item.chartData.length > 1 && (
                      <ResponsiveContainer width="100%" height={160}>
                        <LineChart data={item.chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `$${v.toFixed(0)}`} width={45} />
                          <Tooltip formatter={(v) => [`$${Number(v).toFixed(2)}`, "Avg Unit Price"]} />
                          <ReferenceLine
                            x={format(quarterStart, "yyyy-MM")}
                            stroke="hsl(var(--primary))"
                            strokeDasharray="4 2"
                            label={{ value: "Qtr start", position: "top", fontSize: 10, fill: "hsl(var(--primary))" }}
                          />
                          <Line type="monotone" dataKey="price" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    )}

                    {/* History table */}
                    <div className="rounded-xl overflow-hidden border border-border">
                      <table className="w-full text-sm">
                        <thead className="bg-muted">
                          <tr>
                            <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Date</th>
                            <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Vendor</th>
                            <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">Qty</th>
                            <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">Unit Price</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {[...item.history].reverse().map((h, i) => (
                            <tr key={i} className="hover:bg-muted/30">
                              <td className="px-3 py-2 text-foreground">{h.date || "—"}</td>
                              <td className="px-3 py-2 text-muted-foreground">{h.vendor || "—"}</td>
                              <td className="px-3 py-2 text-right text-muted-foreground">{h.quantity ?? "—"}</td>
                              <td className="px-3 py-2 text-right font-medium text-foreground">${h.unit_price?.toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}