import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS, ROLE_COLORS } from "@/hooks/useRole";
import { cn } from "@/lib/utils";

export default function RoleBadge({ role, className }) {
  const label = ROLE_LABELS[role] || role || "Employee";
  const color = ROLE_COLORS[role] || ROLE_COLORS.employee;
  return (
    <Badge className={cn("text-xs border font-medium", color, className)}>
      {label}
    </Badge>
  );
}