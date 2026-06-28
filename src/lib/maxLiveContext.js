/**
 * maxLiveContext.js
 * Builds a real-data context snapshot to inject into Max's system prompt.
 * Makes Max aware of YOUR actual restaurant data, not just generic advice.
 */
import { base44 } from "@/api/base44Client";
import { format, startOfWeek } from "date-fns";

export async function buildMaxLiveContext() {
  const today = format(new Date(), "yyyy-MM-dd");
  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");

  try {
    const [shifts, sales, ingredients, timeEntries, attendance] = await Promise.allSettled([
      base44.entities.ScheduleShift.filter({ week_start: weekStart }),
      base44.entities.DailySales.list("-date", 7),
      base44.entities.Ingredient.list("name", 200),
      base44.entities.TimeEntry.list("-date", 50),
      base44.entities.Attendance.filter({ date: today }),
    ]);

    const shiftsData = shifts.status === "fulfilled" ? shifts.value : [];
    const salesData = sales.status === "fulfilled" ? sales.value : [];
    const ingredientsData = ingredients.status === "fulfilled" ? ingredients.value : [];
    const timeData = timeEntries.status === "fulfilled" ? timeEntries.value : [];
    const attendanceData = attendance.status === "fulfilled" ? attendance.value : [];

    // Labor calculations
    const weekLaborCost = shiftsData.reduce((s, sh) => {
      const [sh1, sm] = (sh.start_time || "0:0").split(":").map(Number);
      const [eh, em] = (sh.end_time || "0:0").split(":").map(Number);
      const hrs = Math.max(0, (eh * 60 + em - sh1 * 60 - sm) / 60);
      return s + hrs * (sh.hourly_rate || 0);
    }, 0);

    const weekRevenue = salesData.reduce((s, r) => s + (r.total_sales || 0), 0);
    const laborPct = weekRevenue > 0 ? ((weekLaborCost / weekRevenue) * 100).toFixed(1) : null;

    const todayShifts = shiftsData.filter(s => s.date === today);
    const openShifts = shiftsData.filter(s => s.is_open_shift || !s.employee_name);
    const lowStockItems = ingredientsData.filter(i => i.low_stock_threshold && (i.quantity || 0) <= i.low_stock_threshold);
    const outOfStock = ingredientsData.filter(i => !i.in_stock);

    const clockedIn = attendanceData.filter(a => a.clock_in && !a.clock_out).length;
    const todaySales = salesData.find(s => s.date === today)?.total_sales || 0;

    // Top cost ingredients
    const topCostItems = ingredientsData
      .filter(i => i.cost_per_unit && i.quantity)
      .map(i => ({ name: i.name, value: i.cost_per_unit * i.quantity, category: i.category }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    return `
=== LIVE RESTAURANT DATA (as of ${format(new Date(), "EEEE, MMMM d, yyyy h:mm a")}) ===

LABOR THIS WEEK:
- Scheduled labor cost: $${weekLaborCost.toFixed(0)}
- Week revenue so far: $${weekRevenue.toFixed(0)}
- Labor %: ${laborPct ? `${laborPct}%` : "no sales data yet"} (target: 28-30%)
- Shifts scheduled this week: ${shiftsData.length}
- Open/unfilled shifts: ${openShifts.length}
- Staff currently clocked in today: ${clockedIn}
- Today's scheduled shifts: ${todayShifts.length}

SALES:
- Today's sales: $${todaySales.toLocaleString()}
- Last 7 days: ${salesData.map(s => `${s.date}: $${s.total_sales?.toLocaleString()}`).join(", ") || "no data"}

INVENTORY:
- Total items tracked: ${ingredientsData.length}
- Low stock alerts: ${lowStockItems.length} items (${lowStockItems.slice(0, 5).map(i => i.name).join(", ")}${lowStockItems.length > 5 ? "..." : ""})
- Out of stock: ${outOfStock.length} items
- Top inventory values: ${topCostItems.map(i => `${i.name} ($${i.value.toFixed(0)})`).join(", ") || "none"}

=== END LIVE DATA ===
`;
  } catch (e) {
    return ""; // Graceful fail — Max still works without live data
  }
}