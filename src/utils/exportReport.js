import { format } from "date-fns";

/**
 * Export cost report data as CSV download
 */
export function exportCSV({ title, costType, weeklyData, monthlyData, ytdTotal, monthTotal, now }) {
  const rows = [];
  rows.push([`${title} — Generated ${format(now, "MMMM d, yyyy")}`]);
  rows.push([]);
  rows.push(["SUMMARY"]);
  rows.push(["This Month", `$${monthTotal.toFixed(2)}`]);
  rows.push(["Year-to-Date Total", `$${ytdTotal.toFixed(2)}`]);
  rows.push([]);
  rows.push([`WEEKLY BREAKDOWN — ${format(now, "MMMM yyyy")}`]);
  rows.push(["Week", "Total", "Invoice Count", "Vendors"]);
  weeklyData.forEach((w) => {
    rows.push([
      w.label,
      `$${w.total.toFixed(2)}`,
      w.invoices.length,
      w.invoices.map(i => i.vendor).filter(Boolean).join("; "),
    ]);
  });
  rows.push([]);
  rows.push([`MONTHLY SUMMARY — ${format(now, "yyyy")}`]);
  rows.push(["Month", "Total"]);
  monthlyData.forEach((m) => {
    rows.push([m.label, m.total > 0 ? `$${m.total.toFixed(2)}` : "$0.00"]);
  });

  const csvContent = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${costType.toLowerCase()}-cost-report-${format(now, "yyyy-MM")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Export cost report data as a simple PDF using jsPDF
 */
export async function exportPDF({ title, costType, weeklyData, monthlyData, ytdTotal, monthTotal, now }) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();

  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  const addLine = (text, x = 14, fontSize = 10, bold = false) => {
    doc.setFontSize(fontSize);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.text(text, x, y);
    y += fontSize * 0.6 + 2;
  };

  const addSeparator = () => {
    doc.setDrawColor(200, 200, 200);
    doc.line(14, y, pageWidth - 14, y);
    y += 5;
  };

  const checkNewPage = () => {
    if (y > 270) { doc.addPage(); y = 20; }
  };

  // Header
  doc.setFillColor(245, 245, 245);
  doc.rect(0, 0, pageWidth, 18, "F");
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(title, 14, 12);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Generated: ${format(now, "MMMM d, yyyy")}`, pageWidth - 14, 12, { align: "right" });
  y = 26;

  // Summary
  addLine("SUMMARY", 14, 11, true);
  addSeparator();
  addLine(`This Month (${format(now, "MMMM yyyy")}):`, 14, 10);
  addLine(`$${monthTotal.toFixed(2)}`, 80, 10, true);
  y -= 8;
  addLine(`Year-to-Date (${format(now, "yyyy")}):`, 14, 10);
  addLine(`$${ytdTotal.toFixed(2)}`, 80, 10, true);
  y -= 8;
  y += 6;

  // Weekly breakdown
  checkNewPage();
  addLine(`WEEKLY BREAKDOWN — ${format(now, "MMMM yyyy")}`, 14, 11, true);
  addSeparator();
  // Header row
  doc.setFillColor(240, 240, 240);
  doc.rect(14, y - 4, pageWidth - 28, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Week", 16, y);
  doc.text("Total", pageWidth - 30, y, { align: "right" });
  doc.text("Invoices", pageWidth - 55, y, { align: "right" });
  y += 6;
  weeklyData.forEach((w) => {
    checkNewPage();
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(w.label, 16, y);
    doc.setFont("helvetica", "bold");
    doc.text(`$${w.total.toFixed(2)}`, pageWidth - 30, y, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.text(String(w.invoices.length), pageWidth - 55, y, { align: "right" });
    y += 6;
    if (w.invoices.length > 0) {
      const vendors = w.invoices.map(i => i.vendor).filter(Boolean).slice(0, 4).join(", ");
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text(vendors + (w.invoices.length > 4 ? " ..." : ""), 20, y);
      doc.setTextColor(0, 0, 0);
      y += 5;
    }
  });
  y += 4;

  // Monthly summary
  checkNewPage();
  addLine(`MONTHLY SUMMARY — ${format(now, "yyyy")}`, 14, 11, true);
  addSeparator();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Month", 16, y);
  doc.text("Total", pageWidth - 30, y, { align: "right" });
  y += 6;
  monthlyData.forEach((m) => {
    checkNewPage();
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(m.label, 16, y);
    doc.setFont(m.total > 0 ? "bold" : "normal", "normal");
    doc.text(m.total > 0 ? `$${m.total.toFixed(2)}` : "—", pageWidth - 30, y, { align: "right" });
    y += 6;
  });

  y += 4;
  addSeparator();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("YTD Total", 16, y);
  doc.text(`$${ytdTotal.toFixed(2)}`, pageWidth - 30, y, { align: "right" });

  doc.save(`${costType.toLowerCase()}-cost-report-${format(now, "yyyy-MM")}.pdf`);
}