import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Send, AlertCircle, CheckCircle2, FileText, TrendingUp, DollarSign } from "lucide-react";

export default function QuickBooksPanel() {
  const [syncing, setSyncing] = useState(null);
  const [results, setResults] = useState({});

  const { data: invoices = [] } = useQuery({
    queryKey: ["invoices-qb"],
    queryFn: () => base44.entities.Invoice.list("-created_date", 20),
  });

  const { data: sales = [] } = useQuery({
    queryKey: ["sales-qb"],
    queryFn: () => base44.entities.DailySales.list("-date", 30),
  });

  const handleSync = async (type) => {
    setSyncing(type);
    setResults(prev => ({ ...prev, [type]: null }));
    try {
      const res = await base44.functions.invoke("syncQuickBooks", { type });
      setResults(prev => ({ ...prev, [type]: { success: true, message: res.data?.message || "Sync complete" } }));
    } catch (e) {
      setResults(prev => ({ ...prev, [type]: { success: false, message: e.message || "Sync failed — check your QuickBooks credentials." } }));
    } finally {
      setSyncing(null);
    }
  };

  const syncActions = [
    {
      id: "invoices",
      title: "Push Invoices to QuickBooks",
      description: `${invoices.length} invoices ready to sync`,
      icon: FileText,
      color: "text-blue-400",
    },
    {
      id: "sales",
      title: "Push Daily Sales",
      description: `${sales.length} daily sales records`,
      icon: TrendingUp,
      color: "text-green-400",
    },
    {
      id: "expenses",
      title: "Pull Expenses from QuickBooks",
      description: "Import vendor bills & expenses",
      icon: DollarSign,
      color: "text-yellow-400",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Intuit_QuickBooks_logo.png/320px-Intuit_QuickBooks_logo.png" alt="QuickBooks" className="w-7 h-7 object-contain" onError={(e) => e.target.style.display='none'} />
              </div>
              <div>
                <p className="font-semibold text-foreground">QuickBooks Online</p>
                <p className="text-xs text-muted-foreground">Accounting & expense sync</p>
              </div>
            </div>
            <Badge variant="outline" className="text-yellow-500 border-yellow-500/30 bg-yellow-500/10">
              Credentials Required
            </Badge>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-sm text-yellow-400 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>Add your <strong>QUICKBOOKS_CLIENT_ID</strong> and <strong>QUICKBOOKS_CLIENT_SECRET</strong> in Settings → Environment Variables to enable live sync.</span>
          </div>
        </CardContent>
      </Card>

      {/* Sync Actions */}
      <div className="grid md:grid-cols-3 gap-4">
        {syncActions.map((action) => {
          const Icon = action.icon;
          const result = results[action.id];
          return (
            <Card key={action.id}>
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center">
                    <Icon className={`w-5 h-5 ${action.color}`} />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-foreground">{action.title}</p>
                    <p className="text-xs text-muted-foreground">{action.description}</p>
                  </div>
                </div>

                {result && (
                  <div className={`text-xs p-2 rounded-lg flex items-center gap-2 ${result.success ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                    {result.success ? <CheckCircle2 className="w-3 h-3 shrink-0" /> : <AlertCircle className="w-3 h-3 shrink-0" />}
                    {result.message}
                  </div>
                )}

                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  disabled={syncing === action.id}
                  onClick={() => handleSync(action.id)}
                >
                  {syncing === action.id ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : (
                    <Send className="w-3 h-3" />
                  )}
                  {syncing === action.id ? "Syncing..." : "Sync Now"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recent Invoices Preview */}
      {invoices.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Recent Invoices (Ready to Push)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {invoices.slice(0, 5).map((inv) => (
                <div key={inv.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div>
                    <p className="text-sm font-medium text-foreground">{inv.vendor_name || inv.invoice_number || "Invoice"}</p>
                    <p className="text-xs text-muted-foreground">{inv.date || inv.created_date?.slice(0, 10)}</p>
                  </div>
                  <span className="text-sm font-semibold text-foreground">${(inv.total_amount || 0).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}