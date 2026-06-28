import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Send, Video, Phone, MoreVertical, Smile, Paperclip, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export default function TeamMessaging({ initialRecipient, onClose }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(initialRecipient || null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    base44.auth.me().then(user => setCurrentUser(user));
  }, []);
  const qc = useQueryClient();

  const { data: employees = [] } = useQuery({
    queryKey: ["employees-messaging"],
    queryFn: () => base44.entities.Employee.list(),
  });

  const { data: messages = [] } = useQuery({
    queryKey: ["team-messages"],
    queryFn: () => base44.entities.TeamMessage.list("-created_date"),
  });

  const sendMessage = useMutation({
    mutationFn: (data) => base44.entities.TeamMessage.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["team-messages"] });
      setMessage("");
    },
  });

  const managers = employees.filter(e => 
    e.status === "Active" && 
    (e.role?.toLowerCase().includes("manager") || 
     e.role?.toLowerCase().includes("admin") ||
     e.role?.toLowerCase().includes("owner"))
  );

  const getInitials = (name) => {
    return name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "U";
  };

  const getConversationMessages = () => {
    if (!selectedUser || !currentUser) return [];
    return messages.filter(m => 
      (m.sender_id === currentUser.id && m.recipient_id === selectedUser.id) ||
      (m.sender_id === selectedUser.id && m.recipient_id === currentUser.id)
    ).sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
  };

  const handleSend = () => {
    if (!message.trim() || !selectedUser) return;
    sendMessage.mutate({
      sender_id: currentUser.id,
      sender_name: currentUser.full_name,
      recipient_id: selectedUser.id,
      recipient_name: selectedUser.full_name,
      content: message,
      status: "sent"
    });
  };

  const handleVideoCall = () => {
    window.open("/video-rooms", "_blank");
  };

  const conversation = getConversationMessages();

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* User List */}
      <div className="w-72 border-r border-border overflow-y-auto">
        <div className="p-4 border-b border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase">Managers</p>
        </div>
        <ScrollArea className="h-full">
          {managers.map(user => (
            <button
              key={user.id}
              onClick={() => setSelectedUser(user)}
              className={cn(
                "w-full p-3 flex items-center gap-3 hover:bg-muted/50 transition-colors border-l-2",
                selectedUser?.id === user.id ? "bg-muted border-primary" : "border-transparent"
              )}
            >
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-primary/10 text-primary text-xs">
                  {getInitials(user.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium truncate">{user.full_name}</p>
                <p className="text-xs text-muted-foreground truncate">{user.role}</p>
              </div>
            </button>
          ))}
          {managers.length === 0 && (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No managers found
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedUser ? (
          <>
            {/* Header */}
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">
                    {getInitials(selectedUser.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-sm">{selectedUser.full_name}</p>
                  <p className="text-xs text-muted-foreground">{selectedUser.role}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="icon" onClick={handleVideoCall}>
                  <Video className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon">
                  <Phone className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-3">
                {conversation.map((msg, i) => {
                  const isOwn = msg.sender_id === currentUser.id;
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex",
                        isOwn ? "justify-end" : "justify-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[70%] rounded-2xl px-4 py-2",
                          isOwn
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-foreground"
                        )}
                      >
                        <p className="text-sm">{msg.content}</p>
                        <p className={cn(
                          "text-xs mt-1",
                          isOwn ? "text-primary-foreground/70" : "text-muted-foreground"
                        )}>
                          {new Date(msg.created_date).toLocaleTimeString([], { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })}
                {conversation.length === 0 && (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground text-sm">
                      No messages yet. Start the conversation!
                    </p>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Input */}
            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <Input
                  placeholder="Type a message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleSend()}
                  className="flex-1"
                />
                <Button
                  size="icon"
                  onClick={handleSend}
                  disabled={!message.trim() || sendMessage.isPending}
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Avatar className="w-16 h-16 mx-auto mb-3">
                <AvatarFallback className="bg-muted text-muted-foreground">
                  <Users className="w-6 h-6" />
                </AvatarFallback>
              </Avatar>
              <p className="font-medium text-muted-foreground">Select a manager to message</p>
              <p className="text-sm text-muted-foreground mt-1">
                Choose from the list on the left
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}