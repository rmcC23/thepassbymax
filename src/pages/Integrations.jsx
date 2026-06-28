import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import QuickBooksPanel from "@/components/integrations/QuickBooksPanel";
import ADPPanel from "@/components/integrations/ADPPanel";
import JobBoardsPanel from "@/components/integrations/JobBoardsPanel";
import { Plug, BookOpen, Users, Briefcase } from "lucide-react";

export default function Integrations() {
  const [activeTab, setActiveTab] = useState("quickbooks");

  const tabs = [
    { id: "quickbooks", label: "QuickBooks", icon: BookOpen, description: "Sync invoices, expenses & P&L" },
    { id: "adp", label: "ADP Payroll", icon: Users, description: "Push timesheets to payroll" },
    { id: "jobboards", label: "Job Boards", icon: Briefcase, description: "Indeed, ZipRecruiter, LinkedIn & more" },
  ];

  return (
    <div className="p-6 md:p-10 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
          <Plug className="w-8 h-8 text-primary" /> Integrations
        </h1>
        <p className="text-muted-foreground mt-1">Connect your accounting and payroll systems</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-3 flex-wrap">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 px-5 py-4 rounded-2xl border text-left transition-all ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground border-primary shadow-md"
                  : "bg-card border-border text-foreground hover:bg-muted"
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-semibold text-sm">{tab.label}</p>
                <p className={`text-xs ${activeTab === tab.id ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                  {tab.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Panel Content */}
      {activeTab === "quickbooks" && <QuickBooksPanel />}
      {activeTab === "adp" && <ADPPanel />}
      {activeTab === "jobboards" && <JobBoardsPanel />}
    </div>
  );
}