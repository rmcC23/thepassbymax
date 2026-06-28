/**
 * LocationMeetingSelector
 * Reusable component for selecting scope + locations for a meeting.
 * Used in ScheduleMeetingDialog and meeting edit forms.
 */
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Building2, Globe, Users, MapPin, CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRole } from "@/hooks/useRole";

const SCOPES = [
  { id: "company",    icon: Globe,      label: "Company-wide",  desc: "All locations included automatically" },
  { id: "region",     icon: Building2,  label: "Region",        desc: "Multiple selected locations" },
  { id: "venue",      icon: MapPin,     label: "Single Store",  desc: "One location only" },
  { id: "department", icon: Users,      label: "Department",    desc: "FOH, BOH, Bar, etc." },
];

const DEPARTMENTS = ["Front of House", "Back of House", "Bar", "Management", "All Staff"];

// Role permission map: who can create which scope
const SCOPE_ROLE_MAP = {
  company:    ["admin"],
  region:     ["admin", "manager"],
  venue:      ["admin", "manager"],
  department: ["admin", "manager"],
};

export default function LocationMeetingSelector({ scope, onScopeChange, locationIds, onLocationIdsChange, department, onDepartmentChange, locationNames, onLocationNamesChange }) {
  const { role, isAdmin, isManager } = useRole();

  const { data: venues = [] } = useQuery({
    queryKey: ["venues-active"],
    queryFn: () => base44.entities.Venue.filter({ is_active: true }),
  });

  const allowedScopes = SCOPES.filter(s => {
    if (isAdmin) return true;
    if (isManager) return s.id !== "company";
    return s.id === "venue" || s.id === "department";
  });

  const toggleVenue = (venue) => {
    const selected = locationIds || [];
    const selectedNames = locationNames || [];
    if (selected.includes(venue.id)) {
      onLocationIdsChange(selected.filter(id => id !== venue.id));
      if (onLocationNamesChange) onLocationNamesChange(selectedNames.filter(n => n !== venue.name));
    } else {
      onLocationIdsChange([...selected, venue.id]);
      if (onLocationNamesChange) onLocationNamesChange([...selectedNames, venue.name]);
    }
  };

  return (
    <div className="space-y-3">
      {/* Scope selector */}
      <div>
        <p className="text-xs text-muted-foreground mb-2">Meeting Scope</p>
        <div className="grid grid-cols-2 gap-2">
          {allowedScopes.map(s => {
            const Icon = s.icon;
            const selected = scope === s.id;
            return (
              <button key={s.id} onClick={() => onScopeChange(s.id)}
                className={cn(
                  "flex items-start gap-2 p-3 rounded-xl border text-left transition-all",
                  selected ? "bg-primary/10 border-primary/50 text-primary" : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground"
                )}>
                <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold">{s.label}</p>
                  <p className="text-[10px] opacity-70 leading-tight mt-0.5">{s.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Department selector */}
      {scope === "department" && (
        <div>
          <p className="text-xs text-muted-foreground mb-2">Department</p>
          <div className="flex flex-wrap gap-2">
            {DEPARTMENTS.map(d => (
              <button key={d} onClick={() => onDepartmentChange && onDepartmentChange(d)}
                className={cn("px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors",
                  department === d ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/40"
                )}>
                {d}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Venue multi-select — shown for venue, region; hidden for company */}
      {scope !== "company" && venues.length > 0 && (
        <div>
          <p className="text-xs text-muted-foreground mb-2">
            {scope === "region" ? "Select Locations (multiple)" : scope === "venue" ? "Select Location" : "Locations"}
          </p>
          {scope === "company" ? (
            <p className="text-xs text-primary/70 italic">All {venues.length} active locations included</p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {venues.map(v => {
                const selected = (locationIds || []).includes(v.id);
                return (
                  <button key={v.id}
                    onClick={() => {
                      if (scope === "venue") {
                        // single select for venue scope
                        onLocationIdsChange([v.id]);
                        if (onLocationNamesChange) onLocationNamesChange([v.name]);
                      } else {
                        toggleVenue(v);
                      }
                    }}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all text-left",
                      selected ? "bg-primary/10 border-primary/50" : "border-border hover:border-primary/30"
                    )}>
                    <div className={cn("shrink-0 transition-colors", selected ? "text-primary" : "text-muted-foreground")}>
                      {selected ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{v.name}</p>
                      {v.city && <p className="text-[10px] text-muted-foreground">{v.city}{v.state ? `, ${v.state}` : ""}</p>}
                    </div>
                    {v.manager_name && (
                      <span className="text-[10px] text-muted-foreground shrink-0 hidden sm:block">{v.manager_name}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          {scope !== "company" && (locationIds || []).length > 0 && (
            <p className="text-xs text-primary mt-1.5">{(locationIds || []).length} location{(locationIds || []).length > 1 ? "s" : ""} selected</p>
          )}
        </div>
      )}

      {scope === "company" && (
        <div className="flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 rounded-xl px-3 py-2.5">
          <Globe className="w-4 h-4 text-purple-400 shrink-0" />
          <p className="text-xs text-purple-300">
            This meeting will include all {venues.length} active location{venues.length !== 1 ? "s" : ""}
            {venues.length > 0 ? `: ${venues.slice(0, 3).map(v => v.name).join(", ")}${venues.length > 3 ? ` +${venues.length - 3} more` : ""}` : ""}.
          </p>
        </div>
      )}
    </div>
  );
}