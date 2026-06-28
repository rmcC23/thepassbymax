import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, Download, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import ExportInvoicePDF from "./ExportInvoicePDF";

const STATUS_BADGE = {
  paid:          "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  open:          "bg-amber-500/10 text-amber-400 border-amber-500/30",
  void:          "bg-muted text-muted-foreground",
  uncollectible: "bg-red-500/10 text-red-400 border-red-500/30",
};

export default function InvoiceList({ invoices }) {
  if (!invoices?.length) {
    return (
      <div className="text-center py-10 text-muted-foreground">
        <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />
        <p className="text-sm">No invoices yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {invoices.map(inv => (
        <div key={inv.id} className="flex items-center gap-4 px-4 py-3 rounded-xl bg-muted/30 border border-border hover:bg-muted/50 transition-colors">
          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium capitalize">{inv.plan_name} Plan</span>
              {inv.invoice_number && <span className="text-xs text-muted-foreground">#{inv.invoice_number}</span>}
              <Badge className={`text-[10px] px-2 border capitalize ${STATUS_BADGE[inv.status] || ""}`}>
                {inv.status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {inv.paid_at ? format(new Date(inv.paid_at), "MMM d, yyyy") : "—"}
              {inv.payment_method_last4 && ` · ····${inv.payment_method_last4}`}
            </p>
          </div>

          <div className="text-right shrink-0">
            <p className="text-sm font-semibold">${((inv.total_cents || inv.amount_cents || 0) / 100).toFixed(2)}</p>
            {inv.tax_cents > 0 && (
              <p className="text-xs text-muted-foreground">incl. ${(inv.tax_cents / 100).toFixed(2)} tax</p>
            )}
          </div>

          <div className="flex gap-1 shrink-0">
            {inv.invoice_url && (
              <Button size="icon" variant="ghost" className="w-7 h-7" asChild>
                <a href={inv.invoice_url} target="_blank" rel="noopener noreferrer" title="View invoice">
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </Button>
            )}
            {inv.invoice_pdf ? (
              <Button size="icon" variant="ghost" className="w-7 h-7" asChild>
                <a href={inv.invoice_pdf} target="_blank" rel="noopener noreferrer" title="Download PDF">
                  <Download className="w-3.5 h-3.5" />
                </a>
              </Button>
            ) : (
              <ExportInvoicePDF invoice={inv} label="" />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}