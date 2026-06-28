/**
 * shiftSchedulePeriod
 * ─────────────────────────────────────────────────────────────────────────────
 * Helpers for resolving and creating SchedulePeriod records.
 *
 * The SchedulePeriod is the parent container for a week's Shifts.
 * Every Shift requires a valid schedule_period_id.
 *
 * Resolution strategy:
 *   1. Look for an existing draft or published SchedulePeriod for the venue + week.
 *   2. If none exists, create one in "draft" status.
 *   3. If the period is "locked", return it but flag it as locked.
 *
 * Returns:
 *   { period, isLocked }
 */

import { base44 } from "@/api/base44Client";
import { format, startOfWeek } from "date-fns";

/**
 * Get the Monday (week_start) for a given date string.
 * @param {string} dateStr — "YYYY-MM-DD"
 */
export function getWeekStart(dateStr) {
  const d = new Date(dateStr + "T12:00:00");
  return format(startOfWeek(d, { weekStartsOn: 1 }), "yyyy-MM-dd");
}

/**
 * Resolve (or create) a SchedulePeriod for the given venue + date.
 *
 * @param {string} venueId
 * @param {string} dateStr — any date within the target week
 * @returns {Promise<{ period: object, isLocked: boolean }>}
 */
export async function resolveSchedulePeriod(venueId, dateStr) {
  const weekStart = getWeekStart(dateStr);

  // Attempt to find existing period
  const existing = await base44.entities.SchedulePeriod.filter({
    venue_id: venueId,
    week_start: weekStart,
  });

  if (existing.length > 0) {
    const period = existing[0];
    return {
      period,
      isLocked: period.status === "locked" || period.status === "archived",
    };
  }

  // Create a new draft period
  const created = await base44.entities.SchedulePeriod.create({
    venue_id: venueId,
    week_start: weekStart,
    status: "draft",
  });

  return { period: created, isLocked: false };
}

/**
 * Check if a SchedulePeriod is locked/archived (no edits allowed).
 * @param {object} period
 */
export function isPeriodLocked(period) {
  return period?.status === "locked" || period?.status === "archived";
}