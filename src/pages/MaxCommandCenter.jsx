import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import {
  Sparkles, Mic, Bell, Target, Zap, Calendar,
  TrendingUp, AlertTriangle, CheckCircle, Clock,
  ArrowRight, Package, Users, DollarSign, ClipboardList
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAvatarById } from "@/lib/avatarRegistry";
import { speakWithMax } from "@/lib/maxVoiceEngine";

const S = { fontFamily: "Inter, sans-serif" };

function Card({ children, className = "", style = {} }) {
  return (
    <div className={`rounded-xl ${className}`}
      style={{
        background: "rgba(8,21,47,0.6)",
        backdropFilter: "blur(12px)",
        border: "1px solid rgba(56,189,248,0.12)",
        boxShadow: "0 2px 12px rgba(0,0,0,0.2)",
        ...style,
      }}>
      {children}
    </div>
  );
}

function QuickAction({ icon: Icon, label, path, color, onClick }) {
  return (
    <Link to={path} onClick={onClick}
      className="flex flex-col items-center gap-2 p-3 rounded-xl transition-all hover:scale-105"
      style={{
        background: `${color}08`,
        border: `1px solid ${color}20`,
      }}>
      <Icon className="w-5 h-5" style={{ color }} />
      <span className="text-[10px] font-medium" style={{ color: "#E2F0FF", ...S }}>{label}</span>
    </Link>
  );
}

function PriorityItem({ urgency, text, sub, icon: Icon, color }) {
  return (
    <div className="flex items-start gap-2.5 py-2">
      <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: `${color}10` }}>
        <Icon className="w-3.5 h-3.5" style={{ color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-medium truncate" style={{ color: "#E2F0FF", ...S }}>{text}</p>
        <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.45)", ...S }}>{sub}</p>
      </div>
      {urgency === "high" && <span className="w-2 h-2 rounded-full" style={{ background: "#FF4D7A", boxShadow: "0 0 6px #FF4D7A" }} />}
    </div>
  );
}

export default function MaxCommandCenter() {
  const [avatarId, setAvatarId] = useState(() => localStorage.getItem("maxAvatar") || "enterprise");
  const todayStr = format(new Date(), "yyyy-MM-dd");

  const { data: todaySchedules = [] } = useQuery({
    queryKey: ["schedules-today-cc"],
    queryFn: () => base44.entities.ScheduleShift.filter({ date: todayStr }),
  });
  const { data: lowStock = [] } = useQuery({
    queryKey: ["low-stock-cc"],
    queryFn: () => base44.entities.Ingredient.filter({ in_stock: false }),
  });
  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks-cc"],
    queryFn: () => base44.entities.DailyChecklist.filter({ date: todayStr }),
  });
  const { data: shiftSwaps = [] } = useQuery({
    queryKey: ["shift-swaps-cc"],
    queryFn: () => base44.entities.ShiftSwapRequest.filter({ status: "pending" }),
  });
  const { data: purchaseOrders = [] } = useQuery({
    queryKey: ["po-cc"],
    queryFn: () => base44.entities.PurchaseOrder.filter({ status: "pending" }),
  });
  const { data: timeOff = [] } = useQuery({
    queryKey: ["time-off-cc"],
    queryFn: () => base44.entities.TimeOffRequest.filter({ status: "pending" }),
  });
  const { data: recentSales = [] } = useQuery({
    queryKey: ["recent-sales-cc"],
    queryFn: () => base44.entities.ActualSales.list("-date", 7),
  });

  const av = getAvatarById(avatarId);
  const clocked = todaySchedules.filter(s => ["confirmed", "completed"].includes(s.status)).length;
  const total = todaySchedules.length;
  const weekLaborCost = todaySchedules.reduce((s, sh) => s + (sh.labor_cost || 0), 0);
  const weekRevenue = recentSales.slice(0, 7).reduce((s, r) => s + (r.total_sales || 0), 0);
  const liveLaborPct = weekRevenue > 0 ? ((weekLaborCost / weekRevenue) * 100).toFixed(1) : null;

  const priorities = [];
  if (liveLaborPct && parseFloat(liveLaborPct) > 30) {
    priorities.push({ urgency: "high", text: "Labor is over target", sub: `Currently at ${liveLaborPct}% of revenue`, icon: TrendingUp, color: "#FF4D7A" });
  }
  if (timeOff.length > 0) {
    priorities.push({ urgency: "normal", text: `${timeOff.length} time-off request${timeOff.length > 1 ? "s" : ""} pending`, sub: "Review and approve", icon: Calendar, color: "#A78BFA" });
  }
  if (lowStock.length > 0) {
    priorities.push({ urgency: "high", text: `${lowStock.length} items below par`, sub: "Chicken breast and more", icon: Package, color: "#FACC15" });
  }
  if (shiftSwaps.length > 0) {
    priorities.push({ urgency: "normal", text: `${shiftSwaps.length} shift swap${shiftSwaps.length > 1 ? "s" : ""} awaiting review`, sub: "Action needed", icon: Clock, color: "#38BDF8" });
  }

  const handleAskMax = () => {
    const greeting = "Hi! I'm Max. What would you like to tackle today?";
    speakWithMax(greeting, {
      voiceId: localStorage.getItem("maxVoice") || "el_adam",
      emotion: "friendly",
    });
  };

  return (
    <div className="min-h-screen p-4 md:p-6 space-y-4" style={{ ...S }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#00E5FF", textShadow: "0 0 20px rgba(0,229,255,0.4)", ...S }}>MAX COMMAND CENTER</h1>
          <p className="text-xs" style={{ color: "rgba(148,185,230,0.45)", ...S }}>Your AI-powered operations hub</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: "#4ADE80", boxShadow: "0 0 8px #4ADE80" }} />
          <span className="text-[9px] tracking-[0.25em] uppercase font-semibold" style={{ color: "#4ADE80", ...S }}>ALL SYSTEMS OPERATIONAL</span>
        </div>
      </div>

      {/* Quick Actions */}
      <Card className="p-4">
        <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
          <QuickAction icon={Sparkles} label="Ask Max" path="/ai-assistant" color="#00E5FF" onClick={handleAskMax} />
          <QuickAction icon={Mic} label="Voice" path="/voice-assistant" color="#38BDF8" />
          <QuickAction icon={Bell} label="Alerts" path="/notifications" color="#FACC15" />
          <QuickAction icon={Target} label="Priorities" path="#today" color="#FF4D7A" />
          <QuickAction icon={Zap} label="Actions" path="#recommended" color="#A78BFA" />
          <QuickAction icon={Calendar} label="Briefing" path="#briefing" color="#4ADE80" />
        </div>
      </Card>

      {/* Today's Priorities */}
      <Card id="today" className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Target className="w-4 h-4" style={{ color: "#FF4D7A" }} />
          <h2 className="text-sm font-semibold" style={{ color: "#E2F0FF", ...S }}>Today's Priorities</h2>
        </div>
        <div className="space-y-1">
          {priorities.length > 0 ? priorities.map((p, i) => (
            <PriorityItem key={i} {...p} />
          )) : (
            <p className="text-[11px] py-3 text-center" style={{ color: "rgba(148,185,230,0.4)", ...S }}>
              <CheckCircle className="w-3 h-3 inline mr-1" style={{ color: "#4ADE80" }} />
              All clear — no urgent priorities
            </p>
          )}
        </div>
      </Card>

      {/* Recommended Actions */}
      <Card id="recommended" className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-4 h-4" style={{ color: "#A78BFA" }} />
          <h2 className="text-sm font-semibold" style={{ color: "#E2F0FF", ...S }}>Recommended Actions</h2>
        </div>
        <div className="space-y-2">
          {clocked < total && (
            <Link to="/scheduling" className="flex items-center justify-between p-2.5 rounded-lg hover:bg-white/[0.03] transition-colors"
              style={{ border: "1px solid rgba(56,189,248,0.1)" }}>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" style={{ color: "#38BDF8" }} />
                <span className="text-[11px]" style={{ color: "#E2F0FF", ...S }}>
                  {total - clocked} staff members haven't clocked in
                </span>
              </div>
              <ArrowRight className="w-3 h-3" style={{ color: "rgba(148,185,230,0.4)" }} />
            </Link>
          )}
          {lowStock.length > 0 && (
            <Link to="/order-guide" className="flex items-center justify-between p-2.5 rounded-lg hover:bg-white/[0.03] transition-colors"
              style={{ border: "1px solid rgba(56,189,248,0.1)" }}>
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4" style={{ color: "#FACC15" }} />
                <span className="text-[11px]" style={{ color: "#E2F0FF", ...S }}>
                  Review order guide for {lowStock.length} low-stock items
                </span>
              </div>
              <ArrowRight className="w-3 h-3" style={{ color: "rgba(148,185,230,0.4)" }} />
            </Link>
          )}
          {tasks.filter(t => !t.is_completed).length > 0 && (
            <Link to="/tasks-checklists" className="flex items-center justify-between p-2.5 rounded-lg hover:bg-white/[0.03] transition-colors"
              style={{ border: "1px solid rgba(56,189,248,0.1)" }}>
              <div className="flex items-center gap-2">
                <ClipboardList className="w-4 h-4" style={{ color: "#4ADE80" }} />
                <span className="text-[11px]" style={{ color: "#E2F0FF", ...S }}>
                  {tasks.filter(t => !t.is_completed).length} tasks remaining today
                </span>
              </div>
              <ArrowRight className="w-3 h-3" style={{ color: "rgba(148,185,230,0.4)" }} />
            </Link>
          )}
          {priorities.length === 0 && clocked === total && lowStock.length === 0 && (
            <p className="text-[11px] py-3 text-center" style={{ color: "rgba(148,185,230,0.4)", ...S }}>
              Everything's on track — great job!
            </p>
          )}
        </div>
      </Card>

      {/* Live Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="w-3.5 h-3.5" style={{ color: "#4ADE80" }} />
            <span className="text-[9px] uppercase tracking-wide" style={{ color: "rgba(148,185,230,0.45)", ...S }}>Labor Cost</span>
          </div>
          <p className="text-lg font-bold" style={{ color: liveLaborPct && parseFloat(liveLaborPct) > 30 ? "#FF4D7A" : "#4ADE80", ...S }}>
            {liveLaborPct ? `${liveLaborPct}%` : "—"}
          </p>
        </Card>
        <Card className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-3.5 h-3.5" style={{ color: "#38BDF8" }} />
            <span className="text-[9px] uppercase tracking-wide" style={{ color: "rgba(148,185,230,0.45)", ...S }}>Staff Today</span>
          </div>
          <p className="text-lg font-bold" style={{ color: "#E2F0FF", ...S }}>{clocked}/{total}</p>
        </Card>
        <Card className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <Package className="w-3.5 h-3.5" style={{ color: "#FACC15" }} />
            <span className="text-[9px] uppercase tracking-wide" style={{ color: "rgba(148,185,230,0.45)", ...S }}>Low Stock</span>
          </div>
          <p className="text-lg font-bold" style={{ color: lowStock.length > 0 ? "#FF4D7A" : "#4ADE80", ...S }}>{lowStock.length}</p>
        </Card>
        <Card className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <ClipboardList className="w-3.5 h-3.5" style={{ color: "#A78BFA" }} />
            <span className="text-[9px] uppercase tracking-wide" style={{ color: "rgba(148,185,230,0.45)", ...S }}>Pending</span>
          </div>
          <p className="text-lg font-bold" style={{ color: "#E2F0FF", ...S }}>
            {shiftSwaps.length + timeOff.length + purchaseOrders.length}
          </p>
        </Card>
      </div>
    </div>
  );
}