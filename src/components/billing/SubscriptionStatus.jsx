import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CheckCircle2, Clock, CreditCard, XCircle, RefreshCw } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { cn } from "@/lib/utils";

const STATUS_CONFIG = {
  active:     { color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30", icon: CheckCircle2, label: "Active" },
  trialing:   { color: "bg-blue-500/10 text-blue-400 border-blue-500/30",         icon: Clock,        label: "Free Trial" },
  past_due:   { color: "bg-amber-500/10 text-amber-400 border-amber-500/30",      icon: AlertTriangle,label: "Past Due" },
  canceled:   { color: "bg-red-500/10 text-red-400 border-red-500/30",            icon: XCircle,      label: "Canceled" },
  incomplete: { color: "bg-amber-500/10 text-amber-400 border-amber-500/30",      icon: AlertTriangle,label: "Incomplete" },
  unpaid:     { color: "bg-red-500/10 text-red-400 border-red-500/30",            icon: XCircle,      label: "Unpaid" },
  paused:     { color: "bg-muted text-muted-foreground border-border",            icon: RefreshCw,    label: "Paused" },
};

export default function SubscriptionStatus({ subscription, onManage, onReactivate, managing }) {
  if (!subscription) return null;

  const cfg = STATUS_CONFIG[subscription.status] || STATUS_CONFIG.active;
  const Icon = cfg.icon;
  const trialDaysLeft = subscription.status === "trialing" && subscription.trial_end
    ? differenceInDays(new Date(subscription.trial_end), new Date())
    : null;
  const periodEnd = subscription.current_period_end
    ? format(new Date(subscription.current_period_end), "MMM d, yyyy")
    : null;
  const cancelAtEnd = subscription.cancel_at_period_end;

  return (
    <div className={cn("rounded-2xl border p-5 space-y-4", cfg.color)}>
      {/* Header row */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <Icon className="w-5 h-5 shrink-0" />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold capitalize">{subscription.plan_name} Plan</span>
              <Badge className={cn("text-[10px] px-2 py-0.5 border", cfg.color)}>{cfg.label}</Badge>
            </div>
            <p className="text-xs opacity-70 mt-0.5 capitalize">
              {subscription.billing_interval}ly billing
              {subscription.payment_method_last4 && ` · ${subscription.payment_method_brand} ····${subscription.payment_method_last4}`}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-bold text-lg">${(subscription.amount_cents / 100).toFixed(0)}</p>
          <p className="text-xs opacity-60">/{subscription.billing_interval}</p>
        </div>
      </div>

      {/* Trial banner */}
      {trialDaysLeft !== null && trialDaysLeft >= 0 && (
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl px-4 py-2.5 flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-400 shrink-0" />
          <p className="text-sm text-blue-400">
            <strong>{trialDaysLeft} day{trialDaysLeft !== 1 ? "s" : ""}</strong> left in your free trial
            {periodEnd && ` — trial ends ${periodEnd}`}
          </p>
        </div>
      )}

      {/* Cancel notice */}
      {cancelAtEnd && periodEnd && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <p className="text-sm text-amber-400">Cancels on {periodEnd}. You'll keep access until then.</p>
          </div>
          <Button size="sm" variant="outline" className="border-amber-500/40 text-amber-400 hover:bg-amber-500/10 shrink-0"
            onClick={onReactivate} disabled={managing}>
            {managing ? "…" : "Undo"}
          </Button>
        </div>
      )}

      {/* Payment failure */}
      {subscription.status === "past_due" && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <p className="text-sm text-red-400">Payment failed. Please update your payment method to keep access.</p>
        </div>
      )}

      {/* Period end */}
      {periodEnd && !cancelAtEnd && subscription.status !== "trialing" && (
        <p className="text-xs opacity-60">
          {subscription.status === "canceled" ? "Access ends" : "Renews"} {periodEnd}
        </p>
      )}

      {/* Actions */}
      <div className="flex gap-2 flex-wrap pt-1">
        <Button size="sm" variant="outline" onClick={() => onManage("portal")} disabled={managing} className="gap-1.5">
          <CreditCard className="w-3.5 h-3.5" /> Manage Billing
        </Button>
        {!cancelAtEnd && subscription.status !== "canceled" && (
          <Button size="sm" variant="ghost" onClick={() => onManage("cancel")} disabled={managing}
            className="text-muted-foreground hover:text-destructive text-xs">
            Cancel subscription
          </Button>
        )}
      </div>
    </div>
  );
}