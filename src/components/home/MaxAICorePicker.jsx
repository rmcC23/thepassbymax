/**
 * MaxAICorePicker
 * Full-screen modal for selecting and saving an AI Core avatar.
 * Fixed header + footer; scrollable content area; compact preview on mobile.
 */
import { useState, useEffect, useRef } from "react";
import { X, Check, Zap, ChevronDown } from "lucide-react";
import { AI_CORES } from "./MaxAICoreAvatar";
import { base44 } from "@/api/base44Client";

const F = { fontFamily: "Inter, sans-serif" };

const SCROLL_HINT_STYLE_ID = "acp-scroll-hint-styles";
function injectScrollHintStyles() {
  if (document.getElementById(SCROLL_HINT_STYLE_ID)) return;
  const el = document.createElement("style");
  el.id = SCROLL_HINT_STYLE_ID;
  el.textContent = `
    @keyframes acp-hint-fade { 0%{opacity:0;transform:translateY(-4px)} 20%{opacity:1;transform:translateY(0)} 80%{opacity:1} 100%{opacity:0;transform:translateY(4px)} }
    @keyframes acp-bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(4px)} }
    .acp-hint { animation: acp-hint-fade 2.5s ease-in-out forwards; }
    .acp-bounce { animation: acp-bounce 1s ease-in-out infinite; }
  `;
  document.head.appendChild(el);
}

export default function MaxAICorePicker({ currentId, onSave, onClose }) {
  const [selected, setSelected] = useState(currentId || "aicore_holo");
  const [saving, setSaving] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const scrollRef = useRef(null);

  useEffect(() => {
    injectScrollHintStyles();
    const t = setTimeout(() => setShowHint(false), 2500);
    return () => clearTimeout(t);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    await base44.auth.updateMe({ max_avatar: selected }).catch(() => {});
    localStorage.setItem("maxAvatar", selected);
    setSaving(false);
    onSave(selected);
    onClose();
  };

  const ActiveCore = AI_CORES.find(c => c.id === selected);

  return (
    <div className="fixed inset-0 z-50 flex flex-col"
      style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>

      <div className="flex flex-col w-full max-w-lg mx-auto h-full max-h-[96dvh] mt-auto rounded-t-3xl"
        style={{
          background: "linear-gradient(180deg, #060e22 0%, #030810 100%)",
          border: "1px solid rgba(0,229,255,0.12)",
          borderBottom: "none",
          overflow: "hidden",
        }}>

        {/* ── Handle ── (fixed) */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full" style={{ background: "rgba(0,229,255,0.18)" }} />
        </div>

        {/* ── Header ── (fixed) */}
        <div className="flex items-center justify-between px-5 py-3 shrink-0"
          style={{ borderBottom: "1px solid rgba(0,229,255,0.07)" }}>
          <div>
            <p className="text-sm font-bold tracking-wider" style={{ color: "#00E5FF", ...F }}>AI CORE SELECT</p>
            <p style={{ fontSize: 10, color: "rgba(148,185,230,0.45)", ...F }}>Choose your Max AI visual identity</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <X style={{ width: 14, height: 14, color: "rgba(148,185,230,0.5)" }} />
          </button>
        </div>

        {/* ── Scrollable body ── */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto"
          style={{
            WebkitOverflowScrolling: "touch",
            overscrollBehavior: "contain",
            scrollbarWidth: "none",
          }}>

          {/* Live Preview — compact on mobile (~35% height cap via max-height) */}
          <div className="flex flex-col items-center justify-center px-4 py-4 shrink-0"
            style={{
              background: "rgba(0,229,255,0.02)",
              borderBottom: "1px solid rgba(0,229,255,0.06)",
              maxHeight: "38vh",
            }}>
            {ActiveCore && (
              <>
                <ActiveCore.component size={110} accent={ActiveCore.accent} />
                <p className="mt-3 text-sm font-bold" style={{ color: "#E2F0FF", ...F }}>{ActiveCore.label}</p>
                <p className="mt-0.5 text-[10px] text-center max-w-[220px]" style={{ color: "rgba(148,185,230,0.45)", ...F }}>
                  {ActiveCore.desc}
                </p>
              </>
            )}
          </div>

          {/* Scroll hint */}
          {showHint && (
            <div className="acp-hint flex items-center justify-center gap-1.5 py-2"
              style={{ pointerEvents: "none" }}>
              <span style={{ fontSize: 10, color: "rgba(0,229,255,0.55)", letterSpacing: "0.12em", ...F }}>
                SWIPE TO EXPLORE MORE CORES
              </span>
              <ChevronDown className="acp-bounce" style={{ width: 11, height: 11, color: "rgba(0,229,255,0.55)" }} />
            </div>
          )}

          {/* Grid of cores */}
          <div className="px-4 pt-3 pb-4">
            <p style={{ fontSize: 9, letterSpacing: "0.25em", color: "rgba(148,185,230,0.35)", fontWeight: 600, textTransform: "uppercase", marginBottom: 12, ...F }}>
              SELECT CORE
            </p>
            <div className="grid grid-cols-3 gap-2.5" style={{ paddingBottom: 80 }}>
              {AI_CORES.map(core => {
                const isActive = selected === core.id;
                const CoreComp = core.component;
                return (
                  <button key={core.id} onClick={() => setSelected(core.id)}
                    className="flex flex-col items-center gap-2 p-3 rounded-2xl transition-all active:scale-95 relative"
                    style={{
                      background: isActive ? `${core.accent}08` : "rgba(255,255,255,0.02)",
                      border: `1.5px solid ${isActive ? core.accent + "60" : "rgba(255,255,255,0.06)"}`,
                      boxShadow: isActive ? `0 0 20px ${core.accent}18` : "none",
                    }}>
                    {isActive && (
                      <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center z-10"
                        style={{ background: core.accent, boxShadow: `0 0 8px ${core.accent}` }}>
                        <Check style={{ width: 10, height: 10, color: "#050B1E" }} />
                      </div>
                    )}
                    <CoreComp size={72} accent={core.accent} />
                    <div className="text-center">
                      <p style={{ fontSize: 10, fontWeight: 700, color: isActive ? "#E2F0FF" : "rgba(148,185,230,0.7)", lineHeight: 1.3, ...F }}>
                        {core.label}
                      </p>
                      <p style={{ fontSize: 8, color: `${core.accent}80`, marginTop: 1, lineHeight: 1.3, ...F }}>
                        {core.desc.split(" ").slice(0, 4).join(" ")}…
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Footer ── (fixed) */}
        <div className="flex gap-3 px-4 py-4 shrink-0"
          style={{ borderTop: "1px solid rgba(0,229,255,0.07)", background: "linear-gradient(0deg, #030810 80%, transparent)" }}>
          <button onClick={onClose} className="flex-1 py-3 rounded-xl text-sm"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,185,230,0.55)", ...F }}>
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ background: "#00E5FF", color: "#050B1E", ...F }}>
            {saving
              ? <div className="w-4 h-4 border-2 border-[#050B1E] border-t-transparent rounded-full animate-spin" />
              : <Zap style={{ width: 14, height: 14 }} />}
            Activate Core
          </button>
        </div>

      </div>
    </div>
  );
}