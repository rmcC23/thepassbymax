import { DollarSign, TrendingUp, Clock, AlertTriangle, Users, Activity } from "lucide-react";

export default function LaborDashboard({ 
  projectedSales, 
  laborDollars, 
  laborPct, 
  targetLaborPct,
  scheduledHours,
  overtimeCount,
  shiftCount,
  employeeCount,
}) {
  const laborOverTarget = laborPct && targetLaborPct && laborPct > targetLaborPct;
  
  return (
    <div className="bg-card border-b border-border p-4">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        {/* Projected Sales */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <DollarSign className="w-3 h-3" />
            <span>Projected Sales</span>
          </div>
          <p className="text-lg font-bold text-foreground">
            ${projectedSales?.toLocaleString() || "0"}
          </p>
        </div>

        {/* Labor Dollars */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Activity className="w-3 h-3" />
            <span>Labor Dollars</span>
          </div>
          <p className="text-lg font-bold text-foreground">
            ${laborDollars?.toLocaleString() || "0"}
          </p>
        </div>

        {/* Labor % */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <TrendingUp className="w-3 h-3" />
            <span>Labor %</span>
          </div>
          <div className="flex items-center gap-2">
            <p className={`text-lg font-bold ${laborOverTarget ? "text-red-500" : "text-green-500"}`}>
              {laborPct?.toFixed(1) || "0"}%
            </p>
            {targetLaborPct && (
              <span className="text-xs text-muted-foreground">
                (target: {targetLaborPct}%)
              </span>
            )}
          </div>
        </div>

        {/* Scheduled Hours */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="w-3 h-3" />
            <span>Scheduled Hours</span>
          </div>
          <p className="text-lg font-bold text-foreground">
            {scheduledHours?.toFixed(1) || "0"}h
          </p>
        </div>

        {/* Overtime Alerts */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <AlertTriangle className="w-3 h-3" />
            <span>Overtime</span>
          </div>
          <p className={`text-lg font-bold ${overtimeCount > 0 ? "text-amber-500" : "text-green-500"}`}>
            {overtimeCount} {overtimeCount === 1 ? "employee" : "employees"}
          </p>
        </div>

        {/* Shifts */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Users className="w-3 h-3" />
            <span>Shifts</span>
          </div>
          <p className="text-lg font-bold text-foreground">
            {shiftCount}
          </p>
        </div>

        {/* Staff */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Users className="w-3 h-3" />
            <span>Staff</span>
          </div>
          <p className="text-lg font-bold text-foreground">
            {employeeCount}
          </p>
        </div>
      </div>
    </div>
  );
}