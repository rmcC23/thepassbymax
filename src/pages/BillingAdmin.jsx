import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreditCard, Users, DollarSign, AlertTriangle, Search, Download, TrendingUp, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import InvoiceList from "@/components/billing/InvoiceList";
import { useRole } from "@/hooks/useRole";

const STATUS_COLORS = {
  active:     "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  trialing:   "bg-blue-500/10 text-blue-400 border-blue-500/30",
  past_due:   "bg-amber-500/10 text-amber-400 border-amber-500/30",
  canceled:   "bg-red-500/10 text-red-400 border-red-500/30",
  incomplete: "bg-amber-500/10 text-amber-400 border-amber-500/30",
};

function KPICard({ label, value, sub, icon: IconComp, color = "text-primary" }) {
  const Icon = IconComp;
  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</p>
        <Icon className={`w-4 h-4 ${color}`} />
      </div>
      <p className="text-3xl font-bold text-foreground">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}

export default function BillingAdmin() {
  const { isAdmin } = useRole();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [selectedSub, setSelectedSub] = useState(null);

  const { data: subscriptions = [], isLoading, refetch } = useQuery({
    queryKey: ["all-subscriptions"],
    queryFn: () => base44.entities.Subscription.list("-created_date", 200),
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ["all-invoices"],
    queryFn: () => base44.entities.BillingInvoice.list("-created_date", 500),
  });

  if (!isAdmin) {
    return (
      <div className="p-12 text-center text-muted-foreground">
        <AlertTriangle className="w-8 h-8 mx-auto mb-3" />
        <p>Admin access required.</p>
      </div>
    );
  }

  // KPIs
  const active = subscriptions.filter(s => s.status === "active");
  const trialing = subscriptions.filter(s => s.status === "trialing");
  const pastDue = subscriptions.filter(s => s.status === "past_due");
  const mrr = active.reduce((sum, s) => {
    const monthly = s.billing_interval === "year" ? (s.amount_cents / 12) : s.amount_cents;
    return sum + monthly;
  }, 0);

  // Filters
  const filtered = subscriptions.filter(s => {
    const matchSearch = !search || s.user_email?.toLowerCase().includes(search.toLowerCase()) || s.user_name?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || s.status === statusFilter;
    const matchPlan = planFilter === "all" || s.plan_name === planFilter;
    return matchSearch && matchStatus && matchPlan;
  });

  const subInvoices = selectedSub ? invoices.filter(i => i.user_id === selectedSub.user_id) : [];

  return (
    <div className="min-h-screen bg-background px-4 md:px-8 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Billing Admin</h1>
          <p className="text-muted-foreground mt-1">Subscription management and revenue overview</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
          <RefreshCw className="w-4 h-4" /> Refresh
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard label="MRR" value={`$${(mrr / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}`} sub="Monthly recurring revenue" icon={DollarSign} color="text-emerald-400" />
        <KPICard label="Active" value={active.length} sub={`${trialing.length} trialing`} icon={Users} color="text-primary" />
        <KPICard label="Past Due" value={pastDue.length} sub="Needs attention" icon={AlertTriangle} color="text-amber-400" />
        <KPICard label="Total Invoices" value={invoices.filter(i => i.status === "paid").length} sub={`$${(invoices.filter(i => i.status === "paid").reduce((s, i) => s + (i.total_cents || 0), 0) / 100).toLocaleString()} collected`} icon={CreditCard} color="text-blue-400" />
      </div>

      <Tabs defaultValue="subscribers">
        <TabsList>
          <TabsTrigger value="subscribers">Subscribers</TabsTrigger>
          <TabsTrigger value="invoices">All Invoices</TabsTrigger>
        </TabsList>

        <TabsContent value="subscribers" className="mt-4 space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search by email or name…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="trialing">Trialing</SelectItem>
                <SelectItem value="past_due">Past Due</SelectItem>
                <SelectItem value="canceled">Canceled</SelectItem>
              </SelectContent>
            </Select>
            <Select value={planFilter} onValueChange={setPlanFilter}>
              <SelectTrigger className="w-36"><SelectValue placeholder="Plan" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All plans</SelectItem>
                <SelectItem value="starter">Starter</SelectItem>
                <SelectItem value="professional">Professional</SelectItem>
                <SelectItem value="enterprise">Enterprise</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          <div className="border border-border rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">User</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Plan</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Amount</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Renewal</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {isLoading ? (
                    <tr><td colSpan={6} className="text-center py-10 text-muted-foreground">Loading…</td></tr>
                  ) : filtered.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-10 text-muted-foreground">No subscribers found</td></tr>
                  ) : filtered.map(sub => (
                    <tr key={sub.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium truncate max-w-40">{sub.user_name || "—"}</p>
                        <p className="text-xs text-muted-foreground truncate max-w-40">{sub.user_email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="capitalize font-medium">{sub.plan_name}</span>
                        <span className="text-xs text-muted-foreground ml-1">/ {sub.billing_interval}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={`text-[10px] px-2 border capitalize ${STATUS_COLORS[sub.status] || ""}`}>
                          {sub.status}
                        </Badge>
                        {sub.cancel_at_period_end && <span className="text-xs text-amber-400 ml-1">(canceling)</span>}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        ${(sub.amount_cents / 100).toFixed(0)}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {sub.current_period_end ? format(new Date(sub.current_period_end), "MMM d, yyyy") : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Button size="sm" variant="ghost" className="text-xs" onClick={() => setSelectedSub(sub === selectedSub ? null : sub)}>
                          {selectedSub?.id === sub.id ? "Hide" : "Invoices"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Expanded invoices for selected sub */}
          {selectedSub && (
            <div className="border border-border rounded-2xl p-5">
              <h3 className="text-sm font-semibold mb-3">
                Invoices for {selectedSub.user_name || selectedSub.user_email}
              </h3>
              <InvoiceList invoices={subInvoices} />
            </div>
          )}
        </TabsContent>

        <TabsContent value="invoices" className="mt-4">
          <InvoiceList invoices={invoices} />
        </TabsContent>
      </Tabs>
    </div>
  );
}