/**
 * FirstRunSeeder
 * Runs once on first login. If no Venue exists, creates a default one so the
 * app doesn't appear broken. Shows a one-time banner prompting setup completion.
 */
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { MapPin, X } from "lucide-react";

const SEEDER_KEY = "max_first_run_seeded_v1";

export default function FirstRunSeeder({ user }) {
  const qc = useQueryClient();
  const [banner, setBanner] = useState(false);

  const { data: venues, isSuccess } = useQuery({
    queryKey: ["venues-seed-check"],
    queryFn: () => base44.entities.Venue.list(),
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (!isSuccess) return;
    if (sessionStorage.getItem(SEEDER_KEY)) return;
    sessionStorage.setItem(SEEDER_KEY, "1");

    if (venues && venues.length === 0) {
      // Create a default "My Restaurant" venue so location-scoped features work
      base44.entities.Venue.create({
        name: "My Restaurant",
        venue_type: "Restaurant",
        is_active: true,
        notes: "Default location — update in Settings → Venues",
      }).then(() => {
        qc.invalidateQueries({ queryKey: ["venues"] });
        qc.invalidateQueries({ queryKey: ["venues-seed-check"] });
        setBanner(true);
      }).catch(() => {});
    }
  }, [isSuccess, venues]);

  if (!banner) return null;

  return (
    <div className="mb-4 rounded-xl p-3 flex items-center gap-3"
      style={{ background: "rgba(56,189,248,0.06)", border: "1px solid rgba(56,189,248,0.2)" }}>
      <MapPin className="w-4 h-4 shrink-0" style={{ color: "#38BDF8" }} />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium" style={{ color: "#E2F0FF" }}>
          Default location created — <span style={{ color: "#38BDF8" }}>"My Restaurant"</span>
        </p>
        <p className="text-[11px]" style={{ color: "rgba(148,185,230,0.5)" }}>
          Update your location details in Settings to unlock all features.
        </p>
      </div>
      <Link to="/venues"
        className="text-[11px] px-2.5 py-1 rounded-lg font-medium shrink-0"
        style={{ background: "rgba(56,189,248,0.12)", color: "#38BDF8", border: "1px solid rgba(56,189,248,0.2)" }}>
        Update
      </Link>
      <button onClick={() => setBanner(false)} style={{ color: "rgba(148,185,230,0.35)" }}>
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}