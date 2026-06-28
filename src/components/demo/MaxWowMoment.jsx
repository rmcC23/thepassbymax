import { useState, useEffect, useRef } from "react";
import { Sparkles, X, TrendingUp, Clock, AlertTriangle, DollarSign, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { AnimatePresence } from "framer-motion";

const BRIEFING_LINES = [
  { delay: 0,    text: "Good morning, Joe.",                                                             type: "greeting" },
  { delay: 1200, text: "Labor is running 2.3% under budget.",                                           type: "good",    icon: "labor" },
  { delay: 2600, text: "Sales are projected at $4,812 today based on current pace.",                    type: "good",    icon: "sales" },
  { delay: 4100, text: "Two employees are approaching overtime — Ryan and Anthony.",                     type: "warn",    icon: "overtime" },
  { delay: 5400, text: "Dishwasher repair is scheduled for 9am. Kitchen opens at 10.",                  type: "info",    icon: "equipment" },
  { delay: 6500, text: "Anchovy and prosciutto are below par — order before Friday rush.",              type: "warn",    icon: "inventory" },
  { delay: 7600, text: "You have a full house this Friday and Saturday. 3 catering orders confirmed.",  type: "info",    icon: "calendar" },
  { delay: 8500, text: "Looking strong, Joe. Let's have a great day.",                                  type: "closing" },
];

function TypewriterText({ text, speed = 28 }) {
  const [displayed, setDisplayed] = useState("");

  useEffect(() => {
    setDisplayed("");
    let i = 0;
    const interval = setInterval(() => {
      if (i < text.length) {
        setDisplayed(text.slice(0, i + 1));
        i++;
      } else {
        clearInterval(interval);
      }
    }, speed);
    return () => clearInterval(interval);
  }, [text]);

  return <span>{displayed}<span className="animate-pulse">|</span></span>;
}

export default function MaxWowMoment({ onDismiss }) {
  const [visibleLines, setVisibleLines] = useState([]);
  const [dismissed, setDismissed] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    const timers = BRIEFING_LINES.map((line, i) =>
      setTimeout(() => {
        setVisibleLines(prev => [...prev, { ...line, key: i }]);
      }, line.delay)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [visibleLines]);

  // Speak via browser TTS
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const fullText = BRIEFING_LINES.map(l => l.text).join(" ");
    const utter = new SpeechSynthesisUtterance(fullText);
    utter.rate = 0.92;
    utter.pitch = 1.05;
    synth.cancel();
    synth.speak(utter);
    return () => synth.cancel();
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    window.speechSynthesis?.cancel();
    setTimeout(() => onDismiss?.(), 300);
  };

  const lineColor = (type) => {
    if (type === "greeting" || type === "closing") return "#00E5FF";
    if (type === "good") return "#4ADE80";
    if (type === "warn") return "#FACC15";
    return "#38BDF8";
  };

  const lineIcon = (icon) => {
    if (icon === "sales")     return <DollarSign className="w-3.5 h-3.5 shrink-0" />;
    if (icon === "labor")     return <TrendingUp className="w-3.5 h-3.5 shrink-0" />;
    if (icon === "overtime")  return <Clock className="w-3.5 h-3.5 shrink-0" />;
    if (icon === "inventory") return <AlertTriangle className="w-3.5 h-3.5 shrink-0" />;
    return <Sparkles className="w-3.5 h-3.5 shrink-0" />;
  };

  if (dismissed) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(5,11,30,0.92)", backdropFilter: "blur(12px)" }}
    >
      <div
        className="relative w-full max-w-lg rounded-3xl p-7 overflow-hidden"
        style={{
          background: "linear-gradient(135deg, rgba(8,21,47,0.98) 0%, rgba(5,11,30,0.99) 100%)",
          border: "1px solid rgba(0,229,255,0.2)",
          boxShadow: "0 0 60px rgba(0,229,255,0.08), 0 30px 80px rgba(0,0,0,0.6)",
        }}
      >
        {/* Ambient glow */}
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-5 pointer-events-none"
          style={{ background: "radial-gradient(circle, #00E5FF, transparent)", transform: "translate(30%, -30%)" }} />

        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-3">
            {/* Max avatar orb */}
            <div className="relative w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: "radial-gradient(circle, rgba(0,229,255,0.3), rgba(56,189,248,0.1))", border: "1px solid rgba(0,229,255,0.4)" }}>
              <Sparkles className="w-5 h-5" style={{ color: "#00E5FF" }} />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full animate-pulse"
                style={{ background: "#4ADE80", boxShadow: "0 0 6px #4ADE80" }} />
            </div>
            <div>
              <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "#00E5FF", fontFamily: "Inter" }}>MAX OS</p>
              <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.4)", fontFamily: "Inter" }}>Daily Executive Briefing</p>
            </div>
          </div>
          <button onClick={handleDismiss} className="w-7 h-7 rounded-full flex items-center justify-center transition-all hover:opacity-70"
            style={{ background: "rgba(255,255,255,0.05)", color: "rgba(148,185,230,0.5)" }}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Briefing lines */}
        <div className="space-y-3 min-h-[240px] max-h-[320px] overflow-y-auto pr-1 scrollbar-hide">
          {visibleLines.map((line, i) => (
            <div
              key={line.key}
              className="flex items-start gap-2.5 animate-fade-in"
              style={{ color: lineColor(line.type) }}
            >
              {line.type !== "greeting" && line.type !== "closing" && (
                <span className="mt-0.5 shrink-0">{lineIcon(line.icon)}</span>
              )}
              {(line.type === "greeting" || line.type === "closing") && (
                <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              )}
              <p
                className="text-sm leading-relaxed"
                style={{
                  fontFamily: "Inter",
                  fontWeight: line.type === "greeting" || line.type === "closing" ? 600 : 400,
                  color: lineColor(line.type),
                }}
              >
                {i === visibleLines.length - 1 ? (
                  <TypewriterText text={line.text} />
                ) : (
                  line.text
                )}
              </p>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Action footer */}
        {visibleLines.length >= BRIEFING_LINES.length && (
          <div className="mt-5 pt-4 border-t flex flex-wrap gap-2" style={{ borderColor: "rgba(56,189,248,0.1)" }}>
            <Link to="/labor-dashboard" onClick={handleDismiss}>
              <button className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg transition-all hover:opacity-80"
                style={{ background: "rgba(74,222,128,0.1)", color: "#4ADE80", border: "1px solid rgba(74,222,128,0.2)", fontFamily: "Inter" }}>
                View Labor <ChevronRight className="w-3 h-3" />
              </button>
            </Link>
            <Link to="/daily-sales" onClick={handleDismiss}>
              <button className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg transition-all hover:opacity-80"
                style={{ background: "rgba(0,229,255,0.08)", color: "#00E5FF", border: "1px solid rgba(0,229,255,0.18)", fontFamily: "Inter" }}>
                View Sales <ChevronRight className="w-3 h-3" />
              </button>
            </Link>
            <Link to="/inventory" onClick={handleDismiss}>
              <button className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg transition-all hover:opacity-80"
                style={{ background: "rgba(250,204,21,0.08)", color: "#FACC15", border: "1px solid rgba(250,204,21,0.18)", fontFamily: "Inter" }}>
                Inventory <ChevronRight className="w-3 h-3" />
              </button>
            </Link>
            <button onClick={handleDismiss}
              className="ml-auto flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg transition-all hover:opacity-80"
              style={{ background: "rgba(255,255,255,0.05)", color: "rgba(148,185,230,0.6)", fontFamily: "Inter" }}>
              Dismiss
            </button>
          </div>
        )}
      </div>
    </div>
  );
}