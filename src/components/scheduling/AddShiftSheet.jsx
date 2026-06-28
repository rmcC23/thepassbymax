/**
 * AddShiftSheet — extracted from ScheduleBuilder for maintainability.
 * No behavioral or UI changes.
 */
import { useState, useMemo, useEffect } from "react";
import { Loader2, Plus, X, Zap, AlertTriangle, Check } from "lucide-react";
import { base44 } from "@/api/base44Client";

const F = { fontFamily: "Inter, sans-serif" };

function hrs(s, e) {
  if (!s||!e) return 0;
  const [sh,sm]=s.split(":").map(Number), [eh,em]=e.split(":").map(Number);
  let mins = eh*60+em - (sh*60+sm);
  if (mins < 0) mins += 24*60;
  return mins/60;
}

function ini(n) { return (n||"?").split(" ").map(x=>x[0]).join("").slice(0,2).toUpperCase(); }

function toMin(t) {
  if (!t) return 0;
  const [h,m]=t.split(":").map(Number);
  return h*60+m;
}

function shiftsOverlap(s1Start, s1End, s2Start, s2End) {
  const a1=toMin(s1Start), a2=toMin(s1End)||toMin(s1End)+24*60;
  const b1=toMin(s2Start), b2=toMin(s2End)||toMin(s2End)+24*60;
  const end1 = a2 < a1 ? a2+24*60 : a2;
  const end2 = b2 < b1 ? b2+24*60 : b2;
  return a1 < end2 && b1 < end1;
}

function fmt(t) {
  if (!t) return "";
  const [h,m]=t.split(":").map(Number);
  const ap=h>=12?"PM":"AM", h12=h%12||12;
  return m===0?`${h12}:00 ${ap}`:`${h12}:${String(m).padStart(2,"0")} ${ap}`;
}

function checkEmployeeConstraints(employeeName, date, startTime, endTime, timeOffRequests, availabilities, existingShifts, excludeShiftId = null) {
  const conflicts = [];
  const pto = timeOffRequests.filter(r =>
    r.employee_name === employeeName && r.status === "approved" &&
    r.start_date <= date && r.end_date >= date
  );
  if (pto.length > 0) {
    conflicts.push({ type:"pto", title:"Approved Time Off", detail:`${employeeName} has approved ${pto[0].request_type} on this date (${pto[0].start_date} – ${pto[0].end_date}).` });
  }
  const avail = availabilities.find(a => a.employee_name === employeeName && a.date === date);
  if (avail && avail.available === false) {
    conflicts.push({ type:"availability", title:"Marked Unavailable", detail:`${employeeName} is unavailable on this date${avail.unavailable_reason ? `: ${avail.unavailable_reason}` : ""}.` });
  }
  const sameDay = existingShifts.filter(s => s.employee_name === employeeName && s.date === date && s.id !== excludeShiftId);
  for (const existing of sameDay) {
    if (shiftsOverlap(startTime, endTime, existing.start_time, existing.end_time)) {
      conflicts.push({ type:"duplicate", title:"Scheduling Conflict", detail:`${employeeName} already has a shift on this day: ${fmt(existing.start_time)} – ${fmt(existing.end_time)}. Shifts overlap.` });
    }
  }
  return conflicts;
}

function Avatar({ name, size=32 }) {
  const pal=[["#1d4ed8","#0891b2"],["#7c3aed","#db2777"],["#059669","#0891b2"],["#d97706","#dc2626"],["#6d28d9","#2563eb"]];
  const [c1,c2]=pal[(name||"").charCodeAt(0)%pal.length];
  return (
    <div style={{ width:size,height:size,borderRadius:"50%",flexShrink:0,
      background:`linear-gradient(135deg,${c1},${c2})`,
      display:"flex",alignItems:"center",justifyContent:"center",
      fontSize:size*0.3,fontWeight:700,color:"#fff" }}>
      {ini(name)}
    </div>
  );
}

export default function AddShiftSheet({ onClose, onSave, saving, employees, defaultDate, defaultDept, defaultRole, timeOffRequests, availabilities, existingShifts }) {
  const [form,setForm]=useState({
    employee_name:"", position:defaultRole||"", department_name:defaultDept||"",
    start_time:"09:00", end_time:"17:00", date:defaultDate||"",
  });
  const [maxLoading,setMaxLoading]=useState(false);
  const [suggestions,setSuggestions]=useState(null);
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));
  const h=hrs(form.start_time,form.end_time);

  const conflicts = useMemo(() => {
    if (!form.employee_name || !form.date) return [];
    return checkEmployeeConstraints(form.employee_name, form.date, form.start_time, form.end_time, timeOffRequests, availabilities, existingShifts);
  }, [form.employee_name, form.date, form.start_time, form.end_time, timeOffRequests, availabilities, existingShifts]);

  useEffect(()=>{ if (employees.length>0) loadSugg(); },[]);

  async function loadSugg() {
    setMaxLoading(true);
    const unavailableNames = new Set([
      ...timeOffRequests.filter(r=>r.status==="approved"&&r.start_date<=form.date&&r.end_date>=form.date).map(r=>r.employee_name),
      ...availabilities.filter(a=>a.date===form.date&&a.available===false).map(a=>a.employee_name),
    ]);
    const ec=employees.filter(e=>{
      const n=e.display_name||`${e.first_name} ${e.last_name}`;
      return !unavailableNames.has(n);
    }).slice(0,12).map(e=>({ name:e.display_name||`${e.first_name} ${e.last_name}`,role:e.position_ids?.[0]||"Staff" }));
    const res=await base44.integrations.Core.InvokeLLM({
      prompt:`Suggest top 3 available employees for a ${form.position||"staff"} shift ${form.start_time}–${form.end_time}. Employees: ${JSON.stringify(ec)}. Return {"suggestions":[{"name":"","match_pct":95,"availability":"Available","labor_impact":"+$120"}]}`,
      response_json_schema:{type:"object",properties:{suggestions:{type:"array",items:{type:"object"}}}}
    }).catch(()=>null);
    setSuggestions(res?.suggestions||ec.slice(0,3).map((e,i)=>({ name:e.name,match_pct:98-i*4,availability:"Available",labor_impact:`+$${(h*15).toFixed(0)}` })));
    setMaxLoading(false);
  }

  return (
    <div className="fixed inset-0 z-[300] flex items-end justify-center"
      style={{ background:"rgba(0,0,0,0.78)",backdropFilter:"blur(10px)" }}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="w-full max-w-lg flex flex-col rounded-t-3xl"
        style={{ background:"#060D22",border:`1px solid ${conflicts.length>0?"rgba(239,68,68,0.35)":"rgba(0,229,255,0.2)"}`,maxHeight:"93vh",animation:"sbv9-up 0.25s cubic-bezier(0.16,1,0.3,1)" }}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background:"rgba(0,229,255,0.3)" }}/>
        </div>
        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom:"1px solid rgba(255,255,255,0.07)" }}>
          <div>
            <p style={{ fontSize:16,fontWeight:700,color:"#E2F0FF",...F }}>Add Shift</p>
            {defaultDept && <p style={{ fontSize:11,color:"rgba(148,185,230,0.45)",marginTop:1,...F }}>{defaultDept}{defaultRole?` · ${defaultRole}`:""}</p>}
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl"
            style={{ background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)" }}>
            <X style={{ width:14,height:14,color:"rgba(148,185,230,0.5)" }}/>
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {conflicts.length > 0 && (
            <div className="rounded-2xl px-4 py-3 space-y-1.5"
              style={{ background:"rgba(239,68,68,0.07)",border:"1px solid rgba(239,68,68,0.3)" }}>
              {conflicts.map((c,i)=>(
                <div key={i} className="flex items-start gap-2">
                  <AlertTriangle style={{ width:13,height:13,color:"#EF4444",marginTop:1,flexShrink:0 }}/>
                  <div>
                    <p style={{ fontSize:12,fontWeight:700,color:"#EF4444",...F }}>{c.title}</p>
                    <p style={{ fontSize:11,color:"rgba(239,68,68,0.75)",...F }}>{c.detail}</p>
                  </div>
                </div>
              ))}
              <p style={{ fontSize:11,color:"rgba(148,185,230,0.45)",marginTop:4,...F }}>You can still save — a manager override will be required.</p>
            </div>
          )}

          <div className="rounded-2xl overflow-hidden" style={{ border:"1px solid rgba(0,229,255,0.18)",background:"rgba(0,229,255,0.03)" }}>
            <div className="flex items-center gap-2 px-3 py-2" style={{ borderBottom:"1px solid rgba(0,229,255,0.1)" }}>
              <div className="w-5 h-5 rounded-lg flex items-center justify-center"
                style={{ background:"rgba(0,229,255,0.15)",border:"1px solid rgba(0,229,255,0.3)" }}>
                <Zap style={{ width:10,height:10,color:"#00E5FF" }}/>
              </div>
              <span style={{ fontSize:11.5,fontWeight:700,color:"#00E5FF",...F }}>MAX Suggestions (Available Only)</span>
              {maxLoading && <Loader2 style={{ width:11,height:11,color:"#00E5FF",marginLeft:"auto",animation:"sbv9-spin 1s linear infinite" }}/>}
            </div>
            {!suggestions && maxLoading && (
              <div className="flex items-center justify-center py-4 gap-2">
                <Loader2 style={{ width:13,height:13,color:"#00E5FF",animation:"sbv9-spin 1s linear infinite" }}/>
                <span style={{ fontSize:11,color:"rgba(148,185,230,0.45)",...F }}>Finding available staff…</span>
              </div>
            )}
            {!suggestions && !maxLoading && (
              <p style={{ fontSize:11,color:"rgba(148,185,230,0.35)",padding:"10px 12px",...F }}>No employees available.</p>
            )}
            {suggestions?.map((s,i)=>(
              <button key={i} onClick={()=>set("employee_name",s.name)}
                className="w-full flex items-center gap-3 px-3 py-2.5 active:opacity-70"
                style={{ borderBottom:i<2?"1px solid rgba(255,255,255,0.04)":"none",
                  background:form.employee_name===s.name?"rgba(0,229,255,0.07)":"transparent" }}>
                <Avatar name={s.name} size={32}/>
                <div className="flex-1 text-left min-w-0">
                  <p style={{ fontSize:13,fontWeight:600,color:"#E2F0FF",...F }}>{s.name}</p>
                  <p style={{ fontSize:11,color:"rgba(148,185,230,0.5)",...F }}>{s.availability} · {s.labor_impact}</p>
                </div>
                <span style={{ fontSize:12,fontWeight:700,
                  color:s.match_pct>=95?"#22C55E":s.match_pct>=90?"#00E5FF":"#F59E0B",...F }}>{s.match_pct}%</span>
                {form.employee_name===s.name && <Check style={{ width:13,height:13,color:"#00E5FF" }}/>}
              </button>
            ))}
          </div>

          {[
            {label:"Role / Position",field:"position",placeholder:"e.g. Line Cook"},
            {label:"Employee Name",field:"employee_name",placeholder:"Or select above"},
          ].map(f=>(
            <div key={f.field}>
              <label style={{ fontSize:10,color:"rgba(148,185,230,0.4)",textTransform:"uppercase",letterSpacing:"0.1em",display:"block",marginBottom:5,...F }}>{f.label}</label>
              <input value={form[f.field]||""} onChange={e=>set(f.field,e.target.value)} placeholder={f.placeholder}
                className="w-full px-4 rounded-xl outline-none text-sm font-medium"
                style={{ background:"rgba(0,229,255,0.05)",border:`1px solid ${f.field==="employee_name"&&conflicts.length>0?"rgba(239,68,68,0.4)":"rgba(0,229,255,0.15)"}`,color:"#E2F0FF",height:46,colorScheme:"dark",...F }}/>
            </div>
          ))}

          <div className="grid grid-cols-2 gap-3">
            {[{label:"Start Time",field:"start_time"},{label:"End Time",field:"end_time"}].map(f=>(
              <div key={f.field}>
                <label style={{ fontSize:10,color:"rgba(148,185,230,0.4)",textTransform:"uppercase",letterSpacing:"0.1em",display:"block",marginBottom:5,...F }}>{f.label}</label>
                <input type="time" value={form[f.field]||""} onChange={e=>set(f.field,e.target.value)}
                  className="w-full px-3 rounded-xl outline-none text-sm font-medium"
                  style={{ background:"rgba(0,229,255,0.05)",border:"1px solid rgba(0,229,255,0.15)",color:"#E2F0FF",height:46,colorScheme:"dark",...F }}/>
              </div>
            ))}
          </div>

          {h>0 && (
            <div className="flex gap-3">
              {[{l:"Hours",v:`${h.toFixed(1)}h`,c:"#00E5FF"},{l:"Labor Impact",v:`+$${(h*15).toFixed(0)}`,c:"#4ADE80"}].map(s=>(
                <div key={s.l} className="flex-1 rounded-xl px-3 py-2 text-center"
                  style={{ background:`${s.c}0a`,border:`1px solid ${s.c}22` }}>
                  <p style={{ fontSize:15,fontWeight:800,color:s.c,lineHeight:1,...F }}>{s.v}</p>
                  <p style={{ fontSize:10,color:"rgba(148,185,230,0.4)",marginTop:2,...F }}>{s.l}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-5 py-4" style={{ borderTop:"1px solid rgba(255,255,255,0.07)" }}>
          <button onClick={()=>onSave(form, conflicts)}
            disabled={saving||!form.employee_name}
            className="w-full flex items-center justify-center gap-2 rounded-2xl font-bold disabled:opacity-40 active:scale-[0.98]"
            style={{ height:52,background:conflicts.length>0?"linear-gradient(135deg,#dc2626,#b91c1c)":"linear-gradient(135deg,#1d4ed8,#2563eb)",color:"#fff",fontSize:15,...F }}>
            {saving?<Loader2 style={{ width:16,height:16,animation:"sbv9-spin 1s linear infinite" }}/>:<Plus style={{ width:16,height:16 }}/>}
            {conflicts.length>0 ? "Save with Override" : "Create Shift"}
          </button>
        </div>
      </div>
    </div>
  );
}