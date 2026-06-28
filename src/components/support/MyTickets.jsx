import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Ticket, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";

const STATUS_CONFIG = {
  open:           { label: "Open",            className: "bg-blue-500/10 text-blue-400 border-blue-500/30" },
  in_progress:    { label: "In Progress",     className: "bg-amber-500/10 text-amber-400 border-amber-500/30" },
  waiting_on_you: { label: "Waiting on You",  className: "bg-violet-500/10 text-violet-400 border-violet-500/30" },
  resolved:       { label: "Resolved",        className: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" },
  closed:         { label: "Closed",          className: "bg-muted text-muted-foreground border-border" },
};

const PRIORITY_CONFIG = {
  low:    "text-muted-foreground",
  normal: "text-foreground",
  high:   "text-amber-400",
  urgent: "text-red-400",
};

export default function MyTickets() {
  const [expanded, setExpanded] = useState(null);

  const { data: user } = useQuery({
    queryKey: ["current-user"],
    queryFn: () => base44.auth.me(),
  });

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["my-tickets", user?.id],
    queryFn: () => base44.entities.SupportTicket.filter({ submitter_id: user.id }, "-created_date", 50),
    enabled: !!user?.id,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="text-center py-14 space-y-2">
        <Ticket className="w-8 h-8 mx-auto text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">No tickets yet.</p>
        <p className="text-xs text-muted-foreground/60">Submit a ticket using the Contact Support or Bug Report tab.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tickets.map(ticket => {
        const status = STATUS_CONFIG[ticket.status] || STATUS_CONFIG.open;
        const isOpen = expanded === ticket.id;
        return (
          <div key={ticket.id} className={`border rounded-xl overflow-hidden transition-all ${isOpen ? "border-primary/40" : "border-border"}`}>
            <button
              className="w-full text-left flex items-center justify-between gap-3 p-4 hover:bg-muted/20 transition-colors"
              onClick={() => setExpanded(isOpen ? null : ticket.id)}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-xs text-muted-foreground font-mono">{ticket.ticket_number}</span>
                  <Badge className={`text-[10px] px-1.5 py-0 border ${status.className}`}>{status.label}</Badge>
                  {ticket.priority !== "normal" && (
                    <span className={`text-[10px] font-medium capitalize ${PRIORITY_CONFIG[ticket.priority]}`}>{ticket.priority}</span>
                  )}
                </div>
                <p className="font-medium text-sm text-foreground truncate">{ticket.subject}</p>
                <p className="text-xs text-muted-foreground mt-0.5 capitalize">{ticket.category?.replace("_", " ")} · {ticket.created_date ? format(new Date(ticket.created_date), "MMM d, yyyy") : ""}</p>
              </div>
              {isOpen ? <ChevronUp className="w-4 h-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />}
            </button>

            {isOpen && (
              <div className="px-4 pb-4 border-t border-border pt-3 space-y-3">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Description</p>
                  <p className="text-sm text-foreground/90 leading-relaxed">{ticket.description}</p>
                </div>
                {ticket.steps_to_reproduce && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Steps to Reproduce</p>
                    <pre className="text-xs text-foreground/80 font-mono bg-muted/30 rounded-lg p-3 whitespace-pre-wrap">{ticket.steps_to_reproduce}</pre>
                  </div>
                )}
                {ticket.admin_notes && (
                  <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
                    <p className="text-xs font-medium text-primary mb-1">Response from Support</p>
                    <p className="text-sm text-foreground/90">{ticket.admin_notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}