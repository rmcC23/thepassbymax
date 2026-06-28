import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

// Role hierarchy — higher index = more authority
export const ROLE_HIERARCHY = ["employee", "manager", "general_manager", "director", "owner"];

// Aliases: platform roles or legacy role strings that map to a canonical role
const ROLE_ALIASES = {
  admin: "owner",           // platform default admin = owner
  user: "employee",         // platform default user = employee
  kitchen_manager: "manager",
  foh_manager: "manager",
};

export const ROLE_LABELS = {
  owner: "Owner",
  director: "Director",
  general_manager: "General Manager",
  manager: "Manager",
  employee: "Employee",
};

export const ROLE_COLORS = {
  owner: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  director: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  general_manager: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  manager: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
  employee: "bg-muted text-muted-foreground border-border",
  // legacy compat
  admin: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  user: "bg-muted text-muted-foreground border-border",
};

export function normalizeRole(role) {
  if (!role) return "employee";
  if (ROLE_HIERARCHY.includes(role)) return role;
  return ROLE_ALIASES[role] || "employee";
}

export function getRoleLevel(role) {
  const idx = ROLE_HIERARCHY.indexOf(normalizeRole(role));
  return idx === -1 ? 0 : idx;
}

export function canManageRole(actorRole, targetRole) {
  // You can only manage users with a strictly lower role level
  return getRoleLevel(actorRole) > getRoleLevel(targetRole);
}

// ── DEV OVERRIDE ── Set to a role string to force that role, or null to use real auth
const DEV_ROLE_OVERRIDE = null; // e.g. "owner" | "general_manager" | "manager" | "employee" | null

export function useRole() {
  const { data: user, isLoading } = useQuery({
    queryKey: ["current-user"],
    queryFn: () => base44.auth.me(),
    staleTime: 1000 * 60 * 2, // 2 min — tighter window for role downgrades to take effect
  });

  const role = normalizeRole(DEV_ROLE_OVERRIDE || user?.role);
  const roleLevel = getRoleLevel(role);

  // Hierarchy flags (use normalized role — aliases already resolved)
  const isOwner = role === "owner";
  const isDirector = isOwner || role === "director";
  const isGeneralManager = isDirector || role === "general_manager";
  const isManager = isGeneralManager || role === "manager";
  const isAdmin = isOwner || role === "director"; // legacy compat

  // Feature access derived from role
  const canViewFinancials = isGeneralManager;
  const canManageInventory = isManager;
  const canManageSchedules = isManager;
  const canViewTeamInfo = isManager;
  const canViewLaborData = isManager;
  const canManageUsers = isGeneralManager;
  const canManageVenues = isOwner || isDirector;

  // Check granular permission override (set by admin)
  const hasPerm = (key) => {
    if (!user?.permissions) return false;
    return !!user.permissions[key];
  };

  // Location access
  const venueIds = user?.location_ids || user?.venue_ids || [];
  const primaryLocationId = user?.primary_location_id;
  const hasMultiVenueAccess = venueIds.length > 1 || isOwner || isDirector;
  const canAccessLocation = (locationId) => {
    if (isOwner || isDirector) return true; // full access
    if (!venueIds.length) return true; // no restriction = all
    return venueIds.includes(locationId);
  };

  // Basic access available to ALL roles
  const canClockIn = true;
  const canViewOwnSchedule = true;
  const canAccessTraining = true;

  return {
    user,
    role,
    loading: isLoading,
    roleLevel,
    isOwner,
    isDirector,
    isGeneralManager,
    isManager,
    isAdmin, // legacy compat
    isKitchen: isManager, // legacy compat
    isFOH: isManager, // legacy compat
    userName: user?.full_name || "",
    canViewFinancials,
    canManageInventory,
    canManageSchedules,
    canViewTeamInfo,
    canViewLaborData,
    canManageUsers,
    canManageVenues,
    canClockIn,
    canViewOwnSchedule,
    canAccessTraining,
    hasPerm,
    venueIds,
    primaryLocationId,
    hasMultiVenueAccess,
    canAccessLocation,
  };
}