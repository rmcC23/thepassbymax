import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Send, Plus, Check, Trash2, Users, MessageSquare, ClipboardList, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const PRIORITY_COLORS = { Low: "secondary", Medium: "default", High: "outline", Urgent: "destructive" };
const PRIORITY_BG = { Low: "bg-slate-100 text-slate-600", Medium: "bg-blue-100 text-blue-700", High: "bg-orange-100 text-orange-700", Urgent: "bg-red-100 text-red-700" };

export default function Team() {
  const [newMessage, setNewMessage] = useState("");
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: "", description: "", assigned_to_id: "", assigned_to_name: "", due_date: "", priority: "Medium" });
  const [currentUser, setCurrentUser] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const messagesEndRef = useRef(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setCurrentUser).catch(() => {});
  }, []);

  const { data: messages = [] } = useQuery({
    queryKey: ["team-messages"],
    queryFn: () => base44.entities.TeamMessage.list("created_date", 100),
    refetchInterval: 5000,
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ["team-tasks"],
    queryFn: () => base44.entities.TeamTask.list("-created_date", 100),
  });

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: () => base44.entities.User.list(),
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Real-time subscription for messages
  useEffect(() => {
    const unsub = base44.entities.TeamMessage.subscribe(() => {
      queryClient.invalidateQueries({ queryKey: ["team-messages"] });
    });
    return unsub;
  }, [queryClient]);

  useEffect(() => {
    const unsub = base44.entities.TeamTask.subscribe(() => {
      queryClient.invalidateQueries({ queryKey: ["team-tasks"] });
    });
    return unsub;
  }, [queryClient]);

  const sendMessage = useMutation({
    mutationFn: () => base44.entities.TeamMessage.create({
      content: newMessage.trim(),
      sender_name: currentUser?.full_name || "Chef",
    }),
    onSuccess: () => { setNewMessage(""); queryClient.invalidateQueries({ queryKey: ["team-messages"] }); },
  });

  const createTask = useMutation({
    mutationFn: (data) => base44.entities.TeamTask.create({ ...data, status: "Todo", created_by_name: currentUser?.full_name || "Chef" }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["team-tasks"] }); setShowTaskForm(false); setTaskForm({ title: "", description: "", assigned_to_id: "", assigned_to_name: "", due_date: "", priority: "Medium" }); },
  });

  const updateTask = useMutation({
    mutationFn: ({ id, data }) => base44.entities.TeamTask.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["team-tasks"] }),
  });

  const deleteTask = useMutation({
    mutationFn: (id) => base44.entities.TeamTask.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["team-tasks"] }),
  });

  const inviteUser = async (email) => {
    await base44.users.inviteUser(email, "user");
    toast.success(`Invitation sent to ${email}`);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    sendMessage.mutate();
  };

  const handleTaskSave = (e) => {
    e.preventDefault();
    createTask.mutate(taskForm);
  };

  const cycleStatus = (task) => {
    const next = { Todo: "In Progress", "In Progress": "Done", Done: "Todo" };
    updateTask.mutate({ id: task.id, data: { status: next[task.status] } });
  };

  const filteredTasks = tasks.filter(t => statusFilter === "all" || t.status === statusFilter);

  const getInitials = (name) => name ? name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "?";
  const getColor = (name) => { const colors = ["bg-red-400", "bg-blue-400", "bg-green-400", "bg-purple-400", "bg-orange-400", "bg-pink-400"]; return colors[(name?.charCodeAt(0) || 0) % colors.length]; };

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Team</h1>
          <p className="text-muted-foreground text-sm mt-1">{users.length} members · shared notes and daily tasks</p>
        </div>
        <InviteDialog onInvite={inviteUser} />
      </div>

      {/* Team Avatars */}
      {users.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          {users.map((u) => (
            <div key={u.id} className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-1.5">
              <div className={`w-6 h-6 rounded-full ${getColor(u.full_name)} flex items-center justify-center text-white text-xs font-bold`}>
                {getInitials(u.full_name)}
              </div>
              <span className="text-sm font-medium text-foreground">{u.full_name}</span>
              <Badge variant="outline" className="text-xs">{u.role}</Badge>
            </div>
          ))}
        </div>
      )}

      <Tabs defaultValue="chat">
        <TabsList className="rounded-xl">
          <TabsTrigger value="chat" className="rounded-lg gap-2"><MessageSquare className="w-4 h-4" /> Group Chat</TabsTrigger>
          <TabsTrigger value="tasks" className="rounded-lg gap-2"><ClipboardList className="w-4 h-4" /> Daily Tasks
            {tasks.filter(t => t.status !== "Done").length > 0 && (
              <span className="ml-1 bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center">{tasks.filter(t => t.status !== "Done").length}</span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* CHAT TAB */}
        <TabsContent value="chat" className="mt-4">
          <div className="bg-card rounded-2xl border border-border flex flex-col h-[500px]">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No messages yet — say hello to the team!</div>
              ) : messages.map((msg) => {
                const isMe = msg.created_by_id === currentUser?.id;
                return (
                  <div key={msg.id} className={`flex gap-3 ${isMe ? "flex-row-reverse" : ""}`}>
                    <div className={`w-8 h-8 rounded-full ${getColor(msg.sender_name)} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                      {getInitials(msg.sender_name)}
                    </div>
                    <div className={`max-w-[75%] ${isMe ? "items-end" : "items-start"} flex flex-col gap-1`}>
                      {!isMe && <span className="text-xs text-muted-foreground px-1">{msg.sender_name}</span>}
                      <div className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${isMe ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-muted text-foreground rounded-tl-sm"}`}>
                        {msg.content}
                      </div>
                      <span className="text-xs text-muted-foreground px-1">
                        {new Date(msg.created_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
            <form onSubmit={handleSendMessage} className="p-4 border-t border-border flex gap-3">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Share a note with the team..."
                className="rounded-xl flex-1"
              />
              <Button type="submit" className="rounded-xl gap-2" disabled={!newMessage.trim() || sendMessage.isPending}>
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </TabsContent>

        {/* TASKS TAB */}
        <TabsContent value="tasks" className="mt-4 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex gap-2">
              {["all", "Todo", "In Progress", "Done"].map((s) => (
                <button key={s} onClick={() => setStatusFilter(s)} className={cn("text-xs px-3 py-1.5 rounded-full font-medium transition-colors", statusFilter === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground")}>
                  {s === "all" ? "All" : s}
                </button>
              ))}
            </div>
            <Button className="rounded-xl gap-2" size="sm" onClick={() => setShowTaskForm(true)}>
              <Plus className="w-4 h-4" /> Assign Task
            </Button>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="bg-card rounded-2xl border border-border p-12 text-center">
              <ClipboardList className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="font-heading font-semibold text-foreground mb-1">No tasks yet</p>
              <Button size="sm" className="rounded-xl gap-2 mt-3" onClick={() => setShowTaskForm(true)}><Plus className="w-4 h-4" /> Assign First Task</Button>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTasks.map((task) => (
                <div key={task.id} className={cn("bg-card rounded-2xl border border-border p-4 flex items-start gap-4 transition-opacity", task.status === "Done" && "opacity-60")}>
                  <button onClick={() => cycleStatus(task)} className={cn("w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors", task.status === "Done" ? "bg-green-500 border-green-500" : task.status === "In Progress" ? "border-primary bg-primary/10" : "border-border hover:border-primary")}>
                    {task.status === "Done" && <Check className="w-3.5 h-3.5 text-white" />}
                    {task.status === "In Progress" && <div className="w-2 h-2 rounded-full bg-primary" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={cn("font-medium text-sm text-foreground", task.status === "Done" && "line-through")}>{task.title}</p>
                      <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", PRIORITY_BG[task.priority])}>{task.priority}</span>
                    </div>
                    {task.description && <p className="text-xs text-muted-foreground mt-0.5">{task.description}</p>}
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground flex-wrap">
                      {task.assigned_to_name && (
                        <span className="flex items-center gap-1">
                          <div className={`w-4 h-4 rounded-full ${getColor(task.assigned_to_name)} flex items-center justify-center text-white text-[10px] font-bold`}>{getInitials(task.assigned_to_name)}</div>
                          {task.assigned_to_name}
                        </span>
                      )}
                      {task.due_date && <span>📅 {task.due_date}</span>}
                      {task.created_by_name && <span>Created by {task.created_by_name}</span>}
                      <button onClick={() => updateTask.mutate({ id: task.id, data: { status: task.status === "Todo" ? "In Progress" : task.status === "In Progress" ? "Done" : "Todo" } })} className="text-primary hover:underline">
                        Mark {task.status === "Done" ? "Todo" : task.status === "Todo" ? "In Progress" : "Done"}
                      </button>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive shrink-0" onClick={() => deleteTask.mutate(task.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Task Form Dialog */}
      <Dialog open={showTaskForm} onOpenChange={setShowTaskForm}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="font-display text-xl">Assign Task</DialogTitle></DialogHeader>
          <form onSubmit={handleTaskSave} className="space-y-3">
            <div><Label>Task Title *</Label><Input required value={taskForm.title} onChange={(e) => setTaskForm({...taskForm, title: e.target.value})} className="rounded-xl mt-1" placeholder="What needs to be done?" /></div>
            <div><Label>Description</Label><Textarea value={taskForm.description} onChange={(e) => setTaskForm({...taskForm, description: e.target.value})} className="rounded-xl mt-1" rows={2} /></div>
            <div>
              <Label>Assign To</Label>
              <Select value={taskForm.assigned_to_id} onValueChange={(v) => {
                const user = users.find(u => u.id === v);
                setTaskForm({...taskForm, assigned_to_id: v, assigned_to_name: user?.full_name || ""});
              }}>
                <SelectTrigger className="rounded-xl mt-1"><SelectValue placeholder="Select team member..." /></SelectTrigger>
                <SelectContent>
                  {users.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Priority</Label>
                <Select value={taskForm.priority} onValueChange={(v) => setTaskForm({...taskForm, priority: v})}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{["Low","Medium","High","Urgent"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Due Date</Label><Input type="date" value={taskForm.due_date} onChange={(e) => setTaskForm({...taskForm, due_date: e.target.value})} className="rounded-xl mt-1" /></div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => setShowTaskForm(false)}>Cancel</Button>
              <Button type="submit" className="rounded-xl" disabled={createTask.isPending}>Assign Task</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InviteDialog({ onInvite }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleInvite = async (e) => {
    e.preventDefault();
    setLoading(true);
    await onInvite(email);
    setEmail("");
    setLoading(false);
    setOpen(false);
  };

  return (
    <>
      <Button variant="outline" className="rounded-xl gap-2" onClick={() => setOpen(true)}>
        <UserPlus className="w-4 h-4" /> Invite Member
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="font-display text-xl">Invite Team Member</DialogTitle></DialogHeader>
          <form onSubmit={handleInvite} className="space-y-3">
            <div><Label>Email Address</Label><Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl mt-1" placeholder="chef@restaurant.com" /></div>
            <p className="text-xs text-muted-foreground">They will receive an email invitation to join ChefMate.</p>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" className="rounded-xl" disabled={loading}>{loading ? "Sending..." : "Send Invite"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}