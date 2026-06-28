import { cn } from "@/lib/utils";

export default function StatsCard({ icon: Icon, label, value, sublabel, className }) {
  return (
    <div className={cn("bg-card rounded-2xl border border-border p-5 transition-all duration-300 hover:shadow-md", className)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground font-medium">{label}</p>
          <p className="text-3xl font-display font-bold text-foreground mt-1">{value}</p>
          {sublabel && <p className="text-xs text-muted-foreground mt-1">{sublabel}</p>}
        </div>
        {Icon && (
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Icon className="w-5 h-5 text-primary" />
          </div>
        )}
      </div>
    </div>
  );
}