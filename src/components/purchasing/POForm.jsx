import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";

export default function POForm({ vendors = [], onSave, onCancel }) {
  const [form, setForm] = useState({
    vendor_name: "",
    order_date: format(new Date(), "yyyy-MM-dd"),
    expected_delivery: "",
    notes: "",
    status: "Draft",
  });
  const [lineItems, setLineItems] = useState([
    { item_name: "", unit: "lb", quantity_ordered: "", unit_cost: "", total: 0 }
  ]);
  const [saving, setSaving] = useState(false);

  const updateLine = (i, field, value) => {
    setLineItems(prev => prev.map((l, idx) => {
      if (idx !== i) return l;
      const updated = { ...l, [field]: value };
      if (field === "quantity_ordered" || field === "unit_cost") {
        updated.total = (parseFloat(updated.quantity_ordered) || 0) * (parseFloat(updated.unit_cost) || 0);
      }
      return updated;
    }));
  };

  const addLine = () => setLineItems(prev => [...prev, { item_name: "", unit: "lb", quantity_ordered: "", unit_cost: "", total: 0 }]);
  const removeLine = (i) => setLineItems(prev => prev.filter((_, idx) => idx !== i));

  const subtotal = lineItems.reduce((a, l) => a + (l.total || 0), 0);

  const handleSave = async () => {
    setSaving(true);
    const items = lineItems.filter(l => l.item_name).map(l => ({
      ...l,
      quantity_ordered: parseFloat(l.quantity_ordered) || 0,
      unit_cost: parseFloat(l.unit_cost) || 0,
      total: l.total,
    }));
    const poNumber = `PO-${Date.now().toString().slice(-6)}`;
    await base44.entities.PurchaseOrder.create({
      ...form,
      po_number: poNumber,
      line_items: items,
      subtotal,
      total_amount: subtotal,
    });
    setSaving(false);
    onSave();
  };

  const UNITS = ["lb", "oz", "kg", "g", "L", "ml", "cs", "ea", "dz", "bag", "can", "bottle"];

  return (
    <div className="space-y-5">
      {/* Vendor & Dates */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Vendor *</label>
          {vendors.length > 0 ? (
            <Select value={form.vendor_name} onValueChange={v => setForm(f => ({ ...f, vendor_name: v }))}>
              <SelectTrigger><SelectValue placeholder="Select vendor" /></SelectTrigger>
              <SelectContent>{vendors.map(v => <SelectItem key={v.id} value={v.name}>{v.name}</SelectItem>)}</SelectContent>
            </Select>
          ) : (
            <Input placeholder="Vendor name" value={form.vendor_name} onChange={e => setForm(f => ({ ...f, vendor_name: e.target.value }))} />
          )}
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Order Date</label>
          <Input type="date" value={form.order_date} onChange={e => setForm(f => ({ ...f, order_date: e.target.value }))} />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Expected Delivery</label>
          <Input type="date" value={form.expected_delivery} onChange={e => setForm(f => ({ ...f, expected_delivery: e.target.value }))} />
        </div>
      </div>

      {/* Line Items */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Line Items</label>
          <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" onClick={addLine}><Plus className="w-3 h-3" /> Add Item</Button>
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-[1fr_80px_90px_90px_80px_32px] gap-2 text-xs text-muted-foreground px-1">
            <span>Item</span><span>Unit</span><span>Qty</span><span>Unit Cost</span><span>Total</span><span></span>
          </div>
          {lineItems.map((line, i) => (
            <div key={i} className="grid grid-cols-[1fr_80px_90px_90px_80px_32px] gap-2 items-center">
              <Input placeholder="Item name" value={line.item_name} onChange={e => updateLine(i, "item_name", e.target.value)} className="h-8 text-sm" />
              <Select value={line.unit} onValueChange={v => updateLine(i, "unit", v)}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>{UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
              </Select>
              <Input type="number" placeholder="0" value={line.quantity_ordered} onChange={e => updateLine(i, "quantity_ordered", e.target.value)} className="h-8 text-sm" />
              <Input type="number" placeholder="0.00" value={line.unit_cost} onChange={e => updateLine(i, "unit_cost", e.target.value)} className="h-8 text-sm" />
              <span className="text-sm font-medium text-foreground">${(line.total || 0).toFixed(2)}</span>
              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => removeLine(i)}><Trash2 className="w-3.5 h-3.5" /></Button>
            </div>
          ))}
        </div>
        <div className="flex justify-end mt-3 pt-3 border-t border-border">
          <span className="font-bold text-lg text-foreground">Total: ${subtotal.toFixed(2)}</span>
        </div>
      </div>

      <div>
        <label className="text-xs text-muted-foreground mb-1 block">Notes</label>
        <Input placeholder="Any special instructions..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
      </div>

      <div className="flex gap-2 justify-end">
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button onClick={handleSave} disabled={!form.vendor_name || saving}>{saving ? "Saving..." : "Create PO"}</Button>
      </div>
    </div>
  );
}