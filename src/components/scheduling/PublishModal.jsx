/**
 * PublishModal — extracted from ScheduleBuilder for maintainability.
 * No behavioral or UI changes.
 */
import { Loader2, Check, Zap, AlertTriangle, Upload } from "lucide-react";

const F = { fontFamily: "Inter, sans-serif" };

export default function PublishModal({ shifts, weekLaborCost, overtimeEmployees, conflictCount, onClose, onPublish, publishing, onFixWithMax }) {
  const drafts    = shifts.filter(s=>s.status==="draft");
  const openIssue = shifts.filter(s=>!s.employee_name||s.is_open_shift);
  const hasOT     = overtimeEmployees && overtimeEmployees.length > 0;
  const hasConflicts = conflictCount > 0;
  const hasIssues = openIssue.length > 0 || hasOT || hasConflicts;
  const nothingToDo = drafts.length === 0 && shifts.length > 0;
  const blockPublish = hasConflicts;

  return (
    <div className="fixed inset-0 z-[400] flex items-end justify-center"
      style={{ background:"rgba(0,0,0,0.82)",backdropFilter:"blur(12px)" }}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="w-full max-w-lg rounded-t-3xl flex flex-col"
        style={{ background:"#060D22",border:`1px solid ${blockPublish?"rgba(239,68,68,0.3)":"rgba(0,229,255,0.2)"}`,animation:"sbv9-up 0.24s ease" }}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background:"rgba(0,229,255,0.3)" }}/>
        </div>
        <div className="px-5 py-4" style={{ borderBottom:"1px solid rgba(255,255,255,0.07)" }}>
          <p style={{ fontSize:17,fontWeight:800,color:blockPublish?"#EF4444":hasIssues?"#F59E0B":nothingToDo?"#4ADE80":"#E2F0FF",...F }}>
            {nothingToDo ? "Schedule Already Published" : blockPublish ? "Unresolved Conflicts" : hasIssues ? "Schedule Has Alerts" : "Publish Schedule?"}
          </p>
          <p style={{ fontSize:12,color:"rgba(148,185,230,0.5)",marginTop:2,...F }}>
            {blockPublish ? "Resolve conflicts before publishing" : nothingToDo ? "All shifts are live" : hasIssues ? "Fix issues or publish anyway" : "Review before notifying staff"}
          </p>
        </div>
        <div className="px-5 py-4 space-y-2.5">
          {nothingToDo ? (
            <div className="flex flex-col items-center gap-2 py-6">
              <Check style={{ width:28,height:28,color:"#4ADE80" }}/>
              <p style={{ fontSize:13,color:"rgba(148,185,230,0.6)",textAlign:"center",...F }}>No draft shifts to publish.</p>
            </div>
          ) : (
            <>
              {hasConflicts && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl"
                  style={{ background:"rgba(239,68,68,0.08)",border:"1px solid rgba(239,68,68,0.3)" }}>
                  <AlertTriangle style={{ width:14,height:14,color:"#EF4444",flexShrink:0 }}/>
                  <span style={{ fontSize:13,color:"rgba(239,68,68,0.9)",...F }}>{conflictCount} Unresolved Conflict{conflictCount!==1?"s":""} — must fix or override</span>
                </div>
              )}
              {openIssue.length>0 && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl"
                  style={{ background:"rgba(245,158,11,0.06)",border:"1px solid rgba(245,158,11,0.22)" }}>
                  <AlertTriangle style={{ width:14,height:14,color:"#F59E0B",flexShrink:0 }}/>
                  <span style={{ fontSize:13,color:"rgba(245,158,11,0.9)",...F }}>{openIssue.length} Open Shift{openIssue.length!==1?"s":""} Remaining</span>
                </div>
              )}
              {hasOT && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl"
                  style={{ background:"rgba(239,68,68,0.06)",border:"1px solid rgba(239,68,68,0.22)" }}>
                  <AlertTriangle style={{ width:14,height:14,color:"#EF4444",flexShrink:0 }}/>
                  <span style={{ fontSize:13,color:"rgba(239,68,68,0.9)",...F }}>
                    {overtimeEmployees.length} Employee{overtimeEmployees.length!==1?"s":""} Over 40h: {overtimeEmployees.slice(0,2).map(e=>`${e.name} (${e.hours.toFixed(1)}h)`).join(", ")}{overtimeEmployees.length>2?` +${overtimeEmployees.length-2} more`:""}
                  </span>
                </div>
              )}
              {!hasIssues && [
                {label:"Total Shifts",    value:drafts.length,         color:"#00E5FF"},
                {label:"Est. Labor Cost", value:`$${weekLaborCost.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g,",")}`, color:"#4ADE80"},
                {label:"Coverage Status",value:"All Filled",           color:"#22C55E"},
              ].map(r=>(
                <div key={r.label} className="flex items-center justify-between px-4 py-2.5 rounded-xl"
                  style={{ background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)" }}>
                  <span style={{ fontSize:13,color:"rgba(148,185,230,0.6)",...F }}>{r.label}</span>
                  <span style={{ fontSize:13,fontWeight:700,color:r.color,...F }}>{r.value}</span>
                </div>
              ))}
            </>
          )}
        </div>
        <div className="px-5 pb-8 flex flex-col gap-2.5">
          {hasIssues && !nothingToDo && !blockPublish && (
            <button onClick={onFixWithMax}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm active:scale-[0.98]"
              style={{ background:"linear-gradient(135deg,#2563eb,#4f46e5)",color:"#fff",boxShadow:"0 0 18px rgba(79,70,229,0.4)",...F }}>
              <Zap style={{ width:15,height:15 }}/> Fix With MAX
            </button>
          )}
          <div className="flex gap-2.5">
            <button onClick={onClose} className="flex-1 py-3.5 rounded-2xl font-semibold text-sm"
              style={{ background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)",color:"rgba(148,185,230,0.6)",...F }}>
              {nothingToDo ? "Close" : "Cancel"}
            </button>
            {!nothingToDo && !blockPublish && (
              <button onClick={onPublish} disabled={publishing}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm disabled:opacity-40 active:scale-[0.98]"
                style={{ background:hasIssues?"rgba(255,255,255,0.07)":"linear-gradient(135deg,#4f46e5,#7c3aed)",
                  border:hasIssues?"1px solid rgba(255,255,255,0.12)":"none",
                  color:hasIssues?"rgba(148,185,230,0.7)":"#fff",
                  boxShadow:hasIssues?"none":"0 0 22px rgba(124,58,237,0.4)",...F }}>
                {publishing?<Loader2 style={{ width:15,height:15,animation:"sbv9-spin 1s linear infinite" }}/>:<Upload style={{ width:15,height:15 }}/>}
                {hasIssues?"Publish Anyway":"Publish"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}