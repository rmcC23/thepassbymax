import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

/**
 * Returns the current user's active subscription plan.
 * plan: "starter" | "professional" | "enterprise" | "franchise" | null
 * isStarter: true only for the $75 Starter Plus plan
 */
// ── DEV OVERRIDE ── Set to a plan string to force that plan, or null to use real subscription
const DEV_PLAN_OVERRIDE = null; // e.g. "franchise" | "enterprise" | "professional" | "starter" | null

export function useSubscription() {
  const { data, isLoading } = useQuery({
    queryKey: ["subscription-plan"],
    queryFn: async () => {
      const res = await base44.functions.invoke("getSubscription", {});
      return res.data?.subscription || null;
    },
    staleTime: 1000 * 60 * 5,
  });

  const plan = DEV_PLAN_OVERRIDE || data?.plan_name || null;
  const status = DEV_PLAN_OVERRIDE ? "active" : (data?.status || null);
  const isActive = DEV_PLAN_OVERRIDE ? true : (status === "active" || status === "trialing");

  return {
    subscription: data,
    plan,
    status,
    isLoading,
    isStarter: isActive && plan === "starter",
    isProfessional: isActive && plan === "professional",
    isEnterprise: isActive && plan === "enterprise",
    isFranchise: isActive && plan === "franchise",
  };
}