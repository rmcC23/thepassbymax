import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useRole } from "../../hooks/useRole";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Bot,
  User,
  Calendar
} from "lucide-react";
import { format } from "date-fns";

export default function SwapRequestsPanel() {
  const qc = useQueryClient();
  const { isManager, userName } = useRole();
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [managerNotes, setManagerNotes] = useState("");

  const { data: swapRequests = [] } = useQuery({
    queryKey: ["swap-requests"],
    queryFn: () => base44.entities.ShiftSwapRequest.filter({}),
  });

  // Filter requests based on role
  const myRequests = swapRequests.filter(r => r.requester_name === userName);
  const pendingApproval = isManager ? swapRequests.filter(r => r.status === "Pending") : [];

  const updateStatus = useMutation({
    mutationFn: async ({ id, status, notes }) => {
      await base44.entities.ShiftSwapRequest.update(id, {
        status,
        manager_notes: notes,
        decided_at: new Date().toISOString(),
        decided_by: userName
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["swap-requests"] });
      setSelectedRequest(null);
      setManagerNotes("");
      toast.success("Request updated successfully");
    },
    onError: () => {
      toast.error("Failed to update request");
    }
  });

  const handleApprove = (request) => {
    updateStatus.mutate({
      id: request.id,
      status: "Approved",
      notes: managerNotes
    });
  };

  const handleDeny = (request) => {
    updateStatus.mutate({
      id: request.id,
      status: "Denied",
      notes: managerNotes
    });
  };

  const getStatusBadge = (status) => {
    const variants = {
      Pending: "secondary",
      Approved: "default",
      Denied: "destructive"
    };
    const icons = {
      Pending: Clock,
      Approved: CheckCircle,
      Denied: XCircle
    };
    const Icon = icons[status];
    return (
      <Badge variant={variants[status]} className="gap-1">
        <Icon className="w-3 h-3" /> {status}
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      {isManager && pendingApproval.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-primary" />
            Pending Approval ({pendingApproval.length})
          </h3>
          <div className="grid gap-3">
            {pendingApproval.map((request) => (
              <Card key={request.id} className="border-border">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-sm">
                        {request.requester_name} ↔ {request.target_name}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground mt-1">
                        {request.reason}
                      </p>
                    </div>
                    {getStatusBadge(request.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-muted/50 rounded p-2">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <User className="w-3 h-3" />
                        <span>{request.requester_name}</span>
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        <Calendar className="w-3 h-3" />
                        <span>{request.requester_shift_date}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{request.requester_shift_time}</span>
                      </div>
                    </div>
                    <div className="bg-muted/50 rounded p-2">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <User className="w-3 h-3" />
                        <span>{request.target_name}</span>
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        <Calendar className="w-3 h-3" />
                        <span>{request.target_shift_date}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{request.target_shift_time}</span>
                      </div>
                    </div>
                  </div>

                  {request.max_analysis && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs">
                      <div className="flex items-center gap-2 mb-2">
                        <Bot className="w-3 h-3 text-blue-600" />
                        <span className="font-semibold text-blue-800">Max's Analysis</span>
                      </div>
                      <p className="text-blue-700 whitespace-pre-wrap">{request.max_analysis}</p>
                      {request.ai_recommendation && (
                        <div className="mt-2 pt-2 border-t border-blue-200">
                          <span className="text-blue-800 font-semibold">
                            Recommendation: {request.ai_recommendation}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {selectedRequest?.id === request.id ? (
                    <div className="space-y-2">
                      <textarea
                        className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                        placeholder="Add manager notes (optional)..."
                        value={managerNotes}
                        onChange={(e) => setManagerNotes(e.target.value)}
                        rows={2}
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="flex-1 bg-green-600 hover:bg-green-700"
                          onClick={() => handleApprove(request)}
                        >
                          <CheckCircle className="w-3 h-3 mr-1" /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="flex-1"
                          onClick={() => handleDeny(request)}
                        >
                          <XCircle className="w-3 h-3 mr-1" /> Deny
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => setSelectedRequest(request)}
                    >
                      Review Request
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {!isManager && myRequests.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-3">My Swap Requests</h3>
          <div className="grid gap-3">
            {myRequests.map((request) => (
              <Card key={request.id} className="border-border">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-sm">
                        Swap with {request.target_name}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground mt-1">
                        {request.requester_shift_date} • {request.requester_shift_time}
                      </p>
                    </div>
                    {getStatusBadge(request.status)}
                  </div>
                </CardHeader>
                {request.manager_notes && (
                  <CardContent>
                    <div className="bg-muted/50 rounded p-3 text-xs">
                      <p className="font-semibold mb-1">Manager Notes:</p>
                      <p className="text-muted-foreground">{request.manager_notes}</p>
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {swapRequests.length === 0 && (
        <div className="text-center py-8 text-muted-foreground text-sm">
          <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p>No swap requests yet</p>
        </div>
      )}
    </div>
  );
}