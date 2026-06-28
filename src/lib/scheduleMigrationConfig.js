/**
 * scheduleMigrationConfig
 * ─────────────────────────────────────────────────────────────────────────────
 * Single configuration file controlling the Schedule Builder data source.
 *
 * CHANGE ONLY THIS VALUE TO SWITCH MODES — no other code changes required.
 *
 * Modes:
 *   "LEGACY" — Read exclusively from ScheduleShift (production default).
 *              Behavior is byte-for-byte identical to pre-migration.
 *
 *   "DUAL"   — Read simultaneously from ScheduleShift (legacy) AND
 *              Shift + ShiftAssignment + SchedulePeriod (new).
 *              Both are normalized to the same object shape.
 *              Parity mismatches are logged to the console for developers only.
 *              The UI sees no difference.
 *
 *   "NEW"    — Read exclusively from Shift + ShiftAssignment + SchedulePeriod.
 *              Normalized to the same object shape. Legacy reads are skipped.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * TO MIGRATE: Change SCHEDULE_MIGRATION_MODE below.
 * ─────────────────────────────────────────────────────────────────────────────
 */

// export const SCHEDULE_MIGRATION_MODE = "LEGACY";
export const SCHEDULE_MIGRATION_MODE = "DUAL";
// export const SCHEDULE_MIGRATION_MODE = "NEW";

/** Convenience constants — never change these */
export const MIGRATION_MODES = Object.freeze({
  LEGACY: "LEGACY",
  DUAL:   "DUAL",
  NEW:    "NEW",
});