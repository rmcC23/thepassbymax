import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Plus, Search, ShoppingCart, Check, Trash2, Edit, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import OrderGuideImportDialog from "../components/orderguide/OrderGuideImportDialog";

const CATEGORIES = ["Produce", "Meat & Poultry", "Seafood", "Dairy", "Dry Goods", "Beverages", "Cleaning", "Paper Goods", "Other"];

const emptyForm = { item_name: "", category: "", supplier: "", unit: "", par_level: "", on_hand: "", order_quantity: "", unit_cost: "", notes: "" };

export default function OrderGuide() {
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [showImport, setShowImport] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const queryClient = useQueryClient();

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["order-guide"],
    queryFn: () => base44.entities.OrderGuide.list("category", 200),
  });

  const createItem = useMutation({
    mutationFn: (data) => base44.entities.OrderGuide.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["order-guide"] }); setShowForm(false); setForm(emptyForm); },
  });

  const updateItem = useMutation({
    mutationFn: ({ id, data }) => base44.entities.OrderGuide.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["order-guide"] }); setEditItem(null); },
  });

  const deleteItem = useMutation({
    mutationFn: (id) => base44.entities.OrderGuide.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["order-guide"] }),
  });

  const toggleOrdered = (item) => updateItem.mutate({ id: item.id, data: { is_ordered: !item.is_ordered } });

  const openEdit = (item) => {
    setForm({ ...emptyForm, ...item, par_level: item.par_level ?? "", on_hand: item.on_hand ?? "", order_quantity: item.order_quantity ?? "", unit_cost: item.unit_cost ?? "" });
    setEditItem(item);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const data = { ...form, par_level: form.par_level ? Number(form.par_level) : undefined, on_hand: form.on_hand ? Number(form.on_hand) : undefined, order_quantity: form.order_quantity ? Number(form.order_quantity) : undefined, unit_cost: form.unit_cost ? Number(form.unit_cost) : undefined };
    editItem ? updateItem.mutate({ id: editItem.id, data }) : createItem.mutate(data);
  };

  const filtered = items.filter(i => !search || i.item_name?.toLowerCase().includes(search.toLowerCase()));
  const categories = [...new Set(filtered.map(i => i.category).filter(Boolean))];
  const totalOrderCost = items.filter(i => i.is_ordered).reduce((sum, i) => sum + ((i.order_quantity || 0) * (i.unit_cost || 0)), 0);
  const orderedCount = items.filter(i => i.is_ordered).length;

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Order Guide</h1>
          <p className="text-muted-foreground text-sm mt-1">{items.length} items · {orderedCount} ordered · Est. ${totalOrderCost.toFixed(2)}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-xl gap-2" onClick={() => setShowImport(true)}>
            <Upload className="w-4 h-4" /> Import
          </Button>
          <Button className="rounded-xl gap-2" onClick={() => { setForm(emptyForm); setShowForm(true); }}>
            <Plus className="w-4 h-4" /> Add Item
          </Button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search items..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 rounded-xl" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-16 text-center">
          <ShoppingCart className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="font-heading font-semibold text-foreground mb-2">No items in your order guide</p>
          <Button className="rounded-xl gap-2 mt-3" onClick={() => { setForm(emptyForm); setShowForm(true); }}><Plus className="w-4 h-4" /> Add First Item</Button>
        </div>
      ) : (
        <div className="space-y-6">
          {(categories.length > 0 ? categories : ["All Items"]).map((cat) => {
            const catItems = categories.length > 0 ? filtered.filter(i => i.category === cat) : filtered;
            if (catItems.length === 0) return null;
            return (
              <div key={cat}>
                <h3 className="font-heading font-semibold text-foreground mb-3">{cat}</h3>
                <div className="bg-card rounded-2xl border border-border overflow-hidden divide-y divide-border">
                  {catItems.map((item) => {
                    const needsOrder = item.par_level && item.on_hand !== undefined && item.on_hand < item.par_level;
                    return (
                      <div key={item.id} className={`flex items-center gap-4 p-4 hover:bg-muted/30 transition-colors ${item.is_ordered ? "opacity-60" : ""}`}>
                        <button onClick={() => toggleOrdered(item)} className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${item.is_ordered ? "bg-green-500 border-green-500" : "border-border hover:border-primary"}`}>
                          {item.is_ordered && <Check className="w-3.5 h-3.5 text-white" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className={`font-medium text-sm ${item.is_ordered ? "line-through text-muted-foreground" : "text-foreground"}`}>{item.item_name}</p>
                            {needsOrder && !item.is_ordered && <Badge variant="destructive" className="text-xs">Reorder</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {item.supplier && `${item.supplier} · `}
                            Par: {item.par_level ?? "—"} {item.unit} · On hand: {item.on_hand ?? "—"} · Order: {item.order_quantity ?? "—"}
                            {item.unit_cost ? ` · $${item.unit_cost}/${item.unit}` : ""}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(item)}><Edit className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => deleteItem.mutate(item.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={showForm || !!editItem} onOpenChange={() => { setShowForm(false); setEditItem(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="font-display text-xl">{editItem ? "Edit Item" : "Add Order Item"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div><Label>Item Name *</Label><Input required value={form.item_name} onChange={(e) => setForm({...form, item_name: e.target.value})} className="rounded-xl" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({...form, category: v})}>
                  <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Supplier</Label><Input value={form.supplier} onChange={(e) => setForm({...form, supplier: e.target.value})} className="rounded-xl" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Unit</Label><Input value={form.unit} onChange={(e) => setForm({...form, unit: e.target.value})} className="rounded-xl" placeholder="case, lb, ea..." /></div>
              <div><Label>Unit Cost ($)</Label><Input type="number" step="0.01" value={form.unit_cost} onChange={(e) => setForm({...form, unit_cost: e.target.value})} className="rounded-xl" /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Par Level</Label><Input type="number" value={form.par_level} onChange={(e) => setForm({...form, par_level: e.target.value})} className="rounded-xl" /></div>
              <div><Label>On Hand</Label><Input type="number" value={form.on_hand} onChange={(e) => setForm({...form, on_hand: e.target.value})} className="rounded-xl" /></div>
              <div><Label>Order Qty</Label><Input type="number" value={form.order_quantity} onChange={(e) => setForm({...form, order_quantity: e.target.value})} className="rounded-xl" /></div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => { setShowForm(false); setEditItem(null); }}>Cancel</Button>
              <Button type="submit" className="rounded-xl">{editItem ? "Update" : "Add Item"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    <OrderGuideImportDialog open={showImport} onClose={() => setShowImport(false)} />
    </div>
  );
}