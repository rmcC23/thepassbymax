import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider } from '@/lib/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from './components/Layout';
import Home from './pages/Home';
import Recipes from './pages/Recipes';
import RecipeDetail from './pages/RecipeDetail';
import AIAssistant from './pages/AIAssistant';
import Inventory from './pages/Inventory';
import Pricing from './pages/Pricing';
import OrderGuide from './pages/OrderGuide';
import FoodCost from './pages/FoodCost';
import MenuBuilder from './pages/MenuBuilder';
import ProductionAssistant from './pages/ProductionAssistant';
import HACCPAssistant from './pages/HACCPAssistant';
import VoiceAssistant from './pages/VoiceAssistant';
import InvoiceReader from './pages/InvoiceReader';
import Team from './pages/Team';
import Scheduling from './pages/Scheduling.jsx';
import DishCosting from './pages/DishCosting';
import LaborDashboard from './pages/LaborDashboard';
import Venues from './pages/Venues';
import Onboarding from './pages/Onboarding';
import TaxForms from './pages/TaxForms';
import Benefits from './pages/Benefits';
import TimeOff from './pages/TimeOff';
import VenueReports from './pages/VenueReports';
import FoodCostDashboard from './pages/FoodCostDashboard';
import LiquorCostDashboard from './pages/LiquorCostDashboard';
import PriceTrends from './pages/PriceTrends';
import DailyChecklists from './pages/DailyChecklists';
import WasteLog from './pages/WasteLog';
import Vendors from './pages/Vendors';
import EquipmentLog from './pages/EquipmentLog';
import DailySales from './pages/DailySales';
import BudgetTracker from './pages/BudgetTracker';
import TipCalculator from './pages/TipCalculator';
import PerformanceReviews from './pages/PerformanceReviews';
import TrainingLibrary from './pages/TrainingLibrary';
import TrainingCenter from './pages/TrainingCenter';
import StaffAvailability from './pages/StaffAvailability';
import TemperatureLogs from './pages/TemperatureLogs';
import IncidentReports from './pages/IncidentReports';
import AllergenMatrix from './pages/AllergenMatrix';
import ProfitLoss from './pages/ProfitLoss';
import UserPermissions from './pages/UserPermissions';
import ShiftSwaps from './pages/ShiftSwaps';
import Widgets from './pages/Widgets';
import ClockIn from './pages/ClockIn';
import Banquets from './pages/Banquets';
import PurchaseOrders from './pages/PurchaseOrders';
import Integrations from './pages/Integrations';
import ApplicantTracking from './pages/ApplicantTracking';
import PayrollRuns from './pages/PayrollRuns';
import PrimeCost from './pages/PrimeCost';
import TheoreticalActual from './pages/TheoreticalActual';
import POSImport from './pages/POSImport';
import DailyJournal from './pages/DailyJournal';
import ManagerDashboard from './pages/ManagerDashboard';
import MaxAvatars from './pages/MaxAvatars';
import MaxAvatarSelect from './pages/MaxAvatarSelect';
import MaxCommandCenter from './pages/MaxCommandCenter';
import LaborReports from './pages/LaborReports';
import Reports from './pages/Reports';
import CostSheet from './pages/CostSheet';
import VideoRooms from './pages/VideoRooms';
import AccountsPayable from './pages/AccountsPayable';
import VendorPortal from './pages/VendorPortal';
import Settings from './pages/Settings';
import Landing from './pages/Landing.jsx';
import BillingAdmin from './pages/BillingAdmin';
import RecipeAdjuster from './pages/RecipeAdjuster';
import InviteTeam from './pages/InviteTeam';
import MaxScheduler from './pages/MaxScheduler';
import LaborAnalyticsDashboard from './pages/LaborAnalyticsDashboard';
import SetupWizard from './pages/SetupWizard';
import SOPs from './pages/SOPs.jsx';
import TasksChecklists from './pages/TasksChecklists.jsx';
import SOPDetail from './pages/SOPDetail.jsx';
import Demo from './pages/Demo';
import ManagerLogbook from './pages/ManagerLogbook';
import EndOfShift from './pages/EndOfShift';
import ShiftReports from './pages/ShiftReports';
import Meetings from './pages/Meetings';
import MeetingDetail from './pages/MeetingDetail';
import MeetingTemplates from './pages/MeetingTemplates';
import MeetingAnalytics from './pages/MeetingAnalytics';
import Notifications from './pages/Notifications';
import SupportCenter from './pages/SupportCenter';
import MaxMarketplace from './pages/MaxMarketplace';
import MultiUnitDashboard from './pages/MultiUnitDashboard';
import FranchiseOS from './pages/FranchiseOS';
import NotificationPreferences from './pages/NotificationPreferences';
import EmployeeHome from './pages/EmployeeHome';
import MaxArcade from './pages/MaxArcade';
import EmployeeSettings from './pages/EmployeeSettings';
import MySchedule from './pages/MySchedule';
import ArcadeLeaderboard from './pages/ArcadeLeaderboard';
import ArcadeShop from './pages/ArcadeShop';
import SupervisorHome from './pages/SupervisorHome';
import ManagerHome from './pages/ManagerHome';
import OwnerHome from './pages/OwnerHome';
import FranchiseHome from './pages/FranchiseHome';
import FeatureMatrix from './pages/FeatureMatrix';
import FoundingPartner from './pages/FoundingPartner';
import VendorIntelligence from './pages/VendorIntelligence';
import AppAuditReport from './pages/AppAuditReport';
import LaunchReadiness from './pages/LaunchReadiness';
import UXAuditReport from './pages/UXAuditReport';
import TermsOfService from './pages/TermsOfService';
import PrivacyPolicy from './pages/PrivacyPolicy';
import DataProcessingAgreement from './pages/DataProcessingAgreement';
import SubscriptionTerms from './pages/SubscriptionTerms';
import RefundPolicy from './pages/RefundPolicy';
import EmployeeOnboarding from './pages/EmployeeOnboarding';
import ROICalculator from './pages/ROICalculator';
import MigrationCenter from './pages/MigrationCenter';

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <Routes>
          <Route element={<ProtectedRoute unauthenticatedElement={<PageNotFound />} />}>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
          <Route path="/recipes" element={<Recipes />} />
          <Route path="/recipes/:recipeId" element={<RecipeDetail />} />
          <Route path="/ai-assistant" element={<AIAssistant />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/order-guide" element={<OrderGuide />} />
          <Route path="/food-cost" element={<FoodCost />} />
          <Route path="/menu-builder" element={<MenuBuilder />} />
          <Route path="/production" element={<ProductionAssistant />} />
          <Route path="/haccp" element={<HACCPAssistant />} />
          <Route path="/voice-assistant" element={<VoiceAssistant />} />
          <Route path="/invoice-reader" element={<InvoiceReader />} />
          <Route path="/team" element={<Team />} />
          <Route path="/scheduling" element={<Scheduling />} />
          <Route path="/dish-costing" element={<DishCosting />} />
          <Route path="/labor-dashboard" element={<LaborDashboard />} />
          <Route path="/venues" element={<Venues />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/tax-forms" element={<TaxForms />} />
          <Route path="/benefits" element={<Benefits />} />
          <Route path="/time-off" element={<TimeOff />} />
          <Route path="/venue-reports" element={<VenueReports />} />
          <Route path="/food-cost-dashboard" element={<FoodCostDashboard />} />
          <Route path="/liquor-cost-dashboard" element={<LiquorCostDashboard />} />
          <Route path="/price-trends" element={<PriceTrends />} />
          <Route path="/daily-checklists" element={<DailyChecklists />} />
          <Route path="/waste-log" element={<WasteLog />} />
          <Route path="/vendors" element={<Vendors />} />
          <Route path="/equipment-log" element={<EquipmentLog />} />
          <Route path="/daily-sales" element={<DailySales />} />
          <Route path="/budget-tracker" element={<BudgetTracker />} />
          <Route path="/tip-calculator" element={<TipCalculator />} />
          <Route path="/performance-reviews" element={<PerformanceReviews />} />
          <Route path="/training-library" element={<TrainingLibrary />} />
          <Route path="/training-center" element={<TrainingCenter />} />
          <Route path="/staff-availability" element={<StaffAvailability />} />
          <Route path="/temperature-logs" element={<TemperatureLogs />} />
          <Route path="/incident-reports" element={<IncidentReports />} />
          <Route path="/allergen-matrix" element={<AllergenMatrix />} />
          <Route path="/profit-loss" element={<ProfitLoss />} />
          <Route path="/shift-swaps" element={<ShiftSwaps />} />
              <Route path="/user-permissions" element={<UserPermissions />} />
              <Route path="/shift-swaps" element={<ShiftSwaps />} />
              <Route path="/widgets" element={<Widgets />} />
              <Route path="/clock-in" element={<ClockIn />} />
              <Route path="/banquets" element={<Banquets />} />
              <Route path="/purchase-orders" element={<PurchaseOrders />} />
              <Route path="/prime-cost" element={<PrimeCost />} />
              <Route path="/theoretical-actual" element={<TheoreticalActual />} />
              <Route path="/integrations" element={<Integrations />} />
              <Route path="/applicant-tracking" element={<ApplicantTracking />} />
              <Route path="/payroll-runs" element={<PayrollRuns />} />
              <Route path="/pos-import" element={<POSImport />} />
              <Route path="/daily-journal" element={<DailyJournal />} />
              <Route path="/manager-dashboard" element={<ManagerDashboard />} />
              <Route path="/max-avatars" element={<MaxAvatars />} />
              <Route path="/max-command-center" element={<MaxCommandCenter />} />
              <Route path="/labor-reports" element={<LaborReports />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/cost-sheet" element={<CostSheet />} />
              <Route path="/video-rooms" element={<VideoRooms />} />
              <Route path="/accounts-payable" element={<AccountsPayable />} />
              <Route path="/vendor-portal" element={<VendorPortal />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/invite-team" element={<InviteTeam />} />
              <Route path="/recipe-adjuster" element={<RecipeAdjuster />} />
              <Route path="/max-scheduler" element={<MaxScheduler />} />
              <Route path="/labor-analytics-dashboard" element={<LaborAnalyticsDashboard />} />
              <Route path="/setup" element={<SetupWizard />} />
              <Route path="/sops" element={<SOPs />} />
              <Route path="/tasks-checklists" element={<TasksChecklists />} />
              <Route path="/sops/:id" element={<SOPDetail />} />
              <Route path="/demo" element={<Demo />} />
              <Route path="/manager-logbook" element={<ManagerLogbook />} />
              <Route path="/end-of-shift" element={<EndOfShift />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/notification-preferences" element={<NotificationPreferences />} />
              <Route path="/shift-reports" element={<ShiftReports />} />
              <Route path="/meetings" element={<Meetings />} />
              <Route path="/meetings/:id" element={<MeetingDetail />} />
              <Route path="/meeting-templates" element={<MeetingTemplates />} />
              <Route path="/meeting-analytics" element={<MeetingAnalytics />} />
              <Route path="/billing-admin" element={<BillingAdmin />} />
              <Route path="/max-avatar-select" element={<MaxAvatarSelect />} />
              <Route path="/support" element={<SupportCenter />} />
              <Route path="/marketplace" element={<MaxMarketplace />} />
              <Route path="/multi-unit" element={<MultiUnitDashboard />} />
              <Route path="/franchise-os" element={<FranchiseOS />} />
              <Route path="/employee-home" element={<EmployeeHome />} />
              <Route path="/max-arcade" element={<MaxArcade />} />
              <Route path="/employee-settings" element={<EmployeeSettings />} />
              <Route path="/my-schedule" element={<MySchedule />} />
              <Route path="/arcade-leaderboard" element={<ArcadeLeaderboard />} />
              <Route path="/arcade-shop" element={<ArcadeShop />} />
              <Route path="/supervisor-home" element={<SupervisorHome />} />
              <Route path="/manager-home" element={<ManagerHome />} />
              <Route path="/owner-home" element={<OwnerHome />} />
              <Route path="/franchise-home" element={<FranchiseHome />} />
              <Route path="/feature-matrix" element={<FeatureMatrix />} />
              <Route path="/founding-partner" element={<FoundingPartner />} />
              <Route path="/vendor-intelligence" element={<VendorIntelligence />} />
              <Route path="/app-audit" element={<AppAuditReport />} />
              <Route path="/launch-readiness" element={<LaunchReadiness />} />
              <Route path="/ux-audit" element={<UXAuditReport />} />
              <Route path="/terms-of-service" element={<TermsOfService />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/data-processing-agreement" element={<DataProcessingAgreement />} />
              <Route path="/subscription-terms" element={<SubscriptionTerms />} />
              <Route path="/refund-policy" element={<RefundPolicy />} />
              <Route path="/employee-onboarding" element={<EmployeeOnboarding />} />
              <Route path="/roi-calculator" element={<ROICalculator />} />
              <Route path="/migration-center" element={<MigrationCenter />} />
            </Route>
          </Route>
          <Route path="/landing" element={<Landing />} />
          <Route path="*" element={<PageNotFound />} />
        </Routes>
        <Toaster />
      </Router>
    </QueryClientProvider>
    </AuthProvider>
  )
}

export default App