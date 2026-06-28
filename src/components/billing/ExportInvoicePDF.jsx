/**
 * ExportInvoicePDF — generates a PDF invoice using jsPDF.
 * Usage: <ExportInvoicePDF invoice={invoice} />
 */
import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ExportInvoicePDF({ invoice, label = "PDF" }) {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    // Lazy-load jsPDF only when needed
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();

    const fmt = (cents) => `$${((cents || 0) / 100).toFixed(2)}`;
    const paid_date = invoice.paid_at
      ? new Date(invoice.paid_at).toLocaleDateString()
      : invoice.created_date
        ? new Date(invoice.created_date).toLocaleDateString()
        : "—";

    // Header
    doc.setFontSize(20);
    doc.setTextColor(40, 40, 40);
    doc.text("THE PASS", 20, 22);
    doc.setFontSize(10);
    doc.setTextColor(120, 120, 120);
    doc.text("Restaurant Operating System", 20, 29);

    // Invoice title
    doc.setFontSize(16);
    doc.setTextColor(40, 40, 40);
    doc.text("INVOICE", 150, 22);
    doc.setFontSize(10);
    doc.setTextColor(120, 120, 120);
    doc.text(`#${invoice.invoice_number || invoice.stripe_invoice_id || "N/A"}`, 150, 29);

    // Divider
    doc.setDrawColor(220, 220, 220);
    doc.line(20, 35, 190, 35);

    // Bill to
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text("BILL TO", 20, 44);
    doc.setFontSize(11);
    doc.setTextColor(40, 40, 40);
    doc.text(invoice.user_name || "—", 20, 51);
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(invoice.user_email || "—", 20, 57);

    // Invoice details
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text("DATE", 130, 44);
    doc.setFontSize(10);
    doc.setTextColor(40, 40, 40);
    doc.text(paid_date, 130, 51);

    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text("STATUS", 160, 44);
    doc.setFontSize(10);
    doc.setTextColor(invoice.status === "paid" ? 34 : 200, invoice.status === "paid" ? 139 : 100, 34);
    doc.text((invoice.status || "paid").toUpperCase(), 160, 51);

    // Table header
    doc.setFillColor(245, 247, 250);
    doc.rect(20, 68, 170, 8, "F");
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text("DESCRIPTION", 23, 74);
    doc.text("AMOUNT", 160, 74);

    // Line items
    let y = 85;
    const lineItems = invoice.line_items || [
      { description: `${invoice.plan_name || "Subscription"} — ${invoice.billing_interval || "month"}ly`, amount_cents: invoice.amount_cents }
    ];

    lineItems.forEach(item => {
      doc.setFontSize(10);
      doc.setTextColor(40, 40, 40);
      doc.text(item.description || "Subscription", 23, y);
      doc.text(fmt(item.amount_cents), 160, y);
      y += 8;
    });

    // Totals
    doc.setDrawColor(220, 220, 220);
    doc.line(20, y + 2, 190, y + 2);
    y += 10;

    if (invoice.tax_cents) {
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text("Subtotal", 130, y);
      doc.text(fmt(invoice.amount_cents), 160, y);
      y += 7;
      doc.text("Tax", 130, y);
      doc.text(fmt(invoice.tax_cents), 160, y);
      y += 7;
    }

    doc.setFontSize(12);
    doc.setTextColor(40, 40, 40);
    doc.setFont(undefined, "bold");
    doc.text("Total", 130, y);
    doc.text(fmt(invoice.total_cents || invoice.amount_cents), 160, y);
    doc.setFont(undefined, "normal");

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(160, 160, 160);
    doc.text("Thank you for your business. Questions? support@thepassapp.com", 20, 280);

    doc.save(`invoice-${invoice.invoice_number || invoice.id}.pdf`);
    setLoading(false);
  };

  return (
    <Button size="sm" variant="outline" onClick={handleExport} disabled={loading} className="gap-1.5 h-7 text-xs">
      {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
      {label}
    </Button>
  );
}