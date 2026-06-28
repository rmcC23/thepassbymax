import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { TableProperties, Settings, Lock } from "lucide-react";
import { useRole } from "@/hooks/useRole";
import CostSheetTable from "@/components/costsheet/CostSheetTable";
import BudgetEditor from "@/components/costsheet/BudgetEditor";

export default function CostSheet() {
  const { isAdmin } = useRole();
  const [tab, setTab] = useState("sheet");

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">At-a-Glance Cost Sheet</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Weekly cost tracking vs. budget targets. Labor auto-populates Sunday night when the work week closes.
        </p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-card border border-border rounded-xl h-10">
          <TabsTrigger value="sheet" className="rounded-lg gap-2 text-sm">
            <TableProperties className="w-3.5 h-3.5" /> Weekly Sheet
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="budget" className="rounded-lg gap-2 text-sm">
              <Settings className="w-3.5 h-3.5" /> Budget Config
            </TabsTrigger>
          )}
          {!isAdmin && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-muted-foreground opacity-50">
              <Lock className="w-3 h-3" /> Budget Config (Admin Only)
            </div>
          )}
        </TabsList>

        <TabsContent value="sheet" className="mt-4">
          <CostSheetTable />
        </TabsContent>

        {isAdmin && (
          <TabsContent value="budget" className="mt-4">
            <BudgetEditor />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}