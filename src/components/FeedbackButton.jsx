import { useState, useRef } from "react";
import { MessageSquarePlus, X, Send, Loader2, CheckCircle2, Camera } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

export default function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [what, setWhat] = useState("");
  const [trying, setTrying] = useState("");
  const [screenshot, setScreenshot] = useState(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const fileRef = useRef();

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setScreenshot(reader.result);
    reader.readAsDataURL(file);
  }

  async function handleSend() {
    if (!what.trim()) return;
    setSending(true);
    try {
      const user = await base44.auth.me();
      await base44.entities.SupportTicket.create({
        subject: "Beta Feedback",
        category: "feedback",
        description: `What happened: ${what}\n\nWhat I was trying to do: ${trying}`,
        status: "open",
        priority: "normal",
        user_email: user?.email || "",
        user_name: user?.full_name || "Beta User",
        page_url: window.location.pathname,
      });
      setSent(true);
      setTimeout(() => {
        setSent(false);
        setOpen(false);
        setWhat("");
        setTrying("");
        setScreenshot(null);
      }, 2000);
    } catch {
      toast.error("Could not send feedback. Please try again.");
    }
    setSending(false);
  }

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-4 md:bottom-6 z-40 flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-full shadow-lg transition-all hover:scale-105 active:scale-95"
        style={{
          background: "rgba(250,204,21,0.12)",
          border: "1px solid rgba(250,204,21,0.3)",
          color: "rgba(250,204,21,0.9)",
          backdropFilter: "blur(8px)",
        }}
        title="Send Feedback"
      >
        <MessageSquarePlus className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Feedback</span>
      </button>

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          style={{ background: "rgba(5,11,30,0.7)", backdropFilter: "blur(8px)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-5 space-y-4"
            style={{
              background: "rgba(8,21,47,0.98)",
              border: "1px solid rgba(250,204,21,0.2)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
            }}
          >
            {sent ? (
              <div className="text-center py-4 space-y-2">
                <CheckCircle2 className="w-8 h-8 mx-auto" style={{ color: "#4ADE80" }} />
                <p className="font-semibold" style={{ color: "#E2F0FF" }}>Thanks for the feedback!</p>
                <p className="text-xs" style={{ color: "rgba(148,185,230,0.5)" }}>It goes directly to our team.</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MessageSquarePlus className="w-4 h-4" style={{ color: "rgba(250,204,21,0.8)" }} />
                    <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>Send Feedback</p>
                  </div>
                  <button onClick={() => setOpen(false)} style={{ color: "rgba(148,185,230,0.4)" }} className="hover:opacity-70">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold mb-1 block" style={{ color: "rgba(148,185,230,0.7)" }}>
                      What happened? <span style={{ color: "rgba(250,204,21,0.8)" }}>*</span>
                    </label>
                    <textarea
                      rows={3}
                      value={what}
                      onChange={e => setWhat(e.target.value)}
                      placeholder="Describe what you saw or what went wrong..."
                      className="w-full rounded-xl px-3 py-2.5 text-sm resize-none outline-none"
                      style={{
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(56,189,248,0.15)",
                        color: "#E2F0FF",
                        fontFamily: "Inter",
                      }}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold mb-1 block" style={{ color: "rgba(148,185,230,0.7)" }}>
                      What were you trying to do?
                    </label>
                    <textarea
                      rows={2}
                      value={trying}
                      onChange={e => setTrying(e.target.value)}
                      placeholder="What were you expecting to happen?"
                      className="w-full rounded-xl px-3 py-2.5 text-sm resize-none outline-none"
                      style={{
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(56,189,248,0.15)",
                        color: "#E2F0FF",
                        fontFamily: "Inter",
                      }}
                    />
                  </div>

                  <div>
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
                    {screenshot ? (
                      <div className="relative">
                        <img src={screenshot} className="w-full rounded-xl max-h-24 object-cover" alt="screenshot" />
                        <button
                          onClick={() => setScreenshot(null)}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center"
                          style={{ background: "rgba(0,0,0,0.7)", color: "white" }}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => fileRef.current?.click()}
                        className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl w-full transition-all hover:opacity-80"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px dashed rgba(56,189,248,0.2)", color: "rgba(148,185,230,0.5)" }}
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Attach a screenshot (optional)
                      </button>
                    )}
                  </div>
                </div>

                <button
                  onClick={handleSend}
                  disabled={sending || !what.trim()}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all hover:opacity-80 disabled:opacity-40"
                  style={{ background: "rgba(250,204,21,0.15)", color: "rgba(250,204,21,0.9)", border: "1px solid rgba(250,204,21,0.25)" }}
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {sending ? "Sending..." : "Send Feedback"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}