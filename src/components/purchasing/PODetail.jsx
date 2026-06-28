import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const STATUS_COLORS = {
  Draft: "bg-muted text-muted-foreground",
  Sent: "bg-blue-500/20 text-blue-400",
  Received: "bg-green-500/20 text-green-400",
  Partial: "bg-amber-500/20 text-amber-400",
  Cancelled: "bg-destructive/20 text-destructive",
};

export default function PODetail({ po, onUpdate }) {
  return (
    <div className="space-y-5">
      {/* Meta */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        {[
          { label: "PO Number", value: po.po_number || "—" },
          { label: "Order Date", value: po.order_date ? format(new Date(po.order_date), "MMM d, yyyy") : "—" },
          { label: "Expected Delivery", value: po.expected_delivery ? format(new Date(po.expected_delivery), "MMM d, yyyy") : "—" },
          { label: "Status", value: <Badge className={STATUS_COLORS[po.status]}>{po.status}</Badge> },
        ].map(({ label, value }) => (
          <div key={label}>
            <p className="text-xs text-muted-foreground mb-1">{label}</p>
            <p className="font-medium text-foreground">{value}</p>
          </div>
        ))}
      </div>

      {/* Line items */}
      {po.line_items?.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Line Items</p>
          <div className="border border-border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted">
                <tr>
                  {["Item", "Unit", "Qty Ordered", "Qty Received", "Unit Cost", "Total"].map(h => (
                    <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {po.line_items.map((l, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="px-3 py-2 font-medium">{l.item_name}</td>
                    <td className="px-3 py-2 text-muted-foreground">{l.unit}</td>
                    <td className="px-3 py-2">{l.quantity_ordered}</td>
                    <td className="px-3 py-2">{l.quantity_received ?? "—"}</td>
                    <td className="px-3 py-2">${(l.unit_cost || 0).toFixed(2)}</td>
                    <td className="px-3 py-2 font-semibold">${(l.total || 0).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end mt-2">
            <p className="font-bold text-lg">Total: ${(po.total_amount || 0).toFixed(2)}</p>
          </div>
        </div>
      )}

      {po.notes && (
        <div className="bg-muted rounded-xl p-3 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Notes: </span>{po.notes}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 flex-wrap border-t border-border pt-4">
        {po.status === "Draft" && <Button onClick={() => onUpdate({ status: "Sent" })}>Mark as Sent</Button>}
        {po.status === "Sent" && <Button onClick={() => onUpdate({ status: "Received", received_date: format(new Date(), "yyyy-MM-dd") })}>Mark as Received</Button>}
        {po.status === "Sent" && <Button variant="outline" onClick={() => onUpdate({ status: "Partial" })}>Mark Partial</Button>}
        {["Draft", "Sent"].includes(po.status) && <Button variant="outline" className="text-destructive" onClick={() => onUpdate({ status: "Cancelled" })}>Cancel PO</Button>}
      </div>
    </div>
  );
}