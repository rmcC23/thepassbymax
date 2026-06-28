import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Printer } from "lucide-react";
import { format } from "date-fns";

export default function PayStubModal({ open, onClose, lineItem, run }) {
  if (!lineItem || !run) return null;

  const taxes = (lineItem.tax_federal || 0) + (lineItem.tax_state || 0) + (lineItem.tax_fica || 0);
  const otherDeductions = (lineItem.other_deductions || 0) + (lineItem.garnishments || 0) + (lineItem.workers_comp || 0);

  const printStub = () => {
    const w = window.open("", "_blank");
    w.document.write(`
      <html><head><title>Pay Stub - ${lineItem.employee_name}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; max-width: 600px; margin: 0 auto; color: #111; }
        h2 { border-bottom: 2px solid #111; padding-bottom: 8px; }
        .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #eee; }
        .bold { font-weight: bold; }
        .section { margin-top: 20px; }
        .section-title { font-weight: bold; font-size: 13px; text-transform: uppercase; color: #555; margin-bottom: 6px; }
        .net { font-size: 22px; font-weight: bold; color: #16a34a; }
        .header-info { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin: 12px 0; font-size: 13px; }
      </style></head><body>
      <h2>PAY STUB</h2>
      <div class="header-info">
        <div><b>Employee:</b> ${lineItem.employee_name}</div>
        <div><b>Pay Period:</b> ${run.pay_period_start} – ${run.pay_period_end}</div>
        <div><b>Pay Date:</b> ${run.pay_date || "—"}</div>
        <div><b>Payment:</b> ${lineItem.payment_method || "Direct Deposit"}</div>
      </div>

      <div class="section">
        <div class="section-title">Earnings</div>
        <div class="row"><span>Regular Pay (${lineItem.regular_hours}h)</span><span>$${(lineItem.regular_pay || 0).toFixed(2)}</span></div>
        ${lineItem.overtime_hours > 0 ? `<div class="row"><span>Overtime Pay (${lineItem.overtime_hours}h @ 1.5x)</span><span>$${(lineItem.overtime_pay || 0).toFixed(2)}</span></div>` : ""}
        ${lineItem.tips > 0 ? `<div class="row"><span>Tips</span><span>$${(lineItem.tips || 0).toFixed(2)}</span></div>` : ""}
        ${lineItem.pto_hours > 0 ? `<div class="row"><span>PTO Pay (${lineItem.pto_hours}h)</span><span>$${((lineItem.pto_hours || 0) * (lineItem.regular_pay / (lineItem.regular_hours || 1))).toFixed(2)}</span></div>` : ""}
        <div class="row bold"><span>Gross Pay</span><span>$${(lineItem.gross_pay || 0).toFixed(2)}</span></div>
      </div>

      <div class="section">
        <div class="section-title">Deductions & Taxes</div>
        <div class="row"><span>Federal Income Tax (12%)</span><span>-$${(lineItem.tax_federal || 0).toFixed(2)}</span></div>
        <div class="row"><span>State Income Tax (5%)</span><span>-$${(lineItem.tax_state || 0).toFixed(2)}</span></div>
        <div class="row"><span>FICA / Social Security (7.65%)</span><span>-$${(lineItem.tax_fica || 0).toFixed(2)}</span></div>
        ${lineItem.workers_comp > 0 ? `<div class="row"><span>Workers' Comp</span><span>-$${(lineItem.workers_comp || 0).toFixed(2)}</span></div>` : ""}
        ${lineItem.garnishments > 0 ? `<div class="row"><span>Garnishments</span><span>-$${(lineItem.garnishments || 0).toFixed(2)}</span></div>` : ""}
        ${lineItem.other_deductions > 0 ? `<div class="row"><span>Other Deductions</span><span>-$${(lineItem.other_deductions || 0).toFixed(2)}</span></div>` : ""}
        <div class="row bold"><span>Total Deductions</span><span>-$${(taxes + otherDeductions).toFixed(2)}</span></div>
      </div>

      <div class="section" style="margin-top:24px; padding: 16px; background: #f0fdf4; border-radius: 8px;">
        <div class="row"><span style="font-size:16px">NET PAY</span><span class="net">$${(lineItem.net_pay || 0).toFixed(2)}</span></div>
      </div>
      </body></html>
    `);
    w.document.close();
    w.print();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-lg font-bold text-foreground">Pay Stub</h2>
              <p className="text-sm text-muted-foreground">{lineItem.employee_name}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={printStub}>
                <Printer className="w-3.5 h-3.5" /> Print
              </Button>
            </div>
          </div>

          {/* Period info */}
          <div className="grid grid-cols-2 gap-2 text-xs bg-muted/40 rounded-xl p-3 border border-border/50">
            <div><p className="text-muted-foreground">Pay Period</p><p className="font-medium">{run.pay_period_start} – {run.pay_period_end}</p></div>
            <div><p className="text-muted-foreground">Pay Date</p><p className="font-medium">{run.pay_date || "—"}</p></div>
            <div><p className="text-muted-foreground">Payment</p><p className="font-medium">{lineItem.payment_method || "Direct Deposit"}</p></div>
            <div><p className="text-muted-foreground">Employee ID</p><p className="font-medium">{lineItem.employee_id || "—"}</p></div>
          </div>

          {/* Earnings */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Earnings</p>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between"><span>Regular Pay ({lineItem.regular_hours}h)</span><span>${(lineItem.regular_pay || 0).toFixed(2)}</span></div>
              {lineItem.overtime_hours > 0 && <div className="flex justify-between text-amber-400"><span>Overtime ({lineItem.overtime_hours}h @ 1.5x)</span><span>${(lineItem.overtime_pay || 0).toFixed(2)}</span></div>}
              {lineItem.tips > 0 && <div className="flex justify-between"><span>Tips</span><span>${(lineItem.tips || 0).toFixed(2)}</span></div>}
              {lineItem.pto_hours > 0 && <div className="flex justify-between text-blue-400"><span>PTO ({lineItem.pto_hours}h)</span><span>${((lineItem.pto_hours || 0) * ((lineItem.regular_pay || 0) / (lineItem.regular_hours || 1))).toFixed(2)}</span></div>}
              <div className="flex justify-between font-bold border-t border-border pt-1.5 mt-1"><span>Gross Pay</span><span>${(lineItem.gross_pay || 0).toFixed(2)}</span></div>
            </div>
          </div>

          {/* Deductions */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Taxes & Deductions</p>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-red-400"><span>Federal Income Tax (12%)</span><span>-${(lineItem.tax_federal || 0).toFixed(2)}</span></div>
              <div className="flex justify-between text-red-400"><span>State Income Tax (5%)</span><span>-${(lineItem.tax_state || 0).toFixed(2)}</span></div>
              <div className="flex justify-between text-red-400"><span>FICA (7.65%)</span><span>-${(lineItem.tax_fica || 0).toFixed(2)}</span></div>
              {lineItem.workers_comp > 0 && <div className="flex justify-between text-red-400"><span>Workers' Comp</span><span>-${(lineItem.workers_comp || 0).toFixed(2)}</span></div>}
              {lineItem.garnishments > 0 && <div className="flex justify-between text-red-400"><span>Garnishments</span><span>-${(lineItem.garnishments || 0).toFixed(2)}</span></div>}
              {lineItem.other_deductions > 0 && <div className="flex justify-between text-red-400"><span>Other Deductions</span><span>-${(lineItem.other_deductions || 0).toFixed(2)}</span></div>}
              <div className="flex justify-between font-bold border-t border-border pt-1.5 mt-1 text-red-400"><span>Total Deductions</span><span>-${(taxes + otherDeductions).toFixed(2)}</span></div>
            </div>
          </div>

          {/* Net Pay */}
          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 flex justify-between items-center">
            <span className="font-bold text-foreground">Net Pay</span>
            <span className="text-2xl font-bold text-green-400">${(lineItem.net_pay || 0).toFixed(2)}</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}