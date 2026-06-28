import { Star } from "lucide-react";

export default function RatingPicker({ value, onChange, label }) {
  return (
    <div>
      {label && <p className="text-xs text-muted-foreground mb-2">{label}</p>}
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`p-1.5 rounded-xl transition-all ${n <= value ? "text-amber-400 scale-110" : "text-muted-foreground/30 hover:text-amber-300"}`}
          >
            <Star className={`w-7 h-7 ${n <= value ? "fill-amber-400" : ""}`} />
          </button>
        ))}
      </div>
    </div>
  );
}