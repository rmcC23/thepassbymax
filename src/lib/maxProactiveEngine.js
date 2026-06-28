/**
 * Max Proactive Engine
 * Monitors key restaurant metrics and fires alerts when thresholds are crossed.
 * Runs on a polling loop and emits structured alert objects.
 */
import { base44 } from "@/api/base44Client";
import { format, subDays, startOfWeek } from "date-fns";

// Alert severity levels
export const SEVERITY = {
  INFO:     "info",
  WARNING:  "warning",
  CRITICAL: "critical",
};

// Alert categories
export const CATEGORY = {
  SALES:     "sales",
  LABOR:     "labor",
  INVENTORY: "inventory",
  STAFFING:  "staffing",
  COSTS:     "costs",
  OPERATIONS:"operations",
};

// Icons per category
export const CATEGORY_ICON = {
  sales:      "📈",
  labor:      "⏱️",
  inventory:  "📦",
  staffing:   "👥",
  costs:      "💰",
  operations: "⚙️",
};

let _listeners = [];
let _intervalId = null;
let _lastAlertKeys = new Set();
let _isRunning = false;

/**
 * Subscribe to proactive alerts.
 * @param {function} fn - called with (alert[])
 * @returns unsubscribe function
 */
export function subscribeToAlerts(fn) {
  _listeners.push(fn);
  return () => { _listeners = _listeners.filter(l => l !== fn); };
}

function emit(alerts) {
  _listeners.forEach(fn => fn(alerts));
}

/**
 * Start the proactive monitoring engine.
 * @param {number} intervalMs - polling interval (default 5 minutes)
 */
export function startProactiveEngine(intervalMs = 5 * 60 * 1000) {
  if (_isRunning) return;
  _isRunning = true;

  // Run immediately, then on interval
  runChecks();
  _intervalId = setInterval(runChecks, intervalMs);
}

export function stopProactiveEngine() {
  if (_intervalId) clearInterval(_intervalId);
  _isRunning = false;
  _intervalId = null;
}

async function runChecks() {
  const alerts = [];

  try {
    const [salesAlerts, laborAlerts, inventoryAlerts, staffingAlerts] = await Promise.all([
      checkSales(),
      checkLabor(),
      checkInventory(),
      checkStaffing(),
    ]);

    alerts.push(...salesAlerts, ...laborAlerts, ...inventoryAlerts, ...staffingAlerts);
  } catch (e) {
    console.warn("Max proactive check failed:", e);
  }

  // Only emit genuinely new alerts (deduplicate by key)
  const newAlerts = alerts.filter(a => !_lastAlertKeys.has(a.key));
  newAlerts.forEach(a => _lastAlertKeys.add(a.key));

  // Reset stale keys hourly
  setTimeout(() => {
    newAlerts.forEach(a => _lastAlertKeys.delete(a.key));
  }, 60 * 60 * 1000);

  if (newAlerts.length > 0) {
    emit(newAlerts);
  }
}

// ── Sales Checks ────────────────────────────────────────────────
async function checkSales() {
  const alerts = [];
  const today = format(new Date(), "yyyy-MM-dd");
  const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");
  const lastWeekSameDay = format(subDays(new Date(), 7), "yyyy-MM-dd");

  try {
    const recent = await base44.entities.ActualSales.list("-date", 14);
    if (recent.length < 2) return alerts;

    const todayData = recent.find(s => s.date === today);
    const yesterdayData = recent.find(s => s.date === yesterday);
    const lastWeekData = recent.find(s => s.date === lastWeekSameDay);

    // Sales down vs same day last week
    if (todayData && lastWeekData && lastWeekData.total_sales > 0) {
      const pctChange = ((todayData.total_sales - lastWeekData.total_sales) / lastWeekData.total_sales) * 100;
      if (pctChange <= -15) {
        alerts.push({
          key: `sales_down_${today}`,
          category: CATEGORY.SALES,
          severity: pctChange <= -25 ? SEVERITY.CRITICAL : SEVERITY.WARNING,
          title: "Sales Below Last Week",
          message: `Today's sales are ${Math.abs(pctChange.toFixed(1))}% below the same day last week ($${todayData.total_sales?.toLocaleString()} vs $${lastWeekData.total_sales?.toLocaleString()}). Consider running a promotion or investigating service issues.`,
          action: { label: "View Sales", path: "/daily-sales" },
          timestamp: new Date(),
        });
      } else if (pctChange >= 15) {
        alerts.push({
          key: `sales_up_${today}`,
          category: CATEGORY.SALES,
          severity: SEVERITY.INFO,
          title: "Strong Sales Day 🎉",
          message: `Sales are up ${pctChange.toFixed(1)}% vs last ${format(new Date(lastWeekSameDay), "EEEE")}. You're tracking above trend — make sure you're staffed for the demand.`,
          action: { label: "View Sales", path: "/daily-sales" },
          timestamp: new Date(),
        });
      }
    }

    // Check for forecasted sales vs budget
    const forecasts = await base44.entities.ForecastedSales.filter({ date: today });
    if (forecasts.length > 0 && todayData) {
      const forecast = forecasts[0].forecast_total;
      const actual = todayData.total_sales;
      const gap = actual - forecast;
      const gapPct = (gap / forecast) * 100;
      if (Math.abs(gapPct) >= 10) {
        alerts.push({
          key: `forecast_gap_${today}`,
          category: CATEGORY.SALES,
          severity: gapPct < 0 ? SEVERITY.WARNING : SEVERITY.INFO,
          title: gapPct < 0 ? "Below Sales Forecast" : "Exceeding Sales Forecast",
          message: gapPct < 0
            ? `You're $${Math.abs(gap).toFixed(0)} (${Math.abs(gapPct).toFixed(1)}%) below today's forecast. Review labor and prep levels.`
            : `You're $${gap.toFixed(0)} (${gapPct.toFixed(1)}%) ahead of forecast. Great execution — check if you need to restock.`,
          action: { label: "View Forecast", path: "/daily-sales" },
          timestamp: new Date(),
        });
      }
    }
  } catch (_) {}
  return alerts;
}

// ── Labor Checks ────────────────────────────────────────────────
async function checkLabor() {
  const alerts = [];
  const today = format(new Date(), "yyyy-MM-dd");
  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");

  try {
    const [shifts, sales, targets] = await Promise.all([
      base44.entities.ScheduleShift.filter({ week_start: weekStart }),
      base44.entities.ActualSales.list("-date", 7),
      base44.entities.LaborTarget.list("-created_date", 5),
    ]);

    const weekLaborCost = shifts.reduce((s, sh) => s + (sh.labor_cost || 0), 0);
    const weekRevenue = sales.slice(0, 7).reduce((s, r) => s + (r.total_sales || 0), 0);

    if (weekRevenue > 0 && weekLaborCost > 0) {
      const laborPct = (weekLaborCost / weekRevenue) * 100;
      const target = targets[0]?.target_labor_pct || 30;

      if (laborPct > target + 5) {
        alerts.push({
          key: `labor_high_${weekStart}`,
          category: CATEGORY.LABOR,
          severity: laborPct > target + 10 ? SEVERITY.CRITICAL : SEVERITY.WARNING,
          title: "Labor Over Target",
          message: `Labor is at ${laborPct.toFixed(1)}% of sales — ${(laborPct - target).toFixed(1)}% over your ${target}% target. That's ~$${((weekLaborCost - (weekRevenue * target / 100))).toFixed(0)} extra this week. Review scheduling or cut hours.`,
          action: { label: "View Labor", path: "/labor-dashboard" },
          timestamp: new Date(),
        });
      }
    }

    // Overtime alerts
    const todayShifts = shifts.filter(s => s.date === today);
    const employeeHours = {};
    for (const s of shifts) {
      if (!s.employee_id) continue;
      if (!employeeHours[s.employee_id]) employeeHours[s.employee_id] = { name: s.employee_name, hours: 0 };
      employeeHours[s.employee_id].hours += (s.hours_scheduled || 0);
    }
    const overtimeRisk = Object.values(employeeHours).filter(e => e.hours >= 35 && e.hours < 40);
    const overtime = Object.values(employeeHours).filter(e => e.hours >= 40);

    if (overtime.length > 0) {
      alerts.push({
        key: `overtime_${weekStart}_${overtime.length}`,
        category: CATEGORY.LABOR,
        severity: SEVERITY.WARNING,
        title: `${overtime.length} Employee${overtime.length > 1 ? "s" : ""} in Overtime`,
        message: `${overtime.map(e => e.name).join(", ")} ${overtime.length === 1 ? "is" : "are"} over 40 hours this week. Overtime costs 1.5x — adjust the schedule before more shifts are worked.`,
        action: { label: "Fix Schedule", path: "/scheduling" },
        timestamp: new Date(),
      });
    }

    // No-shows: scheduled shifts with no confirmation close to start time
    const now = new Date();
    const currentHour = now.getHours();
    const upcomingNoShows = todayShifts.filter(s => {
      if (!s.start_time || s.status !== "published") return false;
      const [h] = s.start_time.split(":").map(Number);
      return h <= currentHour + 1 && h >= currentHour - 1 && s.status !== "confirmed";
    });
    if (upcomingNoShows.length > 0) {
      alerts.push({
        key: `no_show_risk_${today}_${currentHour}`,
        category: CATEGORY.STAFFING,
        severity: SEVERITY.WARNING,
        title: "Unconfirmed Shifts Starting Soon",
        message: `${upcomingNoShows.length} shift${upcomingNoShows.length > 1 ? "s" : ""} starting within the hour haven't been confirmed: ${upcomingNoShows.map(s => s.employee_name || "Open Shift").join(", ")}.`,
        action: { label: "View Schedule", path: "/scheduling" },
        timestamp: new Date(),
      });
    }
  } catch (_) {}
  return alerts;
}

// ── Inventory Checks ────────────────────────────────────────────
async function checkInventory() {
  const alerts = [];
  try {
    const [ingredients, waste] = await Promise.all([
      base44.entities.Ingredient.list("-updated_date", 200),
      base44.entities.WasteLog.list("-date", 7),
    ]);

    // Low stock
    const lowStock = ingredients.filter(i => {
      if (i.in_stock === false) return true;
      if (i.low_stock_threshold && i.quantity != null) return i.quantity <= i.low_stock_threshold;
      return false;
    });

    if (lowStock.length >= 5) {
      alerts.push({
        key: `low_stock_${format(new Date(), "yyyy-MM-dd")}_${lowStock.length}`,
        category: CATEGORY.INVENTORY,
        severity: lowStock.length >= 10 ? SEVERITY.CRITICAL : SEVERITY.WARNING,
        title: `${lowStock.length} Items Low or Out of Stock`,
        message: `You're running low on: ${lowStock.slice(0, 4).map(i => i.name).join(", ")}${lowStock.length > 4 ? ` and ${lowStock.length - 4} more` : ""}. Consider placing an order before service.`,
        action: { label: "View Inventory", path: "/inventory" },
        timestamp: new Date(),
      });
    }

    // High waste cost this week
    const weekWasteCost = waste.reduce((s, w) => s + (w.total_cost || 0), 0);
    if (weekWasteCost > 200) {
      alerts.push({
        key: `waste_high_${format(new Date(), "yyyy-MM-dd")}`,
        category: CATEGORY.COSTS,
        severity: weekWasteCost > 500 ? SEVERITY.CRITICAL : SEVERITY.WARNING,
        title: "High Waste This Week",
        message: `$${weekWasteCost.toFixed(0)} in waste logged this week. Top items: ${waste.slice(0, 3).map(w => w.item_name).join(", ")}. Review prep quantities and storage.`,
        action: { label: "View Waste Log", path: "/waste-log" },
        timestamp: new Date(),
      });
    }
  } catch (_) {}
  return alerts;
}

// ── Staffing Checks ─────────────────────────────────────────────
async function checkStaffing() {
  const alerts = [];
  const today = format(new Date(), "yyyy-MM-dd");
  try {
    const [shifts, timeOff, swaps] = await Promise.all([
      base44.entities.ScheduleShift.filter({ date: today }),
      base44.entities.TimeOffRequest ? base44.entities.TimeOffRequest.filter({ status: "pending" }) : Promise.resolve([]),
      base44.entities.ShiftSwapRequest ? base44.entities.ShiftSwapRequest.filter({ status: "pending" }) : Promise.resolve([]),
    ]);

    // Open shifts that need to be filled
    const openShifts = shifts.filter(s => s.is_open_shift && s.status === "published");
    if (openShifts.length > 0) {
      alerts.push({
        key: `open_shifts_${today}`,
        category: CATEGORY.STAFFING,
        severity: SEVERITY.WARNING,
        title: `${openShifts.length} Open Shift${openShifts.length > 1 ? "s" : ""} Unfilled Today`,
        message: `You have ${openShifts.length} unfilled shift${openShifts.length > 1 ? "s" : ""} for today. Post them to staff or reassign before service.`,
        action: { label: "Fill Shifts", path: "/scheduling" },
        timestamp: new Date(),
      });
    }

    // Pending swap requests needing approval
    if (swaps.length > 0) {
      alerts.push({
        key: `pending_swaps_${today}`,
        category: CATEGORY.STAFFING,
        severity: SEVERITY.INFO,
        title: `${swaps.length} Pending Shift Swap${swaps.length > 1 ? "s" : ""}`,
        message: `${swaps.length} shift swap request${swaps.length > 1 ? "s need" : " needs"} your approval. Review before the affected shifts.`,
        action: { label: "Review Swaps", path: "/shift-swaps" },
        timestamp: new Date(),
      });
    }

    // Pending time off requests
    if (timeOff.length > 0) {
      alerts.push({
        key: `pending_timeoff_${today}`,
        category: CATEGORY.STAFFING,
        severity: SEVERITY.INFO,
        title: `${timeOff.length} Time Off Request${timeOff.length > 1 ? "s" : ""} Pending`,
        message: `${timeOff.length} team member${timeOff.length > 1 ? "s have" : " has"} pending time off requests awaiting approval.`,
        action: { label: "Review Requests", path: "/time-off" },
        timestamp: new Date(),
      });
    }
  } catch (_) {}
  return alerts;
}