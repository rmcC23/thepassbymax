import { useState, useEffect } from 'react';

const DEFAULT_WIDGETS = {
  messageBoard: true,
  whosOnToday: true,
  monthlyCostSnapshot: true,
  newsReel: true,
};

export function useHomeWidgets() {
  const [widgets, setWidgets] = useState(DEFAULT_WIDGETS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('homeWidgets');
    if (saved) {
      try {
        setWidgets(JSON.parse(saved));
      } catch {
        setWidgets(DEFAULT_WIDGETS);
      }
    }
    setLoading(false);
  }, []);

  const updateWidget = (widgetName, enabled) => {
    const updated = { ...widgets, [widgetName]: enabled };
    setWidgets(updated);
    localStorage.setItem('homeWidgets', JSON.stringify(updated));
  };

  const resetToDefaults = () => {
    setWidgets(DEFAULT_WIDGETS);
    localStorage.setItem('homeWidgets', JSON.stringify(DEFAULT_WIDGETS));
  };

  return { widgets, updateWidget, resetToDefaults, loading };
}