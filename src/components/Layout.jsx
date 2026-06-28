import { Outlet, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import TeamCalendar from "./TeamCalendar";
import NotificationManager from "./NotificationManager";
import ScheduleSheet from "./ScheduleSheet";
import MaxOSSidebar from "./MaxOSSidebar";
import MaxOSTopBar from "./MaxOSTopBar";
import MaxOSBottomDock from "./MaxOSBottomDock";
import StarterSidebar from "./StarterSidebar";
import StarterBottomDock from "./StarterBottomDock";
import EmployeeSidebar from "./EmployeeSidebar";
import EmployeeBottomDock from "./EmployeeBottomDock";
import SupervisorSidebar from "./SupervisorSidebar";
import SupervisorBottomDock from "./SupervisorBottomDock";
import ManagerSidebar from "./ManagerSidebar";
import ManagerBottomDock from "./ManagerBottomDock";
import OwnerSidebar from "./OwnerSidebar";
import OwnerBottomDock from "./OwnerBottomDock";
import FranchiseSidebar from "./FranchiseSidebar";
import FranchiseBottomDock from "./FranchiseBottomDock";
import MaxVoiceDock from "./voice/MaxVoiceDock";
import FloatingAskMax from "./FloatingAskMax";
import FloatingSpinReminder from "./FloatingSpinReminder";
import BetaBanner from "./BetaBanner";
import FeedbackButton from "./FeedbackButton";
import { base44 } from "@/api/base44Client";
import { useSubscription } from "@/hooks/useSubscription";
import { useRole } from "@/hooks/useRole";

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [firstName, setFirstName] = useState("Commander");
  const { isStarter, isFranchise } = useSubscription();
  const { role } = useRole();
  const isEmployee = role === "employee";
  const isSupervisor = role === "manager";
  const isGeneralManager = role === "general_manager";
  const isOwner = role === "owner" || role === "director";

  useEffect(() => {
    base44.auth.me().then(u => {
      if (u?.full_name) setFirstName(u.full_name.split(" ")[0]);
    }).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "#050B1E" }}>
      {useLocation().pathname !== '/owner-home' && <BetaBanner />}
      <NotificationManager />

      {/* Team Calendar Sheet */}
      <Sheet open={calendarOpen} onOpenChange={setCalendarOpen}>
        <SheetContent side="left" className="w-[420px] sm:w-[500px] overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle className="font-heading">Team Schedule</SheetTitle>
          </SheetHeader>
          <TeamCalendar />
        </SheetContent>
      </Sheet>

      <ScheduleSheet open={scheduleOpen} onOpenChange={setScheduleOpen} />

      {/* ── Desktop Sidebar (fixed left) ── */}
      <div
        className={`${useLocation().pathname === '/owner-home' ? '!hidden' : ''} hidden md:flex fixed left-0 top-0 bottom-0 flex-col z-30`}
        style={{
          width: "218px",
          borderRight: "1px solid rgba(56,189,248,0.1)",
        }}
      >
        {isFranchise ? <FranchiseSidebar /> : isEmployee ? <EmployeeSidebar /> : isSupervisor ? <SupervisorSidebar /> : isGeneralManager ? <ManagerSidebar /> : isOwner ? <OwnerSidebar /> : isStarter ? <StarterSidebar /> : <MaxOSSidebar />}
      </div>

      {/* ── Top Command Bar (fixed top, offset by sidebar) ── */}
      {/* Note: BetaBanner renders inline above so top bar stays below it */}
      {useLocation().pathname !== '/owner-home' && <MaxOSTopBar />}

      {/* ── Mobile Header (hidden on owner-home which has its own header) ── */}
      <div
        className={`md:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4 h-14${useLocation().pathname === '/owner-home' ? ' hidden' : ''}`}
        style={{
          background: "rgba(5,11,30,0.95)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(56,189,248,0.1)",
        }}
      >
        <span className="text-sm font-semibold tracking-widest uppercase" style={{ color: "#00E5FF", fontFamily: "Inter, sans-serif" }}>
          MAX OS
        </span>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: "rgba(56,189,248,0.1)", color: "#38BDF8" }}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* ── Mobile Drawer ── */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div
            className="absolute left-0 top-0 bottom-0 flex flex-col"
            style={{ width: "280px", borderRight: "1px solid rgba(56,189,248,0.15)" }}
          >
            {isFranchise
              ? <FranchiseSidebar onLinkClick={() => setMobileOpen(false)} />
              : isEmployee
                ? <EmployeeSidebar onLinkClick={() => setMobileOpen(false)} />
                : isSupervisor
                  ? <SupervisorSidebar onLinkClick={() => setMobileOpen(false)} />
                  : isGeneralManager
                    ? <ManagerSidebar onLinkClick={() => setMobileOpen(false)} />
                    : isOwner
                      ? <OwnerSidebar onLinkClick={() => setMobileOpen(false)} />
                      : isStarter
                        ? <StarterSidebar onLinkClick={() => setMobileOpen(false)} />
                        : <MaxOSSidebar onLinkClick={() => setMobileOpen(false)} />}
          </div>
        </div>
      )}

      {/* ── Main Content ── */}
      <main
        className={`${useLocation().pathname === '/owner-home' ? '' : 'md:ml-[218px] pt-14'} min-h-screen`}
        style={{ background: "#050B1E" }}
      >
        <Outlet />
      </main>

      {/* ── Mobile Bottom Dock ── */}
      {isFranchise ? <FranchiseBottomDock /> : isEmployee ? <EmployeeBottomDock /> : isSupervisor ? <SupervisorBottomDock /> : isGeneralManager ? <ManagerBottomDock /> : isOwner ? <OwnerBottomDock /> : isStarter ? <StarterBottomDock /> : <MaxOSBottomDock />}

      {/* ── Floating Spin Reminder (all roles) ── */}
      <FloatingSpinReminder />

      {/* ── Feedback Button (Beta) ── */}
      <FeedbackButton />
    </div>
  );
}