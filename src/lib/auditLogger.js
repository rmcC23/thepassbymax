import { base44 } from "@/api/base44Client";

/**
 * Log a security / user-management audit event.
 * Call this after successful mutations to maintain a tamper-evident trail.
 */
export async function logAuditEvent({
  actor,          // { id, full_name, role }
  action,         // AuditLog action enum value
  category = "user_management",
  severity = "info",
  description,
  targetUserId,
  targetUserName,
  entityType = "User",
  entityId,
  fieldChanges = [],
  locationId,
  locationName,
  metadata = {},
}) {
  try {
    await base44.entities.AuditLog.create({
      actor_id: actor?.id || "system",
      actor_name: actor?.full_name || "System",
      actor_role: actor?.role || "",
      target_user_id: targetUserId,
      target_user_name: targetUserName,
      entity_type: entityType,
      entity_id: entityId || targetUserId,
      action,
      category,
      severity,
      description,
      field_changes: fieldChanges,
      metadata,
      location_id: locationId,
      location_name: locationName,
      occurred_at: new Date().toISOString(),
    });
  } catch (e) {
    // Never let audit logging break the main flow
    console.warn("Audit log failed:", e);
  }
}