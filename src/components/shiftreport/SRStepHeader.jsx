export default function SRStepHeader({ step, total, title, subtitle }) {
  return (
    <div className="mb-5">
      {/* Progress bar */}
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500"
            style={{ width: `${((step - 1) / total) * 100}%` }}
          />
        </div>
        <span className="text-xs text-muted-foreground shrink-0">{step}/{total}</span>
      </div>
      <h2 className="text-xl font-bold text-foreground">{title}</h2>
      {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
    </div>
  );
}