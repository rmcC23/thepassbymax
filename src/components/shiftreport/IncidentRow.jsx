import { X, CheckCircle2, Circle } from "lucide-react";

const INCIDENT_TYPES = [
  "Guest complaint", "Allergen concern", "Injury", "Property damage",
  "Theft", "Intoxicated guest", "Reservation issue", "Wait time complaint", "Other"
];

export default function IncidentRow({ incident, onChange, onRemove }) {
  return (
    <div className="bg-muted/40 border border-border rounded-xl p-3 space-y-2">
      <div className="flex items-center gap-2">
        <select
          value={incident.type}
          onChange={e => onChange({ ...incident, type: e.target.value })}
          className="flex-1 bg-background border border-border rounded-lg px-2 py-1.5 text-sm text-foreground"
        >
          <option value="">Select type…</option>
          {INCIDENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <button onClick={onRemove} className="p-1 text-muted-foreground hover:text-destructive transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>
      <textarea
        value={incident.description}
        onChange={e => onChange({ ...incident, description: e.target.value })}
        placeholder="Describe the incident…"
        rows={2}
        className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring"
      />
      <button
        type="button"
        onClick={() => onChange({ ...incident, resolved: !incident.resolved })}
        className={`flex items-center gap-2 text-xs font-medium transition-colors ${incident.resolved ? "text-emerald-400" : "text-muted-foreground"}`}
      >
        {incident.resolved
          ? <CheckCircle2 className="w-4 h-4" />
          : <Circle className="w-4 h-4" />
        }
        {incident.resolved ? "Resolved" : "Mark as resolved"}
      </button>
    </div>
  );
}