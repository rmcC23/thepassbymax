import { useState } from "react";
import { Sparkles, Mic, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { speakWithMax } from "@/lib/maxVoiceEngine";

export default function FloatingAskMax() {
  const [expanded, setExpanded] = useState(false);
  const navigate = useNavigate();

  const handleAskMax = () => {
    const greeting = "Hi! I'm Max. What would you like to tackle today?";
    speakWithMax(greeting, {
      voiceId: localStorage.getItem("maxVoice") || "el_adam",
      emotion: "friendly",
    });
    navigate("/ai-assistant");
  };

  const handleVoice = () => {
    navigate("/voice-assistant");
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 md:bottom-8 md:right-8">
      {expanded && (
        <div className="absolute bottom-full right-0 mb-2 flex flex-col gap-2">
          <button
            onClick={handleVoice}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-lg transition-all hover:scale-105"
            style={{
              background: "linear-gradient(135deg, rgba(56,189,248,0.95), rgba(29,78,216,0.95))",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(56,189,248,0.3)",
              boxShadow: "0 4px 20px rgba(56,189,248,0.3)",
            }}
          >
            <Mic className="w-4 h-4" style={{ color: "#fff" }} />
            <span className="text-sm font-medium" style={{ color: "#fff", fontFamily: "Inter" }}>Voice Assistant</span>
          </button>
          <button
            onClick={handleAskMax}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-lg transition-all hover:scale-105"
            style={{
              background: "linear-gradient(135deg, rgba(0,229,255,0.95), rgba(0,102,255,0.95))",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(0,229,255,0.3)",
              boxShadow: "0 4px 20px rgba(0,229,255,0.3)",
            }}
          >
            <Sparkles className="w-4 h-4" style={{ color: "#fff" }} />
            <span className="text-sm font-medium" style={{ color: "#fff", fontFamily: "Inter" }}>Ask Max</span>
          </button>
        </div>
      )}
      
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all hover:scale-110"
        style={{
          background: "linear-gradient(135deg, #00E5FF, #0066FF)",
          boxShadow: expanded 
            ? "0 0 30px rgba(0,229,255,0.6), 0 0 60px rgba(0,229,255,0.3)" 
            : "0 4px 20px rgba(0,229,255,0.4), 0 0 30px rgba(0,229,255,0.2)",
        }}
      >
        {expanded ? (
          <X className="w-6 h-6" style={{ color: "#fff" }} />
        ) : (
          <Sparkles className="w-6 h-6" style={{ color: "#fff", filter: "drop-shadow(0 0 8px rgba(255,255,255,0.6))" }} />
        )}
      </button>
    </div>
  );
}