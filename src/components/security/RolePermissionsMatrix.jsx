import { Shield, Check, Minus } from "lucide-react";
import { ROLE_LABELS } from "@/hooks/useRole";

const ROLES = ["owner", "director", "general_manager", "manager", "employee"];

const MATRIX = [
  { section: "Access", items: [
    { label: "View own schedule",          owner: true,  director: true,  general_manager: true,  manager: true,  employee: true  },
    { label: "Clock in / out",             owner: true,  director: true,  general_manager: true,  manager: true,  employee: true  },
    { label: "Access training",            owner: true,  director: true,  general_manager: true,  manager: true,  employee: true  },
  ]},
  { section: "Operations", items: [
    { label: "View financials",            owner: true,  director: true,  general_manager: true,  manager: false, employee: false },
    { label: "Manage schedules",           owner: true,  director: true,  general_manager: true,  manager: true,  employee: false },
    { label: "Manage inventory",           owner: true,  director: true,  general_manager: true,  manager: true,  employee: false },
    { label: "Approve time off",           owner: true,  director: true,  general_manager: true,  manager: true,  employee: false },
    { label: "View team info",             owner: true,  director: true,  general_manager: true,  manager: true,  employee: false },
    { label: "Manage SOPs",                owner: true,  director: true,  general_manager: true,  manager: true,  employee: false },
    { label: "Host meetings",              owner: true,  director: true,  general_manager: true,  manager: true,  employee: false },
    { label: "Run reports",                owner: true,  director: true,  general_manager: true,  manager: true,  employee: false },
  ]},
  { section: "Administration", items: [
    { label: "Invite users",               owner: true,  director: true,  general_manager: true,  manager: false, employee: false },
    { label: "Manage user permissions",    owner: true,  director: true,  general_manager: true,  manager: false, employee: false },
    { label: "Deactivate users",           owner: true,  director: true,  general_manager: true,  manager: false, employee: false },
    { label: "View audit logs",            owner: true,  director: true,  general_manager: true,  manager: false, employee: false },
    { label: "Manage venues",              owner: true,  director: true,  general_manager: false, manager: false, employee: false },
    { label: "Manage integrations",        owner: true,  director: true,  general_manager: false, manager: false, employee: false },
    { label: "Process payroll",            owner: true,  director: true,  general_manager: false, manager: false, employee: false },
  ]},
];

function Cell({ granted }) {
  if (granted) return <Check className="w-4 h-4 text-emerald-400 mx-auto" />;
  return <Minus className="w-4 h-4 text-muted-foreground/30 mx-auto" />;
}

export default function RolePermissionsMatrix() {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border">
      <table className="w-full min-w-[600px]">
        <thead className="bg-muted/50 border-b border-border">
          <tr>
            <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4 py-3 w-48">Permission</th>
            {ROLES.map(r => (
              <th key={r} className="text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 py-3">
                {ROLE_LABELS[r]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MATRIX.map((section) => [
            <tr key={`section-${section.section}`} className="bg-muted/20">
              <td colSpan={6} className="px-4 py-2">
                <div className="flex items-center gap-1.5">
                  <Shield className="w-3 h-3 text-primary" />
                  <span className="text-xs font-semibold text-primary uppercase tracking-wide">{section.section}</span>
                </div>
              </td>
            </tr>,
            ...section.items.map(item => (
              <tr key={item.label} className="border-t border-border/50 hover:bg-muted/20">
                <td className="px-4 py-2.5 text-sm text-muted-foreground">{item.label}</td>
                {ROLES.map(r => (
                  <td key={r} className="px-3 py-2.5 text-center">
                    <Cell granted={item[r]} />
                  </td>
                ))}
              </tr>
            ))
          ])}
        </tbody>
      </table>
    </div>
  );
}