import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Video, Plus, Users, X, Loader2, Copy, ExternalLink, Trash2, Clock, UserPlus, Calendar, Mail, Send, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { toast } from "sonner";
import { format } from "date-fns";

export default function VideoRooms() {
  const [showCreate, setShowCreate] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [activeRoom, setActiveRoom] = useState(null);
  const [creating, setCreating] = useState(false);
  const [inviteRoom, setInviteRoom] = useState(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [sendingInvite, setSendingInvite] = useState(false);

  // Scheduled call state
  const [showSchedule, setShowSchedule] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({ name: "", scheduled_at: "", description: "", invite_emails: "" });
  const [schedulingRoom, setSchedulingRoom] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState("09:00");
  const [emailSuggestions, setEmailSuggestions] = useState([]);

  const queryClient = useQueryClient();

  const { data: rooms = [], isLoading } = useQuery({
    queryKey: ["meeting-rooms"],
    queryFn: () => base44.entities.MeetingRoom.list("-created_date", 50)
  });

  // Load email suggestions from past invites
  useEffect(() => {
    const pastEmails = rooms
      .filter(r => r.invite_emails)
      .flatMap(r => r.invite_emails.split(",").map(e => e.trim()))
      .filter(e => e && e.includes("@"));
    const uniqueEmails = [...new Set(pastEmails)].slice(0, 5);
    setEmailSuggestions(uniqueEmails);
  }, [rooms]);

  const deleteRoom = useMutation({
    mutationFn: (id) => base44.entities.MeetingRoom.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["meeting-rooms"] })
  });

  const updateRoom = useMutation({
    mutationFn: ({ id, data }) => base44.entities.MeetingRoom.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["meeting-rooms"] })
  });

  const createRoom = async () => {
    if (!roomName.trim()) return;
    setCreating(true);
    const user = await base44.auth.me();
    const res = await base44.functions.invoke("createMeetingRoom", { name: roomName });
    const { daily_room_name, daily_room_url } = res.data;
    await base44.entities.MeetingRoom.create({
      name: roomName,
      daily_room_name,
      daily_room_url,
      status: "active",
      created_by_name: user?.full_name || "Unknown"
    });
    queryClient.invalidateQueries({ queryKey: ["meeting-rooms"] });
    setCreating(false);
    setShowCreate(false);
    setRoomName("");
    setActiveRoom({ url: daily_room_url, name: roomName });
    toast.success("Room created — joining now!");
  };

  const handleDateTimeOK = () => {
    if (selectedDate && selectedTime) {
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      const datetime = `${dateStr}T${selectedTime}`;
      setScheduleForm(p => ({ ...p, scheduled_at: datetime }));
      setShowDatePicker(false);
    }
  };

  const scheduleRoom = async () => {
    if (!scheduleForm.name.trim() || !scheduleForm.scheduled_at) return;
    setSchedulingRoom(true);
    const user = await base44.auth.me();
    const res = await base44.functions.invoke("createMeetingRoom", { name: scheduleForm.name });
    const { daily_room_name, daily_room_url } = res.data;
    await base44.entities.MeetingRoom.create({
      name: scheduleForm.name,
      description: scheduleForm.description,
      daily_room_name,
      daily_room_url,
      status: "active",
      created_by_name: user?.full_name || "Unknown",
      scheduled_at: new Date(scheduleForm.scheduled_at).toISOString(),
      invite_emails: scheduleForm.invite_emails
    });
    queryClient.invalidateQueries({ queryKey: ["meeting-rooms"] });

    // Send invites if provided
    if (scheduleForm.invite_emails.trim()) {
      const emails = scheduleForm.invite_emails.split(",").map(e => e.trim()).filter(e => e);
      for (const email of emails) {
        await base44.integrations.Core.SendEmail({
          to: email,
          subject: `You're invited to: ${scheduleForm.name}`,
          body: `Hi,\n\nYou've been invited to a video call: "${scheduleForm.name}"\n\nScheduled for: ${new Date(scheduleForm.scheduled_at).toLocaleString()}\n\nJoin here: ${daily_room_url}\n\nNo download required — just click the link!\n\nSee you there.`
        });
      }
      toast.success("Call scheduled and invites sent!");
    } else {
      toast.success("Call scheduled!");
    }

    setSchedulingRoom(false);
    setShowSchedule(false);
    setScheduleForm({ name: "", scheduled_at: "", description: "", invite_emails: "" });
    setSelectedDate(null);
    setSelectedTime("09:00");
  };

  const sendInvite = async () => {
    if (!inviteEmail.trim() || !inviteRoom) return;
    setSendingInvite(true);
    await base44.integrations.Core.SendEmail({
      to: inviteEmail,
      subject: `You're invited to join: ${inviteRoom.name}`,
      body: `Hi,\n\nYou've been invited to join a video call: "${inviteRoom.name}"\n\nJoin here: ${inviteRoom.daily_room_url}\n\nNo download required — just click the link!\n\nSee you there.`
    });
    setSendingInvite(false);
    setInviteEmail("");
    toast.success(`Invite sent to ${inviteEmail}`);
  };

  const copyLink = (url) => {
    navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard");
  };

  const joinRoom = (room) => setActiveRoom({ url: room.daily_room_url, name: room.name });

  const scheduledRooms = rooms.filter(r => r.scheduled_at);
  const instantRooms = rooms.filter(r => !r.scheduled_at);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Video Rooms</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Instant video meetings — invite your team, schedule calls</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-xl gap-2" onClick={() => setShowSchedule(true)}>
            <Calendar className="w-4 h-4" /> Schedule Call
          </Button>
          <Button className="rounded-xl gap-2" onClick={() => setShowCreate(true)}>
            <Plus className="w-4 h-4" /> New Room
          </Button>
        </div>
      </div>

      {/* Active call banner */}
      {activeRoom && (
        <div className="bg-primary/10 border border-primary/30 rounded-xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
            <span className="font-medium text-foreground">Live: {activeRoom.name}</span>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="rounded-lg gap-1.5" onClick={() => copyLink(activeRoom.url)}>
              <Copy className="w-3.5 h-3.5" /> Copy link
            </Button>
            <Button size="sm" variant="ghost" className="rounded-lg text-destructive hover:text-destructive" onClick={() => setActiveRoom(null)}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Embedded video call */}
      {activeRoom && (
        <div className="rounded-2xl overflow-hidden border border-border" style={{ height: "calc(100vh - 340px)", minHeight: 480 }}>
          <iframe
            src={activeRoom.url}
            allow="camera; microphone; display-capture; autoplay; clipboard-write"
            allowFullScreen
            className="w-full h-full"
            title="Video Room"
          />
        </div>
      )}

      {/* Rooms list */}
      {!activeRoom && (
        <Tabs defaultValue="instant">
          <TabsList className="rounded-xl">
            <TabsTrigger value="instant">Instant Rooms ({instantRooms.length})</TabsTrigger>
            <TabsTrigger value="scheduled">Scheduled Calls ({scheduledRooms.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="instant" className="mt-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : instantRooms.length === 0 ? (
              <div className="text-center py-20 text-muted-foreground">
                <Video className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No rooms yet</p>
                <p className="text-sm mt-1">Create a room and share the link with your team</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {instantRooms.map(room => (
                  <RoomCard key={room.id} room={room} onJoin={joinRoom} onCopy={copyLink} onDelete={() => deleteRoom.mutate(room.id)} onInvite={() => setInviteRoom(room)} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="scheduled" className="mt-4">
            {scheduledRooms.length === 0 ? (
              <div className="text-center py-20 text-muted-foreground">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No scheduled calls</p>
                <p className="text-sm mt-1">Schedule a call and invite your team in advance</p>
                <Button variant="outline" className="mt-4 rounded-xl gap-2" onClick={() => setShowSchedule(true)}>
                  <Calendar className="w-4 h-4" /> Schedule a Call
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {scheduledRooms.map(room => (
                  <RoomCard key={room.id} room={room} onJoin={joinRoom} onCopy={copyLink} onDelete={() => deleteRoom.mutate(room.id)} onInvite={() => setInviteRoom(room)} scheduled />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}

      {/* Create room dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Create Video Room</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <Input
              placeholder="Room name (e.g. Weekly Managers Call)"
              value={roomName}
              onChange={e => setRoomName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && createRoom()}
              className="rounded-xl"
              autoFocus
            />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button className="flex-1 rounded-xl gap-2" onClick={createRoom} disabled={!roomName.trim() || creating}>
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
                {creating ? "Creating…" : "Create & Join"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Schedule call dialog */}
      <Dialog open={showSchedule} onOpenChange={setShowSchedule}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Schedule a Video Call</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label>Call Name</Label>
              <Input placeholder="e.g. Monday Managers Meeting" value={scheduleForm.name}
                onChange={e => setScheduleForm(p => ({ ...p, name: e.target.value }))} className="rounded-xl" autoFocus />
            </div>

            {/* Date & Time Picker */}
            <div className="space-y-1.5">
              <Label>Date & Time</Label>
              <Button variant="outline" className="w-full rounded-xl justify-start text-left font-normal" onClick={() => setShowDatePicker(true)}>
                <Calendar className="w-4 h-4 mr-2" />
                {scheduleForm.scheduled_at 
                  ? format(new Date(scheduleForm.scheduled_at), "MMM d, yyyy 'at' h:mm a")
                  : "Pick date and time"}
              </Button>

              {showDatePicker && (
                <div className="border border-border rounded-xl p-4 space-y-3 bg-card">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Select Date</p>
                    <CalendarComponent
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      disabled={d => d < new Date()}
                      className="rounded-lg border border-border"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Select Time</p>
                    <Input type="time" value={selectedTime} onChange={e => setSelectedTime(e.target.value)} className="rounded-xl" />
                  </div>
                  <Button className="w-full rounded-xl gap-2" onClick={handleDateTimeOK} disabled={!selectedDate || !selectedTime}>
                    <Check className="w-4 h-4" /> OK
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Description (optional)</Label>
              <Input placeholder="Agenda or notes..." value={scheduleForm.description}
                onChange={e => setScheduleForm(p => ({ ...p, description: e.target.value }))} className="rounded-xl" />
            </div>

            <div className="space-y-1.5">
              <Label>Invite Attendees (optional)</Label>
              <Input placeholder="email@example.com, another@email.com" value={scheduleForm.invite_emails}
                onChange={e => setScheduleForm(p => ({ ...p, invite_emails: e.target.value }))} className="rounded-xl" />
              {emailSuggestions.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Recently used:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {emailSuggestions.map(email => (
                      <button
                        key={email}
                        onClick={() => {
                          const current = scheduleForm.invite_emails.split(",").map(e => e.trim());
                          if (!current.includes(email)) {
                            setScheduleForm(p => ({ 
                              ...p, 
                              invite_emails: [...current, email].filter(e => e).join(", ") 
                            }));
                          }
                        }}
                        className="text-xs bg-primary/10 hover:bg-primary/20 text-primary px-2 py-1 rounded-lg transition-colors"
                      >
                        {email}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setShowSchedule(false)}>Cancel</Button>
              <Button className="flex-1 rounded-xl gap-2" onClick={scheduleRoom}
                disabled={!scheduleForm.name.trim() || !scheduleForm.scheduled_at || schedulingRoom}>
                {schedulingRoom ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calendar className="w-4 h-4" />}
                Schedule
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invite dialog */}
      <Dialog open={!!inviteRoom} onOpenChange={() => { setInviteRoom(null); setInviteEmail(""); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Invite to "{inviteRoom?.name}"</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="bg-muted rounded-xl p-3 space-y-1">
              <p className="text-xs text-muted-foreground font-medium">Room link</p>
              <p className="text-xs text-foreground break-all font-mono">{inviteRoom?.daily_room_url}</p>
              <Button size="sm" variant="ghost" className="gap-1.5 h-7 text-xs mt-1" onClick={() => copyLink(inviteRoom?.daily_room_url)}>
                <Copy className="w-3 h-3" /> Copy link
              </Button>
            </div>
            <div className="relative flex items-center gap-3">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground uppercase tracking-wide">or invite by email</span>
              <div className="flex-1 h-px bg-border" />
            </div>
            <div className="space-y-1.5">
              <Label>Email address</Label>
              <Input placeholder="team@restaurant.com" value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendInvite()}
                className="rounded-xl" autoFocus />
            </div>
            <Button className="w-full rounded-xl gap-2" onClick={sendInvite} disabled={!inviteEmail.trim() || sendingInvite}>
              {sendingInvite ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Send Invite
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RoomCard({ room, onJoin, onCopy, onDelete, onInvite, scheduled }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3 hover:border-primary/40 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
            {scheduled ? <Calendar className="w-4 h-4 text-primary" /> : <Video className="w-4 h-4 text-primary" />}
          </div>
          <div>
            <p className="font-semibold text-foreground leading-tight">{room.name}</p>
            {room.created_by_name && (
              <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                <Users className="w-3 h-3" /> {room.created_by_name}
              </p>
            )}
          </div>
        </div>
        <Badge variant={room.status === "active" ? "default" : "secondary"} className="shrink-0 text-xs">
          {room.status}
        </Badge>
      </div>

      {room.description && <p className="text-xs text-muted-foreground">{room.description}</p>}

      <p className="text-xs text-muted-foreground flex items-center gap-1">
        <Clock className="w-3 h-3" />
        {room.scheduled_at
          ? `Scheduled: ${format(new Date(room.scheduled_at), "MMM d, h:mm a")}`
          : format(new Date(room.created_date), "MMM d, h:mm a")}
      </p>

      <div className="flex gap-2 mt-auto pt-1 flex-wrap">
        <Button size="sm" className="flex-1 rounded-xl gap-1.5" onClick={() => onJoin(room)}>
          <Video className="w-3.5 h-3.5" /> Join
        </Button>
        <Button size="sm" variant="outline" className="rounded-xl px-2.5" onClick={() => onInvite(room)} title="Invite">
          <UserPlus className="w-3.5 h-3.5" />
        </Button>
        <Button size="sm" variant="outline" className="rounded-xl px-2.5" onClick={() => onCopy(room.daily_room_url)} title="Copy link">
          <Copy className="w-3.5 h-3.5" />
        </Button>
        <Button size="sm" variant="outline" className="rounded-xl px-2.5" asChild>
          <a href={room.daily_room_url} target="_blank" rel="noopener noreferrer" title="Open in new tab">
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </Button>
        <Button size="sm" variant="ghost" className="rounded-xl px-2.5 text-destructive hover:text-destructive" onClick={() => onDelete(room.id)}>
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}