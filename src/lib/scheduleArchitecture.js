/**
 * THE PASS — Schedule Architecture Configuration
 * ─────────────────────────────────────────────────────────────────────────────
 * This file is the single source of truth for which scheduling architecture
 * each screen is currently reading from.
 *
 * ARCHITECTURE VERSIONS
 * ─────────────────────
 * "legacy"  → reads from ScheduleShift (monolithic flat record)
 * "new"     → reads from Shift + ShiftAssignment (normalized demand/fill split)
 * "dual"    → reads from BOTH and merges; used during migration of a given screen
 *
 * MIGRATION RULES
 * ───────────────
 * 1. Change a screen from "legacy" → "dual" first. Verify data parity.
 * 2. Once parity is confirmed, change "dual" → "new".
 * 3. Never skip steps. Never remove "legacy" entities from the database.
 * 4. Each screen migrates independently — no system-wide cutover.
 *
 * ROLLBACK
 * ────────
 * Set any screen back to "legacy" at any time. The legacy entities and
 * data are never touched by this layer.
 */

export const SCHEDULE_ARCH_VERSION = {
  // ── Core scheduling screens ──────────────────────────────────────────────
  ScheduleBuilder:       "legacy",   // ScheduleShift (week_start filter)
  ScheduleCommandCenter: "legacy",   // ScheduleShift (week_start filter)
  PublishedSchedules:    "legacy",   // ScheduleShift (status=published)
  OpenShifts:            "legacy",   // ScheduleShift (is_open_shift)
  ShiftMarketplace:      "legacy",   // ShiftSwapRequest + ScheduleShift
  TimeOffManagement:     "legacy",   // TimeOffRequest only — no shift entity
  AvailabilityManagement:"legacy",   // StaffAvailability only — no shift entity
  ScheduleTemplates:     "legacy",   // WeeklyScheduleTemplate + ShiftTemplate
  LaborForecasting:      "legacy",   // ScheduleShift + ForecastedSales + ActualSales
  CoverageAnalytics:     "legacy",   // ScheduleShift
  LaborReports:          "legacy",   // ScheduleShift + TimeEntry
  TimeAttendance:        "legacy",   // TimeEntry only — no shift entity
  MaxScheduler:          "legacy",   // ScheduleShift
};

/**
 * For a given screen name, returns whether it should read from the legacy
 * entity, the new entities, or both.
 * @param {string} screenName — key from SCHEDULE_ARCH_VERSION
 * @returns {"legacy"|"new"|"dual"}
 */
export function getArchVersion(screenName) {
  return SCHEDULE_ARCH_VERSION[screenName] ?? "legacy";
}

/**
 * Returns true if the screen should read from the legacy ScheduleShift entity.
 */
export function usesLegacy(screenName) {
  const v = getArchVersion(screenName);
  return v === "legacy" || v === "dual";
}

/**
 * Returns true if the screen should read from the new Shift + ShiftAssignment entities.
 */
export function usesNew(screenName) {
  const v = getArchVersion(screenName);
  return v === "new" || v === "dual";
}