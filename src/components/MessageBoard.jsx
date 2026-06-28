import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Pin, Trash2, PlusCircle, X, MessageSquare } from "lucide-react";
import { format } from "date-fns";

export default function MessageBoard() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", message: "", pinned: false });

  const { data: announcements = [] } = useQuery({
    queryKey: ["announcements"],
    queryFn: () => base44.entities.Announcement.list("-pinned,-created_date", 20),
  });

  const create = useMutation({
    mutationFn: (data) => base44.entities.Announcement.create({ ...data, posted_by: user?.full_name || "Admin" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      setForm({ title: "", message: "", pinned: false });
      setShowForm(false);
    },
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.Announcement.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["announcements"] }),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) return;
    create.mutate(form);
  };

  return (
    <div className="bg-card rounded-2xl border border-border p-5 space-y-4 h-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-primary" />
          <h2 className="font-display text-lg font-bold text-foreground">Message Board</h2>
          {announcements.length > 0 && (
            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">{announcements.length}</span>
          )}
        </div>
        {isAdmin && (
          <Button size="sm" variant="outline" className="gap-1.5 rounded-xl" onClick={() => setShowForm((v) => !v)}>
            {showForm ? <X className="w-3.5 h-3.5" /> : <PlusCircle className="w-3.5 h-3.5" />}
            {showForm ? "Cancel" : "Post Message"}
          </Button>
        )}
      </div>

      {/* Post form (admin only) */}
      {isAdmin && showForm && (
        <form onSubmit={handleSubmit} className="bg-muted/50 rounded-xl p-4 space-y-3 border border-border/50">
          <input
            className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="Title (e.g. Weekend Prep Schedule)"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
          <textarea
            className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none"
            placeholder="Write your message for the team..."
            rows={3}
            value={form.message}
            onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                className="rounded"
                checked={form.pinned}
                onChange={(e) => setForm((f) => ({ ...f, pinned: e.target.checked }))}
              />
              <Pin className="w-3.5 h-3.5" /> Pin to top
            </label>
            <Button type="submit" size="sm" className="rounded-xl" disabled={create.isPending}>
              {create.isPending ? "Posting..." : "Post"}
            </Button>
          </div>
        </form>
      )}

      {/* Announcements list */}
      {announcements.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">
          <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <p>No messages yet. {isAdmin ? "Post one for your team!" : "Check back later."}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className={`rounded-xl p-4 border transition-colors ${a.pinned ? "bg-primary/5 border-primary/20" : "bg-muted/40 border-border/50"}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    {a.pinned && <Pin className="w-3 h-3 text-primary shrink-0" />}
                    <span className="font-semibold text-sm text-foreground">{a.title}</span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{a.message}</p>
                  <p className="text-xs text-muted-foreground/60 mt-2">
                    Posted by {a.posted_by || "Admin"} &middot; {a.created_date ? format(new Date(a.created_date), "MMM d, yyyy") : ""}
                  </p>
                </div>
                {isAdmin && (
                  <button onClick={() => remove.mutate(a.id)} className="text-muted-foreground hover:text-destructive transition-colors shrink-0 mt-0.5">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}