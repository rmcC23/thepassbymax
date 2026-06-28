import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Plus, ShoppingCart, CheckCircle2, Clock, XCircle, Truck, FileText, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import POForm from "@/components/purchasing/POForm";
import PODetail from "@/components/purchasing/PODetail";

const STATUS_CONFIG = {
  Draft:     { color: "bg-muted text-muted-foreground", icon: FileText },
  Sent:      { color: "bg-blue-500/20 text-blue-400", icon: Clock },
  Received:  { color: "bg-green-500/20 text-green-400", icon: CheckCircle2 },
  Partial:   { color: "bg-amber-500/20 text-amber-400", icon: Truck },
  Cancelled: { color: "bg-destructive/20 text-destructive", icon: XCircle },
};

export default function PurchaseOrders() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [selectedPO, setSelectedPO] = useState(null);
  const [filterStatus, setFilterStatus] = useState("All");

  const { data: pos = [], isLoading } = useQuery({
    queryKey: ["purchase-orders"],
    queryFn: () => base44.entities.PurchaseOrder.list("-order_date"),
  });

  const { data: vendors = [] } = useQuery({
    queryKey: ["vendors"],
    queryFn: () => base44.entities.Vendor.list("name"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.PurchaseOrder.delete(id),
    onSuccess: () => qc.invalidateQueries(["purchase-orders"]),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PurchaseOrder.update(id, data),
    onSuccess: () => qc.invalidateQueries(["purchase-orders"]),
  });

  const filtered = filterStatus === "All" ? pos : pos.filter(p => p.status === filterStatus);

  const stats = {
    draft: pos.filter(p => p.status === "Draft").length,
    sent: pos.filter(p => p.status === "Sent").length,
    pending: pos.filter(p => ["Draft", "Sent", "Partial"].includes(p.status)).reduce((s, p) => s + (p.total_amount || 0), 0),
  };

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Purchase Orders</h1>
          <p className="text-muted-foreground mt-1">Create, send, and track vendor orders</p>
        </div>
        <Button className="gap-2" onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4" /> New PO
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Drafts", value: stats.draft, icon: FileText, color: "text-muted-foreground" },
          { label: "Awaiting Delivery", value: stats.sent, icon: Truck, color: "text-blue-400" },
          { label: "Pending $ Value", value: `$${stats.pending.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: ShoppingCart, color: "text-primary" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="border-border">
            <CardContent className="py-4 flex items-center gap-3">
              <Icon className={`w-5 h-5 shrink-0 ${color}`} />
              <div>
                <p className="font-bold text-lg text-foreground">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {["All", "Draft", "Sent", "Partial", "Received", "Cancelled"].map(s => (
          <Button key={s} size="sm" variant={filterStatus === s ? "default" : "outline"} onClick={() => setFilterStatus(s)}>
            {s}
          </Button>
        ))}
      </div>

      {/* PO List */}
      <div className="space-y-3">
        {isLoading ? (
          <p className="text-muted-foreground text-sm">Loading...</p>
        ) : filtered.length === 0 ? (
          <Card className="border-border">
            <CardContent className="py-16 text-center text-muted-foreground">
              <ShoppingCart className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No purchase orders found.</p>
              <Button className="mt-4 gap-2" onClick={() => setShowForm(true)}><Plus className="w-4 h-4" /> Create First PO</Button>
            </CardContent>
          </Card>
        ) : (
          filtered.map(po => {
            const cfg = STATUS_CONFIG[po.status] || STATUS_CONFIG.Draft;
            const Icon = cfg.icon;
            return (
              <Card
                key={po.id}
                className="border-border cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => setSelectedPO(po)}
              >
                <CardContent className="py-4 flex flex-wrap items-center gap-4 justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <ShoppingCart className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{po.vendor_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {po.po_number ? `#${po.po_number} · ` : ""}{po.order_date ? format(new Date(po.order_date), "MMM d, yyyy") : ""}
                        {po.expected_delivery ? ` · Delivery: ${format(new Date(po.expected_delivery), "MMM d")}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-bold text-foreground">${(po.total_amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
                    <Badge className={cfg.color}>
                      <Icon className="w-3 h-3 mr-1" />{po.status}
                    </Badge>
                    <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                      {po.status === "Draft" && (
                        <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => updateMutation.mutate({ id: po.id, data: { status: "Sent" } })}>
                          Mark Sent
                        </Button>
                      )}
                      {po.status === "Sent" && (
                        <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => updateMutation.mutate({ id: po.id, data: { status: "Received", received_date: format(new Date(), "yyyy-MM-dd") } })}>
                          Mark Received
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => deleteMutation.mutate(po.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* New PO Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">New Purchase Order</DialogTitle>
          </DialogHeader>
          <POForm vendors={vendors} onSave={() => { qc.invalidateQueries(["purchase-orders"]); setShowForm(false); }} onCancel={() => setShowForm(false)} />
        </DialogContent>
      </Dialog>

      {/* PO Detail Dialog */}
      <Dialog open={!!selectedPO} onOpenChange={() => setSelectedPO(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">Purchase Order — {selectedPO?.vendor_name}</DialogTitle>
          </DialogHeader>
          {selectedPO && <PODetail po={selectedPO} onUpdate={(data) => { updateMutation.mutate({ id: selectedPO.id, data }); setSelectedPO(null); }} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}