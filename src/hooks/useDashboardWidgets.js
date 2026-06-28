import { useState, useEffect } from "react";

export const DEFAULT_WIDGET_ORDER = [
  { key: "messageBoard",        label: "Message Board",         enabled: true  },
  { key: "whosOnToday",         label: "Who's On Today",        enabled: true  },
  { key: "newsReel",            label: "News Reel",             enabled: true  },
  { key: "dailySales",          label: "Daily Sales",           enabled: false },
  { key: "foodCostTracker",     label: "Food Cost Tracker",     enabled: false },
  { key: "liquorCostTracker",   label: "Liquor Cost Tracker",   enabled: false },
  { key: "laborCostTracker",    label: "Labor Cost Tracker",    enabled: false },
  { key: "monthlyCostSnapshot", label: "Monthly Cost Snapshot", enabled: false },
  { key: "tppToday",            label: "TPP Today's Events",    enabled: true  },
  { key: "clockIn",             label: "Clock In / Out",         enabled: true  },
  { key: "quickSchedule",       label: "Quick Schedule",          enabled: true  },
];

const STORAGE_KEY = "dashboardWidgetsV2";

function mergeWithDefaults(saved) {
  // Keep saved order/state, but ensure any new defaults are appended
  const savedKeys = saved.map(w => w.key);
  const missing = DEFAULT_WIDGET_ORDER.filter(w => !savedKeys.includes(w.key));
  return [...saved, ...missing];
}

export function useDashboardWidgets() {
  const [widgetList, setWidgetList] = useState(DEFAULT_WIDGET_ORDER);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        setWidgetList(mergeWithDefaults(parsed));
        return;
      } catch (e) {
        // ignore, fall through to legacy migration
      }
    }

    // Migrate from old format (v1)
    const legacy = localStorage.getItem("dashboardWidgets");
    if (legacy) {
      try {
        const parsed = JSON.parse(legacy);
        const migrated = DEFAULT_WIDGET_ORDER.map(w => ({
          ...w,
          enabled: parsed[w.key]?.enabled ?? w.enabled,
        }));
        setWidgetList(migrated);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      } catch (e) {
        // ignore
      }
    }
  }, []);

  const save = (list) => {
    setWidgetList(list);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  };

  const updateWidget = (key, enabled) => {
    const updated = widgetList.map(w => w.key === key ? { ...w, enabled } : w);
    save(updated);
  };

  const reorderWidgets = (newList) => {
    save(newList);
  };

  const resetToDefaults = () => {
    save(DEFAULT_WIDGET_ORDER);
  };

  const getEnabledWidgets = () => widgetList.filter(w => w.enabled);

  // For backward compat with WidgetCustomizer which expects { [key]: { enabled } }
  const widgets = Object.fromEntries(widgetList.map(w => [w.key, { enabled: w.enabled, label: w.label }]));

  return { widgets, widgetList, updateWidget, reorderWidgets, resetToDefaults, getEnabledWidgets };
}