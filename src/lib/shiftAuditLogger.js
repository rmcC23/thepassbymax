/**
 * shiftAuditLogger
 * ─────────────────────────────────────────────────────────────────────────────
 * Writes to the AuditLog entity after every successful shift write.
 * Never throws — audit failures are logged to console only, never surfaced
 * to the user (a failed audit log must not roll back a successful save).
 *
 * Supported actions: create, update, delete, duplicate
 * Entity types: Shift, ShiftAssignment, SchedulePeriod
 */

import { base44 } from "@/api/base44Client";

/**
 * Build a field_changes array from two snapshots.
 * @param {object} previous
 * @param {object} next
 * @returns {Array<{field, old_value, new_value}>}
 */
function buildFieldChanges(previous = {}, next = {}) {
  const allKeys = new Set([...Object.keys(previous), ...Object.keys(next)]);
  const changes = [];
  for (const field of allKeys) {
    const oldVal = previous[field] ?? null;
    const newVal = next[field] ?? null;
    if (String(oldVal) !== String(newVal)) {
      changes.push({
        field,
        old_value: oldVal === null ? "" : String(oldVal),
        new_value: newVal === null ? "" : String(newVal),
      });
    }
  }
  return changes;
}

/**
 * Log a shift action to AuditLog.
 *
 * @param {object} opts
 * @param {"create"|"update"|"delete"} opts.action
 * @param {string}  opts.entityType   — "Shift" | "ShiftAssignment"
 * @param {string}  opts.entityId
 * @param {object}  opts.actor        — { id, name, role }
 * @param {object}  [opts.previous]   — snapshot before change
 * @param {object}  [opts.next]       — snapshot after change
 * @param {string}  [opts.description]
 * @param {object}  [opts.metadata]   — extra context
 */
export async function logShiftAction({
  action,
  entityType,
  entityId,
  actor,
  previous = {},
  next = {},
  description,
  metadata = {},
}) {
  try {
    const fieldChanges = buildFieldChanges(previous, next);
    await base44.entities.AuditLog.create({
      actor_id:    actor?.id ?? "system",
      actor_name:  actor?.name ?? "System",
      actor_role:  actor?.role ?? "manager",
      category:    "scheduling",
      entity_type: entityType,
      entity_id:   entityId ?? "unknown",
      action,
      description: description ?? `${action} ${entityType}`,
      field_changes: fieldChanges,
      metadata,
      occurred_at: new Date().toISOString(),
      severity: action === "delete" ? "warning" : "info",
    });
  } catch (err) {
    // Never let audit failure surface to user
    console.warn("[shiftAuditLogger] failed to write audit log:", err?.message ?? err);
  }
}