import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Pin, AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Camera } from "lucide-react";
import { base44 } from "@/api/base44Client";

const CATEGORY_CONFIG = {
  shift_notes:     { label: "Shift Notes",     emoji: "📋", color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
  sales:           { label: "Sales",            emoji: "💰", color: "text-green-400 bg-green-500/10 border-green-500/20" },
  labor:           { label: "Labor",            emoji: "👥", color: "text-purple-400 bg-purple-500/10 border-purple-500/20" },
  guest_incident:  { label: "Guest Incident",   emoji: "🚨", color: "text-red-400 bg-red-500/10 border-red-500/20" },
  equipment:       { label: "Equipment",        emoji: "🔧", color: "text-orange-400 bg-orange-500/10 border-orange-500/20" },
  staff_performance: { label: "Staff",          emoji: "⭐", color: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20" },
  maintenance:     { label: "Maintenance",      emoji: "🏗️", color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
  follow_up:       { label: "Follow Up",        emoji: "🔔", color: "text-pink-400 bg-pink-500/10 border-pink-500/20" },
  handoff:         { label: "Handoff",          emoji: "🤝", color: "text-teal-400 bg-teal-500/10 border-teal-500/20" },
  general:         { label: "General",          emoji: "📌", color: "text-slate-400 bg-slate-500/10 border-slate-500/20" },
};

const URGENCY_CONFIG = {
  low:      { label: "Low",      color: "text-slate-400 bg-slate-500/10 border-slate-500/20" },
  normal:   { label: "Normal",   color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
  high:     { label: "High",     color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
  critical: { label: "Critical", color: "text-red-400 bg-red-500/10 border-red-500/30" },
};

export default function LogEntryCard({ log, onUpdate, onDelete, compact = false }) {
  const [expanded, setExpanded] = useState(!compact);
  const [resolving, setResolving] = useState(false);

  const cat = CATEGORY_CONFIG[log.category] || CATEGORY_CONFIG.general;
  const urg = URGENCY_CONFIG[log.urgency] || URGENCY_CONFIG.normal;
  const isUrgent = log.urgency === "high" || log.urgency === "critical";

  const handleResolve = async (e) => {
    e.stopPropagation();
    setResolving(true);
    const updated = await base44.entities.ManagerLog.update(log.id, {
      is_resolved: !log.is_resolved,
      resolved_at: !log.is_resolved ? new Date().toISOString() : null,
    });
    setResolving(false);
    onUpdate(updated);
  };

  const handlePin = async (e) => {
    e.stopPropagation();
    const updated = await base44.entities.ManagerLog.update(log.id, { is_pinned: !log.is_pinned });
    onUpdate(updated);
  };

  return (
    <div className={`bg-card border rounded-xl overflow-hidden transition-all ${
      log.is_pinned ? "border-primary/40" : isUrgent && !log.is_resolved ? "border-destructive/30" : "border-border"
    } ${log.is_resolved ? "opacity-60" : ""}`}>
      {/* Top accent bar for critical */}
      {log.urgency === "critical" && !log.is_resolved && (
        <div className="h-1 bg-red-500" />
      )}
      {log.urgency === "high" && !log.is_resolved && (
        <div className="h-1 bg-amber-500" />
      )}

      {/* Header row */}
      <div
        className="flex items-start gap-3 p-4 cursor-pointer"
        onClick={() => compact && setExpanded(e => !e)}
      >
        {/* Category emoji */}
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border ${cat.color}`}>
          {cat.emoji}
        </div>

        <div className="flex-1 min-w-0">
          {/* Title row */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${cat.color}`}>
              {cat.label}
            </span>
            {log.urgency !== "normal" && (
              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${urg.color}`}>
                {urg.label}
              </span>
            )}
            {log.is_pinned && <Pin className="w-3 h-3 text-primary shrink-0" />}
            {log.requires_followup && !log.is_resolved && (
              <span className="text-[10px] px-2 py-0.5 rounded-full border border-pink-500/30 text-pink-400 bg-pink-500/10 font-medium">
                Follow Up
              </span>
            )}
            {log.is_resolved && (
              <span className="text-[10px] px-2 py-0.5 rounded-full border border-green-500/30 text-green-400 bg-green-500/10 font-medium">
                Resolved
              </span>
            )}
          </div>

          {log.title && (
            <p className="font-semibold text-sm text-foreground mt-1">{log.title}</p>
          )}

          {/* Meta */}
          <div className="flex items-center gap-3 mt-1 flex-wrap text-xs text-muted-foreground">
            <span>{log.author_name || "Manager"}</span>
            <span>·</span>
            <span>{log.shift} shift</span>
            {log.location_name && <><span>·</span><span>{log.location_name}</span></>}
            {log.department && <><span>·</span><span>{log.department}</span></>}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={handlePin}
            className={`p-1.5 rounded-lg transition-colors ${log.is_pinned ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground hover:bg-muted"}`}
          >
            <Pin className="w-4 h-4" />
          </button>
          {compact && (
            <button className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted">
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      {expanded && (
        <div className="px-4 pb-4 space-y-3">
          <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{log.body}</p>

          {/* Sales/Labor quick stats */}
          {(log.sales_total || log.covers || log.labor_pct) && (
            <div className="flex gap-3 flex-wrap">
              {log.sales_total && (
                <div className="bg-muted/60 rounded-lg px-3 py-1.5 text-xs">
                  <span className="text-muted-foreground">Sales: </span>
                  <span className="font-semibold text-foreground">${log.sales_total.toLocaleString()}</span>
                </div>
              )}
              {log.covers && (
                <div className="bg-muted/60 rounded-lg px-3 py-1.5 text-xs">
                  <span className="text-muted-foreground">Covers: </span>
                  <span className="font-semibold text-foreground">{log.covers}</span>
                </div>
              )}
              {log.labor_pct && (
                <div className="bg-muted/60 rounded-lg px-3 py-1.5 text-xs">
                  <span className="text-muted-foreground">Labor: </span>
                  <span className="font-semibold text-foreground">{log.labor_pct}%</span>
                </div>
              )}
            </div>
          )}

          {/* Photos */}
          {log.photo_urls?.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {log.photo_urls.map((url, i) => (
                <img
                  key={i}
                  src={url}
                  alt={`Photo ${i + 1}`}
                  className="h-28 w-28 object-cover rounded-xl border border-border cursor-pointer hover:opacity-90"
                  onClick={() => window.open(url, "_blank")}
                />
              ))}
            </div>
          )}

          {/* Follow-up info */}
          {log.requires_followup && log.followup_due_date && (
            <div className="flex items-center gap-2 text-xs text-pink-400 bg-pink-500/8 border border-pink-500/20 rounded-lg px-3 py-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              Follow up by {format(parseISO(log.followup_due_date), "MMM d")}
              {log.followup_assigned_to && ` — assigned to ${log.followup_assigned_to}`}
            </div>
          )}

          {/* Footer actions */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-muted-foreground">
              {format(parseISO(log.date), "EEE, MMM d")}
            </span>
            <div className="flex items-center gap-2">
              {onDelete && (
                <button
                  onClick={() => onDelete(log.id)}
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors px-2 py-1"
                >
                  Delete
                </button>
              )}
              <button
                onClick={handleResolve}
                disabled={resolving}
                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                  log.is_resolved
                    ? "border-border text-muted-foreground hover:border-primary/30"
                    : "border-green-500/30 text-green-400 bg-green-500/8 hover:bg-green-500/15"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {log.is_resolved ? "Reopen" : "Mark Resolved"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}