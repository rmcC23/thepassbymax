import { useState, useRef, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, Video, Users, FileText, CheckSquare, Clock,
  Plus, Sparkles, Loader2, CheckCircle2, Circle, Play,
  X, Mail, Send, MessageSquare, StopCircle, Dot
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import MaxAIPanel from "@/components/meetings/MaxAIPanel";

// ── Chat message type ──────────────────────────────────────────────
// We reuse MeetingNote with note_type = "general_note" as chat messages

function ChatBubble({ note, isOwn }) {
  return (
    <div className={cn("flex items-end gap-2 max-w-[80%]", isOwn ? "ml-auto flex-row-reverse" : "")}>
      <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-[11px] font-bold text-primary shrink-0">
        {(note.author_name || "?").slice(0, 2).toUpperCase()}
      </div>
      <div>
        {!isOwn && <p className="text-[10px] text-muted-foreground mb-0.5 px-1">{note.author_name}</p>}
        <div className={cn(
          "px-3 py-2 rounded-2xl text-sm leading-relaxed",
          isOwn ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-card border border-border rounded-bl-sm"
        )}>
          {note.content}
        </div>
      </div>
    </div>
  );
}

// ── Participants panel ─────────────────────────────────────────────
function ParticipantsPanel({ attendees, meeting }) {
  const invited = meeting.invited_roles || [];
  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-border shrink-0">
        <p className="text-sm font-semibold">Participants</p>
        <p className="text-xs text-muted-foreground">
          {attendees.filter(a => a.attended).length} joined · {attendees.length} invited
        </p>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {attendees.length === 0 && invited.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">No participants yet</p>
        ) : null}
        {attendees.map(a => (
          <div key={a.id} className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-muted/40 transition-colors">
            <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-xs font-bold text-primary shrink-0">
              {(a.user_name || "?").slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{a.user_name}</p>
              <p className="text-[10px] text-muted-foreground capitalize">{a.user_role?.replace("_", " ")}</p>
            </div>
            {a.attended
              ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              : <Circle className="w-3.5 h-3.5 text-muted-foreground/40 shrink-0" />
            }
          </div>
        ))}
        {invited.length > 0 && (
          <div className="pt-2">
            <p className="text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wide px-2 mb-1">Invited Roles</p>
            {invited.map(r => (
              <div key={r} className="flex items-center gap-2 px-2 py-1 rounded-lg text-xs text-muted-foreground capitalize">
                <Dot className="w-4 h-4 shrink-0" /> {r.replace("_", " ")}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Action Items panel ─────────────────────────────────────────────
function ActionsPanel({ actionItems, onToggle, onDelete, onAdd }) {
  const [input, setInput] = useState({ content: "", assignee: "", due_date: "" });
  const open = actionItems.filter(a => a.action_item_status !== "done");
  const done = actionItems.filter(a => a.action_item_status === "done");

  const submit = () => {
    if (!input.content.trim()) return;
    onAdd(input);
    setInput({ content: "", assignee: "", due_date: "" });
  };

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-border shrink-0">
        <p className="text-sm font-semibold">Action Items</p>
        <p className="text-xs text-muted-foreground">{open.length} open · {done.length} done</p>
      </div>

      {/* Add new */}
      <div className="p-3 border-b border-border shrink-0 space-y-2">
        <Input placeholder="New action item…" value={input.content}
          onChange={e => setInput(p => ({ ...p, content: e.target.value }))}
          onKeyDown={e => e.key === "Enter" && submit()}
          className="h-8 text-sm rounded-xl" />
        <div className="flex gap-2">
          <Input placeholder="Assign to" value={input.assignee}
            onChange={e => setInput(p => ({ ...p, assignee: e.target.value }))}
            className="h-7 text-xs rounded-lg flex-1" />
          <Input type="date" value={input.due_date}
            onChange={e => setInput(p => ({ ...p, due_date: e.target.value }))}
            className="h-7 text-xs rounded-lg w-32" />
          <Button size="sm" className="h-7 px-2.5 rounded-lg" onClick={submit} disabled={!input.content.trim()}>
            <Plus className="w-3 h-3" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {[...open, ...done].map(item => (
          <div key={item.id} className={cn(
            "flex items-start gap-2 p-2.5 rounded-lg border transition-all group",
            item.action_item_status === "done" ? "border-border/40 opacity-50" : "border-border bg-card"
          )}>
            <button onClick={() => onToggle(item)} className="mt-0.5 shrink-0">
              {item.action_item_status === "done"
                ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                : <Circle className="w-4 h-4 text-muted-foreground" />}
            </button>
            <div className="flex-1 min-w-0">
              <p className={cn("text-sm", item.action_item_status === "done" && "line-through")}>{item.content}</p>
              {(item.action_item_assignee || item.action_item_due_date) && (
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {item.action_item_assignee && `@${item.action_item_assignee}`}
                  {item.action_item_due_date && ` · Due ${format(parseISO(item.action_item_due_date), "MMM d")}`}
                </p>
              )}
            </div>
            <button onClick={() => onDelete(item.id)}
              className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive p-0.5 transition-all">
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
        {actionItems.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-6">No action items yet</p>
        )}
      </div>
    </div>
  );
}

// ── Notes / Summary panel ─────────────────────────────────────────
function NotesPanel({ notes, aiSummary, onAddNote, onDelete, onGenerateSummary, generatingAI, isDone, onSendNotes }) {
  const [input, setInput] = useState("");
  const submit = () => {
    if (!input.trim()) return;
    onAddNote(input.trim());
    setInput("");
  };
  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-border shrink-0 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">Notes</p>
          <p className="text-xs text-muted-foreground">{notes.length} notes</p>
        </div>
        <div className="flex gap-1.5">
          <Button size="sm" variant="outline" className="h-7 px-2.5 rounded-lg gap-1.5 text-xs" onClick={onGenerateSummary} disabled={generatingAI}>
            {generatingAI ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-primary" />}
            {generatingAI ? "…" : "Summarize"}
          </Button>
          {isDone && (
            <Button size="sm" variant="outline" className="h-7 px-2.5 rounded-lg text-xs gap-1.5" onClick={onSendNotes}>
              <Mail className="w-3 h-3" /> Email
            </Button>
          )}
        </div>
      </div>

      {aiSummary && (
        <div className="mx-3 mt-3 bg-primary/5 border border-primary/20 rounded-xl p-3 shrink-0">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <p className="text-xs font-semibold text-primary">AI Summary</p>
          </div>
          <p className="text-xs text-foreground/80 leading-relaxed">{aiSummary.content}</p>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {notes.map(n => (
          <div key={n.id} className="bg-card border border-border rounded-lg px-3 py-2 flex items-start gap-2 group">
            <div className="flex-1">
              <p className="text-sm">{n.content}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{n.author_name}</p>
            </div>
            <button onClick={() => onDelete(n.id)}
              className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive p-0.5 transition-all">
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
        {notes.length === 0 && <p className="text-xs text-muted-foreground text-center py-6">No notes yet</p>}
      </div>

      <div className="p-3 border-t border-border shrink-0 flex gap-2">
        <Input placeholder="Add a note…" value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && submit()} className="h-8 text-sm rounded-xl" />
        <Button size="sm" className="h-8 px-3 rounded-xl" onClick={submit} disabled={!input.trim()}>
          <Plus className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}

// ── Right Sidebar Tabs ─────────────────────────────────────────────
const RIGHT_TABS = [
  { id: "chat",       icon: MessageSquare, label: "Chat" },
  { id: "notes",      icon: FileText,      label: "Notes" },
  { id: "actions",    icon: CheckSquare,   label: "Tasks" },
  { id: "attendees",  icon: Users,         label: "People" },
  { id: "max",        icon: Sparkles,      label: "Max AI" },
];

// ── Main Component ─────────────────────────────────────────────────
export default function MeetingDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const chatEndRef = useRef(null);

  const [rightTab, setRightTab] = useState("chat");
  const [chatInput, setChatInput] = useState("");
  const [videoActive, setVideoActive] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [showRightPanel, setShowRightPanel] = useState(true);

  const { data: user } = useQuery({ queryKey: ["me"], queryFn: () => base44.auth.me() });

  const { data: meeting, isLoading } = useQuery({
    queryKey: ["meeting", id],
    queryFn: async () => (await base44.entities.Meeting.filter({ id }))[0],
    refetchInterval: 5000,
  });

  const { data: notes = [] } = useQuery({
    queryKey: ["meeting-notes", id],
    queryFn: () => base44.entities.MeetingNote.filter({ meeting_id: id }),
    refetchInterval: 3000,
  });

  const { data: attendees = [] } = useQuery({
    queryKey: ["meeting-attendees", id],
    queryFn: () => base44.entities.MeetingAttendee.filter({ meeting_id: id }),
  });

  const chatMessages = notes.filter(n => n.note_type === "general_note");
  const actionItems = notes.filter(n => n.note_type === "action_item");
  const meetingNotes = notes.filter(n => n.note_type === "decision");
  const aiSummary = notes.find(n => n.note_type === "ai_summary");

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages.length]);

  // ── Mutations ──
  const startMeeting = useMutation({
    mutationFn: () => base44.entities.Meeting.update(id, { status: "in_progress", actual_start: new Date().toISOString() }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["meeting", id] }); setVideoActive(true); toast.success("Meeting started"); },
  });

  const endMeeting = useMutation({
    mutationFn: () => base44.entities.Meeting.update(id, { status: "completed", actual_end: new Date().toISOString() }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["meeting", id] }); setVideoActive(false); toast.success("Meeting ended"); },
  });

  const sendChat = useMutation({
    mutationFn: (content) => base44.entities.MeetingNote.create({
      meeting_id: id, meeting_title: meeting?.title,
      note_type: "general_note", content,
      author_id: user?.id, author_name: user?.full_name || "Me",
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["meeting-notes", id] }); setChatInput(""); },
  });

  const addNote = useMutation({
    mutationFn: (content) => base44.entities.MeetingNote.create({
      meeting_id: id, meeting_title: meeting?.title,
      note_type: "decision", content,
      author_id: user?.id, author_name: user?.full_name || "Me",
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["meeting-notes", id] }),
  });

  const addAction = useMutation({
    mutationFn: ({ content, assignee, due_date }) => base44.entities.MeetingNote.create({
      meeting_id: id, meeting_title: meeting?.title,
      note_type: "action_item", content,
      action_item_assignee: assignee,
      action_item_due_date: due_date || undefined,
      action_item_priority: "normal",
      action_item_status: "open",
      author_id: user?.id, author_name: user?.full_name || "Me",
    }),
    onSuccess: async () => {
      qc.invalidateQueries({ queryKey: ["meeting-notes", id] });
      await base44.entities.Meeting.update(id, { action_items_count: (meeting?.action_items_count || 0) + 1 });
      qc.invalidateQueries({ queryKey: ["meeting", id] });
    },
  });

  const toggleAction = useMutation({
    mutationFn: (item) => base44.entities.MeetingNote.update(item.id, {
      action_item_status: item.action_item_status === "done" ? "open" : "done",
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["meeting-notes", id] }),
  });

  const deleteNote = useMutation({
    mutationFn: (noteId) => base44.entities.MeetingNote.delete(noteId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["meeting-notes", id] }),
  });

  const generateSummary = async () => {
    setGeneratingAI(true);
    const noteTexts = [...chatMessages, ...meetingNotes].map(n => n.content).join("\n");
    const actionTexts = actionItems.map(n => `- ${n.content} (${n.action_item_assignee || "unassigned"})`).join("\n");
    const prompt = `Summarize this meeting concisely in 3-4 sentences, then list key action items.

Meeting: ${meeting?.title}
Date: ${meeting?.scheduled_start ? format(parseISO(meeting.scheduled_start), "EEE MMM d 'at' h:mm a") : ""}
Notes: ${noteTexts || "None"}
Action Items: ${actionTexts || "None"}`;

    const result = await base44.integrations.Core.InvokeLLM({ prompt });
    const summaryText = typeof result === "string" ? result : "";
    if (aiSummary) {
      await base44.entities.MeetingNote.update(aiSummary.id, { content: summaryText });
    } else {
      await base44.entities.MeetingNote.create({
        meeting_id: id, meeting_title: meeting?.title,
        note_type: "ai_summary", content: summaryText,
        author_name: "Max AI", pinned: true,
      });
    }
    await base44.entities.Meeting.update(id, { notes_summary: summaryText });
    qc.invalidateQueries({ queryKey: ["meeting-notes", id] });
    qc.invalidateQueries({ queryKey: ["meeting", id] });
    setGeneratingAI(false);
    toast.success("Summary generated");
  };

  const sendNotes = async () => {
    const recipients = meeting?.invited_emails || [];
    if (!recipients.length) { toast.error("No email recipients"); return; }
    const body = `Meeting Notes: ${meeting.title}\n\n${aiSummary ? aiSummary.content + "\n\n" : ""}Action Items:\n${actionItems.map(n => `☐ ${n.content}${n.action_item_assignee ? " (@" + n.action_item_assignee + ")" : ""}`).join("\n") || "None"}`;
    for (const email of recipients) {
      await base44.integrations.Core.SendEmail({ to: email, subject: `Meeting Notes: ${meeting.title}`, body });
    }
    toast.success(`Notes sent to ${recipients.length} recipient${recipients.length > 1 ? "s" : ""}`);
  };

  if (isLoading) return (
    <div className="flex items-center justify-center h-screen"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
  );
  if (!meeting) return (
    <div className="flex items-center justify-center h-screen text-muted-foreground">Meeting not found</div>
  );

  const isLive = meeting.status === "in_progress";
  const isDone = meeting.status === "completed";
  const canJoin = isLive && meeting.daily_room_url;

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      {/* ── Top bar ── */}
      <div className="shrink-0 border-b border-border bg-card/95 backdrop-blur px-3 md:px-5 py-2.5 flex items-center gap-3">
        <Link to="/meetings">
          <Button variant="ghost" size="icon" className="rounded-xl h-8 w-8 shrink-0">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {isLive && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />}
            <h1 className="font-bold text-foreground text-sm md:text-base truncate">{meeting.title}</h1>
            <Badge className={cn("text-[10px] shrink-0 hidden md:inline-flex",
              isLive ? "bg-emerald-500/20 text-emerald-400" :
              isDone ? "bg-muted text-muted-foreground" :
              "bg-blue-500/20 text-blue-400"
            )}>
              {isLive ? "Live" : meeting.status}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground hidden md:block">
            {meeting.scheduled_start ? format(parseISO(meeting.scheduled_start), "EEE, MMM d · h:mm a") : ""}{meeting.duration_minutes ? ` · ${meeting.duration_minutes}m` : ""}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {!isLive && !isDone && (
            <Button size="sm" className="gap-1.5 rounded-xl h-8 bg-emerald-600 hover:bg-emerald-700"
              onClick={() => startMeeting.mutate()} disabled={startMeeting.isPending}>
              {startMeeting.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Start</span>
            </Button>
          )}
          {isLive && (
            <>
              {canJoin && !videoActive && (
                <Button size="sm" className="gap-1.5 rounded-xl h-8 bg-emerald-600 hover:bg-emerald-700"
                  onClick={() => setVideoActive(true)}>
                  <Video className="w-3.5 h-3.5" /> Join Video
                </Button>
              )}
              <Button size="sm" variant="destructive" className="gap-1.5 rounded-xl h-8"
                onClick={() => endMeeting.mutate()} disabled={endMeeting.isPending}>
                <StopCircle className="w-3.5 h-3.5" /> <span className="hidden sm:inline">End</span>
              </Button>
            </>
          )}
          {isDone && (
            <>
              <Button size="sm" variant="outline" className="gap-1.5 rounded-xl h-8" onClick={sendNotes}>
                <Mail className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Send Notes</span>
              </Button>
              <Button size="sm" className="gap-1.5 rounded-xl h-8 bg-primary/20 text-primary hover:bg-primary/30 border border-primary/30 hidden sm:flex"
                onClick={() => { setRightTab("max"); setShowRightPanel(true); }}>
                <Sparkles className="w-3.5 h-3.5" /> Max AI
              </Button>
            </>
          )}
          {/* Toggle right panel */}
          <Button size="sm" variant={showRightPanel ? "secondary" : "ghost"} className="rounded-xl h-8 w-8 p-0 hidden md:flex"
            onClick={() => setShowRightPanel(p => !p)}>
            <MessageSquare className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex-1 flex min-h-0 overflow-hidden">

        {/* Left: Video / Pre-join */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {videoActive && meeting.daily_room_url ? (
            <iframe
              src={meeting.daily_room_url}
              allow="camera; microphone; display-capture; autoplay; clipboard-write"
              allowFullScreen
              className="flex-1 w-full border-0"
              title={meeting.title}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 gap-5 overflow-y-auto">
              {/* Avatar / icon */}
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                <Video className="w-9 h-9 text-primary" />
              </div>
              <div className="text-center">
                <h2 className="text-xl font-bold">{meeting.title}</h2>
                <p className="text-muted-foreground text-sm mt-1">
                  {meeting.scheduled_start ? format(parseISO(meeting.scheduled_start), "EEEE, MMMM d 'at' h:mm a") : ""}
                </p>
              </div>

              {/* Agenda */}
              {meeting.agenda && (
                <div className="w-full max-w-md bg-card border border-border rounded-xl p-4">
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Agenda</p>
                  <div className="prose prose-sm prose-invert max-w-none">
                    <ReactMarkdown>{meeting.agenda}</ReactMarkdown>
                  </div>
                </div>
              )}

              {/* Attendee avatars */}
              {attendees.length > 0 && (
                <div className="flex items-center gap-1">
                  {attendees.slice(0, 5).map(a => (
                    <div key={a.id} className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-xs font-bold text-primary border-2 border-background -ml-1 first:ml-0">
                      {(a.user_name || "?").slice(0, 2).toUpperCase()}
                    </div>
                  ))}
                  {attendees.length > 5 && (
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-bold -ml-1">
                      +{attendees.length - 5}
                    </div>
                  )}
                </div>
              )}

              {/* CTA */}
              {!isDone && meeting.daily_room_url && (
                <Button className="gap-2 px-8 h-11 text-base font-semibold bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
                  onClick={() => { if (!isLive) startMeeting.mutate(); else setVideoActive(true); }}>
                  <Video className="w-5 h-5" /> {isLive ? "Join Video" : "Start Meeting"}
                </Button>
              )}

              {isDone && (
                <div className="text-center space-y-3">
                  <div className="text-sm text-muted-foreground">
                    <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                    Meeting completed
                    {meeting.actual_start && meeting.actual_end && (
                      <> · {Math.round((new Date(meeting.actual_end) - new Date(meeting.actual_start)) / 60000)} min</>
                    )}
                  </div>
                  <button
                    onClick={() => { setRightTab("max"); setShowRightPanel(true); }}
                    className="flex items-center gap-2 px-4 py-2.5 bg-primary/10 border border-primary/30 rounded-2xl hover:bg-primary/20 transition-colors text-sm font-medium text-primary"
                  >
                    <Sparkles className="w-4 h-4" />
                    Analyze with Max AI
                  </button>
                  {meeting.notes_summary && (
                    <div className="w-full max-w-md bg-card border border-border rounded-xl p-4 text-left">
                      <div className="flex items-center gap-1.5 mb-2">
                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                        <p className="text-xs font-semibold text-primary">AI Summary</p>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-4">{meeting.notes_summary}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Mobile bottom tabs */}
          <div className="md:hidden shrink-0 border-t border-border bg-card flex items-center justify-around px-2 py-1.5">
            {RIGHT_TABS.map(t => {
              const Icon = t.icon;
              const badge = t.id === "actions" ? actionItems.filter(a => a.action_item_status !== "done").length : 0;
              return (
                <button key={t.id} onClick={() => { setRightTab(t.id); setShowRightPanel(true); }}
                  className={cn("flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl relative",
                    rightTab === t.id && showRightPanel ? "text-primary" : "text-muted-foreground"
                  )}>
                  <Icon className="w-4.5 h-4.5" />
                  <span className="text-[10px]">{t.label}</span>
                  {badge > 0 && (
                    <span className="absolute top-0 right-1 w-4 h-4 bg-primary text-primary-foreground rounded-full text-[9px] flex items-center justify-center">{badge}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Right panel ── */}
        {showRightPanel && (
          <div className="w-full md:w-72 lg:w-80 border-l border-border bg-card flex flex-col shrink-0 absolute inset-0 md:relative md:inset-auto z-10 md:z-auto">
            {/* Right tab bar */}
            <div className="flex items-center border-b border-border shrink-0">
              {RIGHT_TABS.map(t => {
                const Icon = t.icon;
                const badge = t.id === "actions" ? actionItems.filter(a => a.action_item_status !== "done").length : 0;
                return (
                  <button key={t.id} onClick={() => setRightTab(t.id)}
                    className={cn(
                      "flex-1 flex flex-col items-center py-2 text-[10px] font-medium transition-colors relative border-b-2",
                      rightTab === t.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
                    )}>
                    <Icon className="w-3.5 h-3.5 mb-0.5" />
                    {t.label}
                    {badge > 0 && (
                      <span className="absolute top-1 right-2 w-3.5 h-3.5 bg-primary text-primary-foreground rounded-full text-[8px] flex items-center justify-center">{badge}</span>
                    )}
                  </button>
                );
              })}
              <button onClick={() => setShowRightPanel(false)} className="p-2 text-muted-foreground hover:text-foreground md:hidden">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Right tab content */}
            <div className="flex-1 min-h-0 overflow-hidden">
              {rightTab === "chat" && (
                <div className="h-full flex flex-col">
                  <div className="flex-1 overflow-y-auto p-3 space-y-3">
                    {chatMessages.length === 0 && (
                      <div className="text-center py-10">
                        <MessageSquare className="w-8 h-8 text-muted-foreground/20 mx-auto mb-2" />
                        <p className="text-xs text-muted-foreground">No messages yet. Say hello!</p>
                      </div>
                    )}
                    {chatMessages.map(m => (
                      <ChatBubble key={m.id} note={m} isOwn={m.author_id === user?.id} />
                    ))}
                    <div ref={chatEndRef} />
                  </div>
                  <div className="p-3 border-t border-border shrink-0 flex gap-2">
                    <Input
                      placeholder="Message…"
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter" && chatInput.trim()) sendChat.mutate(chatInput.trim()); }}
                      className="h-9 rounded-xl text-sm"
                    />
                    <Button size="sm" className="h-9 w-9 p-0 rounded-xl shrink-0"
                      onClick={() => chatInput.trim() && sendChat.mutate(chatInput.trim())}
                      disabled={sendChat.isPending || !chatInput.trim()}>
                      {sendChat.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              )}

              {rightTab === "notes" && (
                <NotesPanel
                  notes={meetingNotes}
                  aiSummary={aiSummary}
                  onAddNote={(c) => addNote.mutate(c)}
                  onDelete={(nid) => deleteNote.mutate(nid)}
                  onGenerateSummary={generateSummary}
                  generatingAI={generatingAI}
                  isDone={isDone}
                  onSendNotes={sendNotes}
                />
              )}

              {rightTab === "actions" && (
                <ActionsPanel
                  actionItems={actionItems}
                  onToggle={(i) => toggleAction.mutate(i)}
                  onDelete={(nid) => deleteNote.mutate(nid)}
                  onAdd={(data) => addAction.mutate(data)}
                />
              )}

              {rightTab === "attendees" && (
                <ParticipantsPanel attendees={attendees} meeting={meeting} />
              )}

              {rightTab === "max" && (
                <MaxAIPanel
                  meeting={meeting}
                  notes={notes}
                  attendees={attendees}
                  onSummaryGenerated={async (text) => {
                    if (aiSummary) {
                      await base44.entities.MeetingNote.update(aiSummary.id, { content: text });
                    } else {
                      await base44.entities.MeetingNote.create({
                        meeting_id: id, meeting_title: meeting?.title,
                        note_type: "ai_summary", content: text,
                        author_name: "Max AI", pinned: true,
                      });
                    }
                    await base44.entities.Meeting.update(id, { notes_summary: text });
                    qc.invalidateQueries({ queryKey: ["meeting-notes", id] });
                    qc.invalidateQueries({ queryKey: ["meeting", id] });
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}