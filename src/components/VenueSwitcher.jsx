import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Building2, ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

// Global venue context — simple module-level state with listeners
let _venueId = "all";
let _listeners = [];
export function getSelectedVenue() { return _venueId; }
export function setSelectedVenueGlobal(id) {
  _venueId = id;
  _listeners.forEach(fn => fn(id));
}
export function useSelectedVenue() {
  const [venueId, setVenueId] = useState(_venueId);
  useEffect(() => {
    _listeners.push(setVenueId);
    return () => { _listeners = _listeners.filter(fn => fn !== setVenueId); };
  }, []);
  return [venueId, setSelectedVenueGlobal];
}

export default function VenueSwitcher({ compact = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const [selectedId, setSelected] = useSelectedVenue();

  const { data: user } = useQuery({
    queryKey: ["current-user"],
    queryFn: () => base44.auth.me(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: venues = [] } = useQuery({
    queryKey: ["venues-switcher"],
    queryFn: () => base44.entities.Venue.list(),
    staleTime: 1000 * 60 * 5,
  });

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // If no venues or only one, don't render
  if (!venues || venues.length <= 1) return null;

  const selected = venues.find(v => v.id === selectedId);
  const label = selectedId === "all" ? "All Venues" : (selected?.name || "Select Venue");
  const shortLabel = label.length > 18 ? label.slice(0, 16) + "…" : label;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className={cn(
          "flex items-center gap-1.5 rounded-xl border border-border bg-card hover:bg-muted transition-colors",
          compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-sm"
        )}
      >
        <Building2 className={cn("shrink-0 text-primary", compact ? "w-3.5 h-3.5" : "w-4 h-4")} />
        <span className="font-medium text-foreground">{shortLabel}</span>
        <ChevronDown className={cn("shrink-0 text-muted-foreground transition-transform", open && "rotate-180", compact ? "w-3 h-3" : "w-3.5 h-3.5")} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-52 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden">
          <div className="px-3 py-2 border-b border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Switch Venue</p>
          </div>
          <div className="py-1">
            {[{ id: "all", name: "All Venues" }, ...venues].map(v => (
              <button
                key={v.id}
                onClick={() => { setSelected(v.id); setOpen(false); }}
                className="flex items-center justify-between w-full px-3 py-2.5 text-sm hover:bg-muted transition-colors text-left"
              >
                <div className="flex items-center gap-2">
                  <Building2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className={cn("font-medium", selectedId === v.id ? "text-primary" : "text-foreground")}>{v.name}</span>
                </div>
                {selectedId === v.id && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}