import { useState, useEffect } from 'react';

const MAX_RECENT = 5;
const STORAGE_KEY = 'thepass_recent_pages';

const pageLabels = {
  '/': 'Home',
  '/daily-sales': 'Daily Sales',
  '/budget-tracker': 'Budget vs. Actual',
  '/profit-loss': 'P&L Report',
  '/food-cost-dashboard': 'Food Cost',
  '/liquor-cost-dashboard': 'Liquor Cost',
  '/invoice-reader': 'Invoice Reader',
  '/price-trends': 'Price Trends',
  '/food-cost': 'Food Cost Calculator',
  '/team': 'Team',
  '/scheduling': 'Scheduling',
  '/shift-swaps': 'Shift Swaps',
  '/labor-dashboard': 'Labor Dashboard',
  '/staff-availability': 'Availability',
  '/performance-reviews': 'Performance Reviews',
  '/training-library': 'Training Library',
  '/venues': 'Venues',
  '/venue-reports': 'Venue Reports',
  '/onboarding': 'Onboarding',
  '/tax-forms': 'Tax Forms',
  '/benefits': 'Benefits',
  '/time-off': 'Time Off',
  '/incident-reports': 'Incident Reports',
  '/user-permissions': 'User Permissions',
  '/daily-checklists': 'Daily Checklists',
  '/order-guide': 'Order Guide',
  '/inventory': 'Inventory',
  '/waste-log': 'Waste Log',
  '/temperature-logs': 'Temp Logs',
  '/allergen-matrix': 'Allergen Matrix',
  '/vendors': 'Vendor Directory',
  '/equipment-log': 'Equipment Log',
  '/ai-assistant': 'AI Chef',
  '/menu-builder': 'Menu Builder',
  '/production': 'Production',
  '/haccp': 'HACCP & Safety',
  '/voice-assistant': 'Voice Assistant',
  '/recipes': 'Recipes',
  '/pricing': 'Plans',
};

export function useRecentPages() {
  const [recentPages, setRecentPages] = useState([]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setRecentPages(JSON.parse(stored));
      } catch (e) {
        setRecentPages([]);
      }
    }
  }, []);

  const addPage = (path) => {
    if (!path || !pageLabels[path]) return;
    
    setRecentPages(prev => {
      const filtered = prev.filter(p => p.path !== path);
      const updated = [{ path, label: pageLabels[path] }, ...filtered].slice(0, MAX_RECENT);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const clearRecent = () => {
    localStorage.removeItem(STORAGE_KEY);
    setRecentPages([]);
  };

  return { recentPages, addPage, clearRecent };
}