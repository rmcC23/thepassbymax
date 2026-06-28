import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, AlertCircle, Repeat2 } from "lucide-react";
import { useRole } from "../../hooks/useRole";

export default function RequestShiftSwap({ open, onOpenChange, shift, allSchedules = [] }) {
  const qc = useQueryClient();
  const { userName } = useRole();
  const [targetName, setTargetName] = useState("");
  const [reason, setReason] = useState("");

  const createSwapRequest = useMutation({
    mutationFn: async (swapData) => {
      const swapRequest = await base44.entities.ShiftSwapRequest.create({
        ...swapData,
        status: "Pending"
      });
      return swapRequest;
    },
    onSuccess: async (swapRequest) => {
      try {
        await base44.functions.invoke('reviewSwapRequest', {
          swapRequestId: swapRequest.id
        });
        toast.success("Swap request submitted! Manager will be notified.");
        onOpenChange(false);
        setTargetName("");
        setReason("");
        qc.invalidateQueries({ queryKey: ["swap-requests"] });
      } catch (error) {
        toast.error("Request submitted but notification failed");
      }
    },
    onError: () => {
      toast.error("Failed to create swap request");
    }
  });

  const handleSubmit = () => {
    if (!targetName || !reason) {
      toast.error("Please fill in all fields");
      return;
    }

    createSwapRequest.mutate({
      requester_name: userName,
      requester_shift_id: shift.id,
      requester_shift_date: shift.date,
      requester_shift_time: `${shift.start_time} - ${shift.end_time}`,
      target_name: targetName,
      target_shift_id: "",
      target_shift_date: shift.date,
      target_shift_time: `${shift.start_time} - ${shift.end_time}`,
      reason
    });
  };

  // Get unique employee names from schedules
  const employeeNames = [...new Set(allSchedules.map(s => s.employee_name))].filter(name => name !== userName);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">Request Shift Swap</DialogTitle>
          <DialogDescription>
            Submit a request to swap your shift. Max will review and notify your manager.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="bg-muted/50 rounded-lg p-3 text-sm">
            <p className="text-muted-foreground">Your Shift:</p>
            <p className="font-semibold">{shift.employee_name || userName}</p>
            <p>{shift.date} • {shift.start_time} - {shift.end_time}</p>
            {shift.role && <p className="text-muted-foreground">{shift.role}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="target">Swap With Employee</Label>
            <select
              id="target"
              value={targetName}
              onChange={(e) => setTargetName(e.target.value)}
              className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="">Select employee...</option>
              {employeeNames.map((name, i) => (
                <option key={i} value={name}>{name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Swap</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why you need to swap this shift..."
              className="min-h-[100px]"
            />
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5" />
              <div>
                <p className="font-semibold text-blue-800">How it works:</p>
                <ol className="list-decimal list-inside text-blue-700 space-y-1 mt-1">
                  <li>Max will review your request</li>
                  <li>Your manager will be notified with AI analysis</li>
                  <li>Manager makes final decision</li>
                  <li>You'll be notified of the outcome</li>
                </ol>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            disabled={createSwapRequest.isPending || !targetName || !reason}
          >
            {createSwapRequest.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Submitting...
              </>
            ) : (
              <>
                <Repeat2 className="w-4 h-4 mr-2" />
                Submit Request
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}