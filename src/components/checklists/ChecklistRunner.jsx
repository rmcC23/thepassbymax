import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { X, Camera, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ChecklistRunner({ run, user, onClose, onUpdate }) {
  const [items, setItems] = useState((run.items || []).map(i => ({ ...i })));
  const [saving, setSaving] = useState(false);
  const [uploadingFor, setUploadingFor] = useState(null);
  const [justCompleted, setJustCompleted] = useState(false);

  const completedCount = items.filter(i => i.completed).length;
  const totalCount = items.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const allDone = totalCount > 0 && completedCount === totalCount;

  const saveItems = async (newItems) => {
    const newPct = totalCount > 0 ? Math.round((newItems.filter(i => i.completed).length / totalCount) * 100) : 0;
    const isNowComplete = newPct === 100;
    setSaving(true);
    const updated = await base44.entities.ChecklistRun.update(run.id, {
      items: newItems,
      completion_pct: newPct,
      status: isNowComplete ? "completed" : "in_progress",
      ...(isNowComplete ? {
        completed_at: new Date().toISOString(),
        completed_by_name: user?.full_name || "Staff",
      } : {}),
    });
    setSaving(false);
    onUpdate(updated);
    if (isNowComplete) setJustCompleted(true);
  };

  const toggleItem = async (idx) => {
    const item = items[idx];
    if (item.requires_photo && !item.photo_url && !item.completed) return;
    const newItems = items.map((it, i) => {
      if (i !== idx) return it;
      const nowCompleted = !it.completed;
      return {
        ...it,
        completed: nowCompleted,
        completed_at: nowCompleted ? new Date().toISOString() : null,
        completed_by_name: nowCompleted ? (user?.full_name || "Staff") : null,
      };
    });
    setItems(newItems);
    await saveItems(newItems);
  };

  const handlePhotoUpload = async (idx, file) => {
    setUploadingFor(idx);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    const newItems = items.map((it, i) => {
      if (i !== idx) return it;
      return {
        ...it,
        photo_url: file_url,
        completed: true,
        completed_at: new Date().toISOString(),
        completed_by_name: user?.full_name || "Staff",
      };
    });
    setItems(newItems);
    setUploadingFor(null);
    await saveItems(newItems);
  };

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      {/* Header */}
      <div className="bg-card border-b border-border px-4 py-4 flex items-center gap-3 shrink-0">
        <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted transition-colors shrink-0">
          <X className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-foreground truncate text-base">{run.template_name}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{completedCount} of {totalCount} tasks done</p>
        </div>
        {saving && <span className="text-xs text-muted-foreground shrink-0 animate-pulse">Saving…</span>}
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-muted shrink-0">
        <div
          className={`h-full transition-all duration-500 ${allDone ? "bg-green-500" : "bg-primary"}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Completion banner */}
      {justCompleted && (
        <div className="bg-green-500/15 border-b border-green-500/30 px-4 py-3 flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center shrink-0">
            <Check className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-green-500">Checklist Complete!</p>
            <p className="text-xs text-muted-foreground">All tasks finished · {format(new Date(), "h:mm a")}</p>
          </div>
        </div>
      )}

      {/* Items */}
      <div className="flex-1 overflow-y-auto">
        {items.length === 0 && (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            No items in this checklist
          </div>
        )}
        <div className="divide-y divide-border">
          {items.map((item, idx) => (
            <div key={item.id || idx} className={`px-4 py-5 transition-colors ${item.completed ? "bg-green-500/5" : ""}`}>
              <div className="flex items-start gap-4">
                {/* Big tap-target button */}
                <button
                  onClick={() => !item.requires_photo && toggleItem(idx)}
                  disabled={item.requires_photo && !item.photo_url && !item.completed}
                  className={`w-14 h-14 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200 active:scale-95 ${
                    item.completed
                      ? "bg-green-500 border-green-500 shadow-lg shadow-green-500/30"
                      : item.requires_photo
                      ? "border-dashed border-amber-500/50 bg-amber-500/5"
                      : "border-border bg-card hover:border-primary hover:bg-primary/5"
                  }`}
                >
                  {item.completed
                    ? <Check className="w-7 h-7 text-white" />
                    : item.requires_photo
                    ? <Camera className="w-5 h-5 text-amber-500/70" />
                    : null
                  }
                </button>

                <div className="flex-1 min-w-0 pt-1">
                  <p className={`font-semibold text-base leading-snug ${item.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{item.description}</p>
                  )}
                  {item.completed && item.completed_by_name && (
                    <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
                      <Check className="w-3 h-3 text-green-500" />
                      {item.completed_by_name}
                      {item.completed_at ? ` · ${format(new Date(item.completed_at), "h:mm a")}` : ""}
                    </p>
                  )}
                  {item.photo_url && (
                    <div className="mt-3">
                      <img src={item.photo_url} alt="Verification" className="rounded-xl max-h-40 object-cover border border-border" />
                    </div>
                  )}
                  {item.requires_photo && !item.photo_url && (
                    <label className="inline-flex mt-3 cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={e => e.target.files[0] && handlePhotoUpload(idx, e.target.files[0])}
                        disabled={uploadingFor === idx}
                      />
                      <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                        uploadingFor === idx
                          ? "bg-muted text-muted-foreground animate-pulse"
                          : "bg-amber-500/10 border-amber-500/30 text-amber-500 hover:bg-amber-500/20"
                      }`}>
                        <Camera className="w-4 h-4" />
                        {uploadingFor === idx ? "Uploading…" : "Take Photo to Complete"}
                      </div>
                    </label>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="bg-card border-t border-border px-4 py-4 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-muted-foreground">{pct}% complete</span>
          <span className="text-sm font-bold text-foreground">{completedCount}/{totalCount}</span>
        </div>
        {allDone ? (
          <Button className="w-full h-12 gap-2 bg-green-500 hover:bg-green-600 text-white text-base font-bold" onClick={onClose}>
            <Check className="w-5 h-5" /> Done — Close
          </Button>
        ) : (
          <Button variant="outline" className="w-full h-12 text-base" onClick={onClose}>
            Save and Continue Later
          </Button>
        )}
      </div>
    </div>
  );
}