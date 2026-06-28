import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Wine, 
  BarChart2, 
  DollarSign, 
  MessageSquare, 
  Users, 
  TrendingUp, 
  Newspaper,
  Package,
  Target,
  Trash2,
  Star,
  CheckCircle2,
  PlusCircle,
  CalendarDays
} from "lucide-react";
import { useDashboardWidgets } from "../hooks/useDashboardWidgets";
import FoodCostTrackerWidget from "../components/widgets/FoodCostTrackerWidget";
import LiquorCostTrackerWidget from "../components/widgets/LiquorCostTrackerWidget";
import LaborCostTrackerWidget from "../components/widgets/LaborCostTrackerWidget";
import TPPTodayWidget from "../components/widgets/TPPTodayWidget";

const WIDGET_CATALOG = [
  {
    key: "foodCostTracker",
    title: "Food Cost Tracker",
    description: "Track monthly food cost percentage against sales",
    icon: BarChart2,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
    component: FoodCostTrackerWidget,
  },
  {
    key: "liquorCostTracker",
    title: "Liquor Cost Tracker",
    description: "Monitor liquor cost percentage and identify inefficiencies",
    icon: Wine,
    color: "text-amber-500",
    bg: "bg-amber-500/10",
    component: LiquorCostTrackerWidget,
  },
  {
    key: "laborCostTracker",
    title: "Labor Cost Tracker",
    description: "Track labor costs and hours worked vs sales",
    icon: DollarSign,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
    component: LaborCostTrackerWidget,
  },
  {
    key: "messageBoard",
    title: "Message Board",
    description: "Team announcements and important updates",
    icon: MessageSquare,
    color: "text-purple-500",
    bg: "bg-purple-500/10",
    component: null,
  },
  {
    key: "whosOnToday",
    title: "Who's On Today",
    description: "See which staff members are scheduled today",
    icon: Users,
    color: "text-pink-500",
    bg: "bg-pink-500/10",
    component: null,
  },
  {
    key: "monthlyCostSnapshot",
    title: "Monthly Cost Snapshot",
    description: "Quick overview of all major costs for the month",
    icon: TrendingUp,
    color: "text-cyan-500",
    bg: "bg-cyan-500/10",
    component: null,
  },
  {
    key: "newsReel",
    title: "News Reel",
    description: "Latest food industry news and market trends",
    icon: Newspaper,
    color: "text-orange-500",
    bg: "bg-orange-500/10",
    component: null,
  },
  {
    key: "inventoryValue",
    title: "Inventory Value",
    description: "Current inventory valuation and turnover",
    icon: Package,
    color: "text-green-500",
    bg: "bg-green-500/10",
    component: null,
  },
  {
    key: "budgetVsActual",
    title: "Budget vs Actual",
    description: "Compare budgeted costs against actual spending",
    icon: Target,
    color: "text-red-500",
    bg: "bg-red-500/10",
    component: null,
  },
  {
    key: "wasteCostTracker",
    title: "Waste Cost Tracker",
    description: "Track food waste and associated costs",
    icon: Trash2,
    color: "text-yellow-500",
    bg: "bg-yellow-500/10",
    component: null,
  },
  {
    key: "topSellingItems",
    title: "Top Selling Items",
    description: "Your best performing menu items by revenue",
    icon: Star,
    color: "text-indigo-500",
    bg: "bg-indigo-500/10",
    component: null,
  },
  {
    key: "tppToday",
    title: "TPP Today's Events",
    description: "Shows today's banquet and event bookings from Total Party Planner",
    icon: CalendarDays,
    color: "text-primary",
    bg: "bg-primary/10",
    component: TPPTodayWidget,
  },
];

export default function Widgets() {
  const { widgets, updateWidget, getEnabledWidgets } = useDashboardWidgets();
  const enabledWidgets = getEnabledWidgets();
  const [previewWidget, setPreviewWidget] = useState(null);

  const isEnabled = (key) => widgets[key]?.enabled ?? false;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground mb-2">Widget Library</h1>
        <p className="text-muted-foreground">
          Browse available widgets and add them to your homepage dashboard
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {WIDGET_CATALOG.map((widget) => {
          const Icon = widget.icon;
          const enabled = isEnabled(widget.key);
          const WidgetComponent = widget.component;

          return (
            <Card key={widget.key} className="border-border bg-card hover:shadow-lg transition-all duration-300">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className={`w-12 h-12 rounded-xl ${widget.bg} flex items-center justify-center`}>
                    <Icon className={`w-6 h-6 ${widget.color}`} />
                  </div>
                  {enabled && (
                    <Badge className="bg-primary text-primary-foreground">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Active
                    </Badge>
                  )}
                </div>
                <CardTitle className="mt-4 font-display">{widget.title}</CardTitle>
                <CardDescription className="text-sm">
                  {widget.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {WidgetComponent && enabled && (
                  <div className="p-3 bg-muted/50 rounded-lg border border-border">
                    <WidgetComponent />
                  </div>
                )}
                <Button
                  onClick={() => updateWidget(widget.key, !enabled)}
                  variant={enabled ? "outline" : "default"}
                  className="w-full rounded-xl"
                >
                  {enabled ? (
                    <>
                      <PlusCircle className="w-4 h-4 mr-2 rotate-45" />
                      Remove from Dashboard
                    </>
                  ) : (
                    <>
                      <PlusCircle className="w-4 h-4 mr-2" />
                      Add to Dashboard
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {enabledWidgets.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-foreground">
            Your Active Widgets ({enabledWidgets.length})
          </h2>
          <p className="text-sm text-muted-foreground">
            These widgets are currently displayed on your homepage
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {enabledWidgets.map((w) => {
              const catalogItem = WIDGET_CATALOG.find(c => c.key === w.key);
              const Icon = catalogItem?.icon || BarChart2;
              return (
                <Card key={w.key} className="border-border bg-card">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg ${catalogItem?.bg || "bg-muted"} flex items-center justify-center`}>
                        <Icon className={`w-5 h-5 ${catalogItem?.color || "text-muted-foreground"}`} />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-medium">{w.label}</CardTitle>
                        <p className="text-xs text-muted-foreground">Enabled on homepage</p>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}