/**
 * MaxProactiveAlerts
 * Displays Max's autonomous alerts as a live feed panel.
 * Max "speaks up" when he detects issues, with voice + visual.
 */
import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import { X, Volume2, VolumeX, ArrowRight, Zap, Bell } from "lucide-react";
import { subscribeToAlerts, SEVERITY, CATEGORY_ICON, startProactiveEngine, stopProactiveEngine } from "@/lib/maxProactiveEngine";
import { speakWithMax, stopMax } from "@/lib/maxVoiceEngine";

const SEVERITY_STYLES = {
  info:     { border: "rgba(56,189,248,0.35)",  bg: "rgba(56,189,248,0.07)",  dot: "#38BDF8", label: "INFO" },
  warning:  { border: "rgba(250,204,21,0.35)",  bg: "rgba(250,204,21,0.07)",  dot: "#FACC15", label: "HEADS UP" },
  critical: { border: "rgba(255,77,122,0.45)",  bg: "rgba(255,77,122,0.08)",  dot: "#FF4D7A", label: "ACTION NEEDED" },
};

function AlertCard({ alert, onDismiss, voiceEnabled }) {
  const s = SEVERITY_STYLES[alert.severity] || SEVERITY_STYLES.info;
  const [speaking, setSpeaking] = useState(false);

  const handleSpeak = () => {
    if (speaking) { stopMax(); setSpeaking(false); return; }
    const voiceId = localStorage.getItem("maxVoice") || "el_adam";
    const emotion = alert.severity === "critical" ? "urgent"
                  : alert.severity === "warning"  ? "professional"
                  : "friendly";
    setSpeaking(true);
    speakWithMax(`${alert.title}. ${alert.message}`, {
      voiceId,
      emotion,
      onEnd:   () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 40, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, scale: 0.94 }}
      transition={{ type: "spring", stiffness: 300, damping: 28 }}
      className="relative rounded-xl p-3.5"
      style={{ background: s.bg, border: `1px solid ${s.border}` }}
    >
      {/* Header */}
      <div className="flex items-start gap-2.5 mb-2">
        <span className="text-base shrink-0 mt-0.5">{CATEGORY_ICON[alert.category] || "⚡"}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="w-1.5 h-1.5 rounded-full shrink-0 animate-pulse" style={{ background: s.dot }} />
            <span className="text-[9px] tracking-wider font-bold uppercase" style={{ color: s.dot }}>
              {s.label}
            </span>
          </div>
          <p className="text-xs font-semibold leading-snug" style={{ color: "#E2F0FF" }}>
            {alert.title}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {voiceEnabled && (
            <button onClick={handleSpeak}
              className="w-6 h-6 rounded-lg flex items-center justify-center transition-all hover:opacity-80"
              style={{ background: speaking ? "rgba(0,229,255,0.2)" : "rgba(56,189,248,0.1)", color: "#38BDF8" }}
              title={speaking ? "Stop" : "Hear this alert"}>
              {speaking
                ? <VolumeX className="w-3 h-3" />
                : <Volume2 className="w-3 h-3" />}
            </button>
          )}
          <button onClick={() => onDismiss(alert.key)}
            className="w-6 h-6 rounded-lg flex items-center justify-center hover:opacity-70 transition-opacity"
            style={{ color: "rgba(148,185,230,0.4)" }}>
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Message */}
      <p className="text-[11px] leading-relaxed mb-2.5 pl-7" style={{ color: "rgba(148,185,230,0.75)" }}>
        {alert.message}
      </p>

      {/* Action */}
      {alert.action && (
        <div className="pl-7">
          <Link to={alert.action.path}
            className="inline-flex items-center gap-1 text-[10px] font-semibold hover:opacity-80 transition-opacity"
            style={{ color: s.dot }}>
            {alert.action.label} <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      )}
    </motion.div>
  );
}

export default function MaxProactiveAlerts({ collapsed = false }) {
  const [alerts, setAlerts] = useState([]);
  const [dismissed, setDismissed] = useState(new Set());
  const [voiceEnabled, setVoiceEnabled] = useState(
    () => localStorage.getItem("maxProactiveVoice") !== "false"
  );
  const [expanded, setExpanded] = useState(true);
  const hasSpokeRef = useRef(false);

  useEffect(() => {
    startProactiveEngine(5 * 60 * 1000); // poll every 5 min

    const unsub = subscribeToAlerts((newAlerts) => {
      setAlerts(prev => {
        const existingKeys = new Set(prev.map(a => a.key));
        const fresh = newAlerts.filter(a => !existingKeys.has(a.key));
        return [...fresh, ...prev].slice(0, 12); // keep max 12
      });

      // Auto-speak the most critical alert
      if (voiceEnabled && newAlerts.length > 0 && !hasSpokeRef.current) {
        hasSpokeRef.current = true;
        const critical = newAlerts.find(a => a.severity === "critical") || newAlerts[0];
        const voiceId = localStorage.getItem("maxVoice") || "el_adam";
        const emotion = critical.severity === "critical" ? "urgent" : "professional";
        speakWithMax(`Hey — heads up. ${critical.title}. ${critical.message}`, {
          voiceId,
          emotion,
          onEnd: () => { hasSpokeRef.current = false; },
          onError: () => { hasSpokeRef.current = false; },
        });
      }
    });

    return () => {
      unsub();
      stopProactiveEngine();
    };
  }, []);

  const handleDismiss = (key) => {
    setDismissed(prev => new Set([...prev, key]));
    setAlerts(prev => prev.filter(a => a.key !== key));
  };

  const toggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    localStorage.setItem("maxProactiveVoice", next ? "true" : "false");
    if (!next) stopMax();
  };

  const visibleAlerts = alerts.filter(a => !dismissed.has(a.key));
  const criticalCount = visibleAlerts.filter(a => a.severity === "critical").length;
  const warningCount  = visibleAlerts.filter(a => a.severity === "warning").length;

  if (collapsed) {
    // Compact badge mode for sidebar / small contexts
    if (visibleAlerts.length === 0) return null;
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl"
        style={{ background: "rgba(255,77,122,0.1)", border: "1px solid rgba(255,77,122,0.25)" }}>
        <Bell className="w-3.5 h-3.5" style={{ color: "#FF4D7A" }} />
        <span className="text-[11px] font-bold" style={{ color: "#FF4D7A" }}>{visibleAlerts.length}</span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden"
      style={{
        background: "rgba(8,21,47,0.75)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(56,189,248,0.1)",
        boxShadow: "0 4px 24px rgba(0,0,0,0.3)",
      }}>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3"
        style={{ borderBottom: "1px solid rgba(56,189,248,0.08)" }}>
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5" style={{ color: "#00E5FF" }} />
          <span className="text-[10px] tracking-[0.3em] uppercase font-semibold" style={{ color: "#00E5FF" }}>
            MAX WATCHDOG
          </span>
          {visibleAlerts.length > 0 && (
            <div className="flex items-center gap-1">
              {criticalCount > 0 && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: "rgba(255,77,122,0.2)", color: "#FF4D7A" }}>
                  {criticalCount} critical
                </span>
              )}
              {warningCount > 0 && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: "rgba(250,204,21,0.15)", color: "#FACC15" }}>
                  {warningCount} warnings
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px]" style={{ color: "rgba(148,185,230,0.35)" }}>
            {visibleAlerts.length === 0 ? "All clear" : `${visibleAlerts.length} alert${visibleAlerts.length > 1 ? "s" : ""}`}
          </span>
          <button onClick={toggleVoice}
            className="w-6 h-6 rounded-lg flex items-center justify-center hover:opacity-80 transition-opacity"
            style={{ color: voiceEnabled ? "#00E5FF" : "rgba(148,185,230,0.3)" }}
            title={voiceEnabled ? "Mute Max alerts" : "Unmute Max alerts"}>
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button onClick={() => setExpanded(e => !e)}
            className="text-[10px] hover:opacity-70 transition-opacity"
            style={{ color: "rgba(148,185,230,0.4)" }}>
            {expanded ? "▲" : "▼"}
          </button>
        </div>
      </div>

      {/* Alert List */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden">
            <div className="p-3 space-y-2 max-h-80 overflow-y-auto">
              {visibleAlerts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 gap-2">
                  <span className="text-2xl">✅</span>
                  <p className="text-xs font-medium" style={{ color: "#4ADE80" }}>All systems clear</p>
                  <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.35)" }}>Max is watching — you'll hear from me if anything needs attention</p>
                </div>
              ) : (
                <AnimatePresence mode="popLayout">
                  {visibleAlerts.map(alert => (
                    <AlertCard
                      key={alert.key}
                      alert={alert}
                      onDismiss={handleDismiss}
                      voiceEnabled={voiceEnabled}
                    />
                  ))}
                </AnimatePresence>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}