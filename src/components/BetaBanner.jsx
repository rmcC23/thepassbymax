import { useState } from "react";
import { X, Construction } from "lucide-react";

export default function BetaBanner() {
  const [dismissed, setDismissed] = useState(
    () => sessionStorage.getItem("beta_banner_dismissed") === "1"
  );

  if (dismissed) return null;

  return (
    <div
      className="relative z-40 flex items-center justify-center gap-2.5 px-4 py-2 text-xs font-medium text-center"
      style={{
        background: "linear-gradient(90deg, rgba(250,204,21,0.12) 0%, rgba(251,146,60,0.1) 100%)",
        borderBottom: "1px solid rgba(250,204,21,0.25)",
        color: "rgba(250,204,21,0.9)",
        fontFamily: "Inter",
      }}
    >
      <Construction className="w-3.5 h-3.5 shrink-0" />
      <span>
        <strong>MAX OS BETA</strong> — You're helping shape the future of restaurant management software. Feedback is always appreciated.
      </span>
      <button
        onClick={() => {
          sessionStorage.setItem("beta_banner_dismissed", "1");
          setDismissed(true);
        }}
        className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-100 transition-opacity"
        style={{ color: "rgba(250,204,21,0.8)" }}
        aria-label="Dismiss beta banner"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}