import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ShieldCheck, CheckSquare } from "lucide-react";

export default function PolicyAcknowledgement({ task, onSign, onClose }) {
  const [checked, setChecked] = useState(false);
  const [name, setName] = useState("");

  const canSign = checked && name.trim().length > 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="w-full max-w-lg rounded-2xl p-6 space-y-5" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>

        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-red-400" />
          <h2 className="font-semibold text-foreground">{task.task}</h2>
        </div>

        {/* Policy text */}
        <div className="rounded-xl p-4 text-sm text-muted-foreground leading-relaxed max-h-48 overflow-y-auto"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid hsl(var(--border))" }}>
          {task.signature_text || task.description || "Please review the policy and acknowledge below."}
        </div>

        {/* Acknowledgement checkbox */}
        <button
          onClick={() => setChecked(!checked)}
          className="flex items-start gap-3 text-left w-full"
        >
          <div className={`mt-0.5 w-4 h-4 rounded shrink-0 flex items-center justify-center border transition-colors ${checked ? "bg-primary border-primary" : "border-border"}`}>
            {checked && <CheckSquare className="w-3 h-3 text-primary-foreground" />}
          </div>
          <p className="text-xs text-muted-foreground">
            I have read and understood the above policy and agree to comply with its terms.
          </p>
        </button>

        {/* Typed name as signature */}
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Type your full name to sign</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-xl px-3 py-2 text-sm bg-input border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" className="rounded-xl" onClick={onClose}>Cancel</Button>
          <Button size="sm" className="rounded-xl gap-2" disabled={!canSign} onClick={onSign}>
            <ShieldCheck className="w-3.5 h-3.5" /> Acknowledge & Sign
          </Button>
        </div>
      </div>
    </div>
  );
}