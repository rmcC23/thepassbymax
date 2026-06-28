import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";

export default function MaxScheduleBuilder({ weekStart, weekEnd, onBuildComplete }) {
  const [building, setBuilding] = useState(false);

  async function handleBuildSchedule() {
    setBuilding(true);
    try {
      // Call Max AI to build the schedule
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `You are Max, an expert restaurant scheduling AI. Build an optimized weekly schedule for a restaurant.
        
Consider:
- Employee availability and preferences
- Sales forecasts and labor targets
- Department staffing requirements (FOH, BOH, Management)
- Overtime rules (avoid >40 hours/week)
- Skill mixing and role coverage
- Labor cost optimization

Return a JSON schedule with shifts for each day of the week.`,
        response_json_schema: {
          type: "object",
          properties: {
            shifts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  employee_name: { type: "string" },
                  date: { type: "string" },
                  start_time: { type: "string" },
                  end_time: { type: "string" },
                  position: { type: "string" },
                  break_minutes: { type: "number" },
                },
              },
            },
            summary: { type: "string" },
          },
        },
      });

      // Process the AI-generated schedule
      if (result.shifts && result.shifts.length > 0) {
        // Create shifts in the database
        for (const shift of result.shifts) {
          await base44.entities.ScheduleShift.create({
            ...shift,
            week_start: weekStart,
            status: "draft",
          });
        }
        
        toast.success(result.summary || "Schedule built successfully!");
        onBuildComplete?.(result.shifts.length);
      }
    } catch (error) {
      console.error("Max schedule builder error:", error);
      toast.error("Failed to build schedule. Please try again.");
    } finally {
      setBuilding(false);
    }
  }

  return (
    <Button
      onClick={handleBuildSchedule}
      disabled={building}
      className="gap-2 bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90"
      size="lg"
    >
      {building ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          Building...
        </>
      ) : (
        <>
          <Sparkles className="w-4 h-4" />
          Build Schedule With Max
        </>
      )}
    </Button>
  );
}