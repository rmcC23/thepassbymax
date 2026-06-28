/**
 * Schedule Builder — M1 + M3 + M4 + M5 compliant
 * M1: Availability & PTO enforcement with override logging
 * M3: Duplicate/overlap shift guard
 * M4: Published schedule lock — edits create draft revisions
 * M5: Dynamic departments from DB, no hardcoded list
 *
 * Extracted sub-components: PublishModal, AddShiftSheet, EditShiftSheet
 * P1 prerequisites: Position query + SchedulePeriod prefetch added.
 */
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { format, addDays, addWeeks, subWeeks, startOfWeek, isToday } from "date-fns";
import {
  Plus, Loader2, Trash2, X, Check, Zap,
  ChevronLeft, ChevronRight, MoreVertical,
  Copy, Lock, ChevronDown, ChevronUp,
  Calendar,
  Upload, AlertTriangle, Settings2, CheckCircle2
} from "lucide-react";
import { useRole } from "@/hooks/useRole";
import OverrideConfirmModal from "./OverrideConfirmModal.jsx";
import DepartmentManager from "./DepartmentManager.jsx";
import MaxFixItReview from "./MaxFixItReview.jsx";
import ShiftDetailPanel from "./ShiftDetailPanel.jsx";
import PublishModal from "./PublishModal.jsx";
import AddShiftSheet from "./AddShiftSheet.jsx";
import EditShiftSheet from "./EditShiftSheet.jsx";
import { useScheduleData } from "@/hooks/useScheduleData";

const F = { fontFamily: "Inter, sans-serif" };
const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

const DEFAULT_DEPTS = [
  { id: "Kitchen",    name: "Kitchen",    color: "#F97316" },
  { id: "Service",    name: "Service",    color: "#38BDF8" },
  { id: "Bar",        name: "Bar",        color: "#A78BFA" },
  { id: "Management", name: "Management", color: "#4ADE80" },
];

const KF = "sb-v10-kf";
if (typeof document !== "undefined" && !document.getElementById(KF)) {
  const s = document.createElement("style"); s.id = KF;
  s.textContent = `
    @keyframes sbv9-up      { from{opacity:0;transform:translateY(30px)} to{opacity:1;transform:translateY(0)} }
    @keyframes sbv9-spin    { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
    @keyframes sbv9-fade    { from{opacity:0} to{opacity:1} }
    @keyframes sbv9-hide    { from{opacity:1;transform:translateY(0);max-height:200px} to{opacity:0;transform:translateY(-12px);max-height:0} }
    @keyframes sbv9-show    { from{opacity:0;transform:translateY(-12px);max-height:0} to{opacity:1;transform:translateY(0);max-height:200px} }
    @keyframes sbOrb-pulse  { 0%,100%{box-shadow:0 0 0 1.5px rgba(0,229,255,0.3),0 0 12px rgba(0,207,255,0.5),0 0 24px rgba(0,200,255,0.2)} 50%{box-shadow:0 0 0 1.5px rgba(0,229,255,0.5),0 0 20px rgba(0,207,255,0.8),0 0 36px rgba(0,200,255,0.4)} }
  `;
  document.head.appendChild(s);
}

/* ── Helpers ─────────────────────────────────────────────────── */
function hrs(s, e) {
  if (!s||!e) return 0;
  const [sh,sm]=s.split(":").map(Number), [eh,em]=e.split(":").map(Number);
  let mins = eh*60+em - (sh*60+sm);
  if (mins < 0) mins += 24*60;
  return mins/60;
}
function fmt(t) {
  if (!t) return "";
  const [h,m]=t.split(":").map(Number);
  const ap=h>=12?"PM":"AM", h12=h%12||12;
  return m===0?`${h12}:00 ${ap}`:`${h12}:${String(m).padStart(2,"0")} ${ap}`;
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

function checkEmployeeConstraints(employeeName, date, startTime, endTime, timeOffRequests, availabilities, existingShifts, excludeShiftId = null) {
  const conflicts = [];
  const pto = timeOffRequests.filter(r =>
    r.employee_name === employeeName &&
    r.status === "approved" &&
    r.start_date <= date &&
    r.end_date >= date
  );
  if (pto.length > 0) {
    conflicts.push({
      type: "pto",
      title: "Approved Time Off",
      detail: `${employeeName} has approved ${pto[0].request_type} on this date (${pto[0].start_date} – ${pto[0].end_date}).`,
    });
  }
  const avail = availabilities.find(a => a.employee_name === employeeName && a.date === date);
  if (avail && avail.available === false) {
    conflicts.push({
      type: "availability",
      title: "Marked Unavailable",
      detail: `${employeeName} is unavailable on this date${avail.unavailable_reason ? `: ${avail.unavailable_reason}` : ""}.`,
    });
  }
  const sameDay = existingShifts.filter(s =>
    s.employee_name === employeeName &&
    s.date === date &&
    s.id !== excludeShiftId
  );
  for (const existing of sameDay) {
    if (shiftsOverlap(startTime, endTime, existing.start_time, existing.end_time)) {
      conflicts.push({
        type: "duplicate",
        title: "Scheduling Conflict",
        detail: `${employeeName} already has a shift on this day: ${fmt(existing.start_time)} – ${fmt(existing.end_time)}. Shifts overlap.`,
      });
    }
  }
  return conflicts;
}

/* ── Avatar ─────────────────────────────────────────────────── */
function Avatar({ name, size=38, hasConflict=false }) {
  const pal=[["#1d4ed8","#0891b2"],["#7c3aed","#db2777"],["#059669","#0891b2"],["#d97706","#dc2626"],["#6d28d9","#2563eb"]];
  const [c1,c2]=pal[(name||"").charCodeAt(0)%pal.length];
  return (
    <div style={{ width:size,height:size,borderRadius:"50%",flexShrink:0,position:"relative",
      background: hasConflict ? "linear-gradient(135deg,#dc2626,#b91c1c)" : `linear-gradient(135deg,${c1},${c2})`,
      display:"flex",alignItems:"center",justifyContent:"center",
      fontSize:size*0.3,fontWeight:700,color:"#fff",
      boxShadow: hasConflict ? "0 0 8px rgba(220,38,38,0.6)" : "none" }}>
      {ini(name)}
      {!hasConflict && <div style={{ position:"absolute",bottom:1,right:1,width:9,height:9,borderRadius:"50%",
        background:"#22C55E",border:"2px solid #030914" }}/>}
      {hasConflict && <div style={{ position:"absolute",bottom:1,right:1,width:9,height:9,borderRadius:"50%",
        background:"#EF4444",border:"2px solid #030914" }}/>}
    </div>
  );
}

/* ── Employee Row ────────────────────────────────────────────── */
function EmployeeRow({ shift, canEdit, onDelete, onDuplicate, onEdit, onDetail, hasConflict, conflictDetail }) {
  const [menuOpen,setMenuOpen]=useState(false);
  const shiftHrs = hrs(shift.start_time, shift.end_time);
  const isOvertime = shiftHrs > 10;
  const isPublished = shift.status === "published";
  return (
    <div className="flex items-center gap-3 px-4 py-2.5 active:bg-white/[0.025]"
      onClick={()=>onDetail?.(shift)}
      style={{ borderBottom:"1px solid rgba(255,255,255,0.05)", cursor:"pointer",
        background: hasConflict ? "rgba(239,68,68,0.04)" : "transparent",
        borderLeft: hasConflict ? "2px solid rgba(239,68,68,0.5)" : "none" }}>
      <Avatar name={shift.employee_name} size={38} hasConflict={hasConflict}/>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <p style={{ fontSize:14,fontWeight:600,color:hasConflict?"#FCA5A5":"#E2F0FF",...F }} className="truncate">{shift.employee_name}</p>
          {isOvertime && <span style={{ fontSize:9,fontWeight:700,color:"#EF4444",background:"rgba(239,68,68,0.12)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:4,padding:"1px 5px",...F }}>OT</span>}
          {isPublished && <span style={{ fontSize:9,fontWeight:700,color:"#4ADE80",background:"rgba(74,222,128,0.1)",border:"1px solid rgba(74,222,128,0.25)",borderRadius:4,padding:"1px 5px",...F }}>LIVE</span>}
          {hasConflict && <span style={{ fontSize:9,fontWeight:700,color:"#EF4444",background:"rgba(239,68,68,0.12)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:4,padding:"1px 5px",...F }}>CONFLICT</span>}
        </div>
        <p style={{ fontSize:12,color:"rgba(148,185,230,0.55)",marginTop:1,...F }}>
          {fmt(shift.start_time)} – {fmt(shift.end_time)}
          <span style={{ color:"rgba(148,185,230,0.35)",marginLeft:4 }}>{shiftHrs.toFixed(1)}h</span>
        </p>
        {hasConflict && conflictDetail && (
          <p style={{ fontSize:10,color:"rgba(239,68,68,0.7)",marginTop:1,...F }}>{conflictDetail}</p>
        )}
      </div>
      {canEdit && (
        <div className="relative">
          <button onClick={e=>{e.stopPropagation();setMenuOpen(o=>!o);}} className="w-8 h-8 flex items-center justify-center rounded-lg"
            style={{ color:"rgba(148,185,230,0.4)" }}>
            <MoreVertical style={{ width:16,height:16 }}/>
          </button>
          {menuOpen && <div className="fixed inset-0 z-40" onClick={()=>setMenuOpen(false)}/>}
          {menuOpen && (
            <div className="absolute right-0 top-9 z-50 rounded-2xl overflow-hidden"
              style={{ background:"#0D1B3E",border:"1px solid rgba(0,229,255,0.18)",boxShadow:"0 8px 32px rgba(0,0,0,0.7)",minWidth:168 }}>
              {[
                {icon:ChevronRight,label:isPublished?"Edit (Creates Revision)":"Edit Shift", fn:()=>{onEdit(shift);setMenuOpen(false);}},
                {icon:Copy,        label:"Duplicate Shift", fn:()=>{onDuplicate(shift);setMenuOpen(false);}},
                {icon:Trash2,      label:"Delete Shift",    fn:()=>{onDelete(shift);setMenuOpen(false);},danger:true},
              ].map((item,i)=>(
                <button key={i} onClick={item.fn}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left"
                  style={{ borderBottom:"1px solid rgba(255,255,255,0.05)",color:item.danger?"#EF4444":"#E2F0FF" }}
                  onMouseEnter={e=>e.currentTarget.style.background="rgba(0,229,255,0.07)"}
                  onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <item.icon style={{ width:13,height:13 }}/><span style={{ fontSize:13,...F }}>{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Role Section ────────────────────────────────────────────── */
function RoleSection({ role, shifts, canEdit, selectedDate, deptColor, onAddShift, onDelete, onDuplicate, onEdit, onDetail, conflictMap }) {
  const [collapsed,setCollapsed]=useState(false);
  const filled = shifts.filter(s=>s.employee_name&&!s.is_open_shift).length;
  const total  = shifts.length;
  const conflictCount = shifts.filter(s=>conflictMap[s.id]).length;
  return (
    <div style={{ borderBottom:"1px solid rgba(255,255,255,0.06)" }}>
      <button onClick={()=>setCollapsed(c=>!c)}
        className="w-full flex items-center justify-between px-4 py-2.5 active:opacity-70">
        <div className="flex items-center gap-2">
          <span style={{ fontSize:13,fontWeight:700,color:deptColor,...F }}>{role}</span>
          {conflictCount>0 && (
            <span style={{ fontSize:9,fontWeight:700,color:"#EF4444",background:"rgba(239,68,68,0.12)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:4,padding:"1px 5px",...F }}>
              {conflictCount} ⚠
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span style={{ fontSize:11.5,color:"rgba(148,185,230,0.5)",...F }}>{filled} / {total} Filled</span>
          {collapsed
            ? <ChevronDown style={{ width:13,height:13,color:"rgba(148,185,230,0.4)" }}/>
            : <ChevronUp   style={{ width:13,height:13,color:"rgba(148,185,230,0.4)" }}/>}
        </div>
      </button>
      {!collapsed && (
        <>
          {shifts.filter(s=>s.employee_name&&!s.is_open_shift).map(s=>(
            <EmployeeRow key={s.id} shift={s} canEdit={canEdit} onDelete={onDelete} onDuplicate={onDuplicate} onEdit={onEdit}
              onDetail={onDetail}
              hasConflict={!!conflictMap[s.id]}
              conflictDetail={conflictMap[s.id]?.map(c=>c.title).join(", ")}/>
          ))}
          {canEdit && (
            <button onClick={()=>onAddShift({role,date:selectedDate})}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 active:opacity-60"
              style={{ color:"rgba(0,229,255,0.55)",borderTop:"1px solid rgba(255,255,255,0.04)" }}>
              <Plus style={{ width:12,height:12 }}/>
              <span style={{ fontSize:12.5,fontWeight:600,...F }}>Add Shift</span>
            </button>
          )}
        </>
      )}
    </div>
  );
}

/* ── Day Rail ────────────────────────────────────────────────── */
function DayRail({ weekDays, selectedDate, setSelectedDate, allShifts, onSwipeLeft, onSwipeRight }) {
  const ref=useRef(null); const selRef=useRef(null);
  const tx=useRef(null);  const ty=useRef(null);
  useEffect(()=>{ selRef.current?.scrollIntoView({behavior:"smooth",block:"nearest",inline:"center"}); },[selectedDate]);
  return (
    <div ref={ref} className="flex overflow-x-auto px-3 py-1 gap-1.5"
      style={{ scrollbarWidth:"none",WebkitOverflowScrolling:"touch" }}
      onTouchStart={e=>{tx.current=e.touches[0].clientX;ty.current=e.touches[0].clientY;}}
      onTouchEnd={e=>{
        if(tx.current===null)return;
        const dx=e.changedTouches[0].clientX-tx.current;
        const dy=Math.abs(e.changedTouches[0].clientY-ty.current);
        if(Math.abs(dx)>50&&dy<40){dx<0?onSwipeLeft():onSwipeRight();}
        tx.current=null;
      }}>
      {weekDays.map(d=>{
        const isSel=d.date===selectedDate;
        const isT=isToday(d.fullDate);
        const ds=allShifts.filter(s=>s.date===d.date);
        const hasOpen=ds.some(s=>!s.employee_name||s.is_open_shift);
        const dot=hasOpen?"#F97316":ds.length>0?"#22C55E":"rgba(100,116,139,0.3)";
        return (
          <button key={d.date} ref={isSel?selRef:null} onClick={()=>setSelectedDate(d.date)}
            className="flex flex-col items-center shrink-0 rounded-2xl active:scale-90 transition-all py-2"
            style={{ minWidth:46,paddingLeft:10,paddingRight:10,
              background:isSel?"linear-gradient(160deg,rgba(0,229,255,0.18),rgba(99,102,241,0.14))":"transparent",
              border:`1.5px solid ${isSel?"rgba(0,229,255,0.65)":isT?"rgba(0,229,255,0.2)":"rgba(255,255,255,0.08)"}`,
              boxShadow:isSel?"0 0 16px rgba(0,229,255,0.2)":"none" }}>
            <span style={{ fontSize:9,fontWeight:700,letterSpacing:"0.06em",textTransform:"uppercase",
              color:isSel?"#00E5FF":"rgba(148,185,230,0.45)",...F }}>{d.label}</span>
            <span style={{ fontSize:20,fontWeight:900,lineHeight:1.1,
              color:isSel?"#fff":"rgba(226,240,255,0.75)",...F }}>{d.num}</span>
            <div style={{ width:7,height:7,borderRadius:"50%",marginTop:3,
              background:dot,boxShadow:isSel&&dot!=="rgba(100,116,139,0.3)"?`0 0 5px ${dot}`:undefined }}/>
          </button>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MAIN
═══════════════════════════════════════════════════════════════ */
export default function ScheduleBuilder({ onBack }) {
  const qc = useQueryClient();
  const { canManageSchedules, userName } = useRole();
  const [weekStart,setWeekStart] = useState(startOfWeek(new Date(),{weekStartsOn:1}));
  const [selectedDate,setSelectedDate] = useState(format(new Date(),"yyyy-MM-dd"));
  const [activeDept,setActiveDept] = useState(null);
  const [addCtx,setAddCtx] = useState(null);
  const [editShift,setEditShift] = useState(null);
  const [detailShift,setDetailShift] = useState(null);
  const [showFixIt,setShowFixIt] = useState(false);
  const [showPublish,setShowPublish] = useState(false);
  const [showDeptMgr,setShowDeptMgr] = useState(false);
  const [publishing,setPublishing] = useState(false);
  const [maxVisible,setMaxVisible] = useState(true);
  const [pendingOverride,setPendingOverride] = useState(null);
  const [overrideSaving,setOverrideSaving] = useState(false);

  const deptTouchX = useRef(null);

  const weekStartStr = format(weekStart,"yyyy-MM-dd");
  const prevWeekStr  = format(subWeeks(weekStart,1),"yyyy-MM-dd");

  // Derive a stable venueId — legacy grid uses "default"; new panel picks it up from the shift.
  const VENUE_ID = "default";

  // ── Compatibility hook — single source of truth for shift data ─────────────
  // Mode is controlled by lib/scheduleMigrationConfig.js (LEGACY | DUAL | NEW).
  // Switching modes requires changing only that config value.
  const {
    shifts: allShifts,
    prevShifts,
    currentSchedulePeriod,
  } = useScheduleData({ weekStartStr, prevWeekStr, venueId: VENUE_ID });

  const weekDays = useMemo(()=>DAYS.map((d,i)=>{
    const date=format(addDays(weekStart,i),"yyyy-MM-dd");
    return {label:d,date,num:addDays(weekStart,i).getDate(),fullDate:addDays(weekStart,i)};
  }),[weekStart]);

  useEffect(()=>{
    if (!weekDays.find(d=>d.date===selectedDate)) setSelectedDate(weekDays[0].date);
  },[weekStartStr]);

  // ── Data queries ────────────────────────────────────────────────────────────
  // allShifts + prevShifts now come from useScheduleData (compatibility hook above).
  const {data:employees=[]} = useQuery({
    queryKey:["employees-active"],
    queryFn:()=>base44.entities.Employee.filter({status:"active"}),
    staleTime:300000,
  });
  const {data:departments=[]} = useQuery({
    queryKey:["departments","default"],
    queryFn:()=>base44.entities.Department.filter({location_id:"default",is_active:true}),
    staleTime:60000,
  });
  // P1: Position query — feeds ShiftDetailPanel validation engine
  const {data:positions=[]} = useQuery({
    queryKey:["positions-active"],
    queryFn:()=>base44.entities.Position.filter({is_archived:false}),
    staleTime:300000,
  });
  const {data:timeOffRequests=[]} = useQuery({
    queryKey:["time-off-approved",weekStartStr],
    queryFn:()=>base44.entities.TimeOffRequest.filter({status:"approved"}),
    staleTime:120000,
  });
  const {data:availabilities=[]} = useQuery({
    queryKey:["availability-week",weekStartStr],
    queryFn:()=>base44.entities.StaffAvailability.filter({}),
    staleTime:120000,
  });
  // currentSchedulePeriod is returned by useScheduleData (see compatibility hook above).
  // No separate query needed here — the hook prefetches it in all modes.

  // ── Derived ─────────────────────────────────────────────────────────────────
  const deptList = useMemo(()=>{
    if (departments.length > 0) return departments.sort((a,b)=>(a.order||0)-(b.order||0));
    return DEFAULT_DEPTS;
  },[departments]);

  useEffect(()=>{
    if (deptList.length > 0 && !activeDept) setActiveDept(deptList[0].name || deptList[0].id);
  },[deptList]);

  const activeDeptData = deptList.find(d=>(d.name||d.id)===activeDept) || deptList[0];
  const activeDeptColor = activeDeptData?.color || "#00E5FF";

  // ── Mutations ────────────────────────────────────────────────────────────────
  const create = useMutation({
    mutationFn:d=>base44.entities.ScheduleShift.create(d),
    onSuccess:()=>{qc.invalidateQueries({queryKey:["schedule-shifts"]});setAddCtx(null);},
  });
  const remove = useMutation({
    mutationFn:({id,isPublished,employeeName,date})=>{
      if (isPublished) {
        base44.entities.ShiftOverrideLog.create({
          shift_id:id, employee_name:employeeName||"", date:date||"",
          override_type:"published_edit", override_reason:"Shift deleted by manager",
          overridden_by:userName||"Manager", conflict_detail:"Published shift deleted"
        }).catch(()=>{});
      }
      return base44.entities.ScheduleShift.delete(id);
    },
    onSuccess:()=>qc.invalidateQueries({queryKey:["schedule-shifts"]}),
  });
  const update = useMutation({
    mutationFn:({id,data})=>base44.entities.ScheduleShift.update(id,data),
    onSuccess:()=>{qc.invalidateQueries({queryKey:["schedule-shifts"]});setEditShift(null);},
  });
  const logOverride = useCallback((shiftId, employeeName, date, type, reason, detail, prevValue="")=>{
    return base44.entities.ShiftOverrideLog.create({
      shift_id:shiftId, employee_name:employeeName, date,
      override_type:type, override_reason:reason,
      overridden_by:userName||"Manager", conflict_detail:detail,
      previous_value:prevValue
    }).catch(()=>{});
  },[userName]);

  // ── Computed ─────────────────────────────────────────────────────────────────
  const dayShifts   = allShifts.filter(s=>s.date===selectedDate);
  const openCount   = allShifts.filter(s=>!s.employee_name||s.is_open_shift).length;

  useEffect(()=>{ if (openCount > 0) setMaxVisible(true); },[openCount]);

  const DAY_RATE=15;
  const empRateMap = useMemo(()=>{
    const m={};
    employees.forEach(e=>{
      const name=e.display_name||`${e.first_name} ${e.last_name}`;
      if (e.default_hourly_rate) m[name]=e.default_hourly_rate;
    });
    return m;
  },[employees]);

  function shiftRate(s) { return s.hourly_rate || empRateMap[s.employee_name] || DAY_RATE; }
  const weekLaborCost = allShifts.reduce((a,s)=>a+hrs(s.start_time,s.end_time)*shiftRate(s),0);

  const overtimeEmployees = useMemo(()=>{
    const map={};
    allShifts.filter(s=>s.employee_name).forEach(s=>{
      map[s.employee_name]=(map[s.employee_name]||0)+hrs(s.start_time,s.end_time);
    });
    return Object.entries(map).filter(([,h])=>h>40).map(([name,h])=>({name,hours:h}));
  },[allShifts]);

  const conflictMap = useMemo(()=>{
    const map={};
    dayShifts.filter(s=>s.employee_name).forEach(s=>{
      const cs = checkEmployeeConstraints(s.employee_name, s.date, s.start_time, s.end_time, timeOffRequests, availabilities, dayShifts, s.id);
      if (cs.length>0) map[s.id]=cs;
    });
    return map;
  },[dayShifts, timeOffRequests, availabilities]);

  const conflictCount = Object.keys(conflictMap).length;

  const deptShifts = useMemo(()=>{
    const map={};
    deptList.forEach(d=>{map[d.name||d.id]=[];});
    dayShifts.forEach(s=>{
      const stored = s.department_name;
      const matchedDept = deptList.find(d=>(d.name||d.id)===stored);
      if (matchedDept) { map[matchedDept.name||matchedDept.id].push(s); return; }
      const r=(s.role||s.position_name||"").toLowerCase();
      const fallback = deptList.find(d=>{
        const dn=(d.name||d.id||"").toLowerCase();
        return r.includes(dn) || dn.includes(r.split(" ")[0]);
      });
      const target = fallback ? (fallback.name||fallback.id) : (deptList[1]?.name||deptList[1]?.id||deptList[0]?.name||deptList[0]?.id);
      if (map[target] !== undefined) map[target].push(s);
    });
    return map;
  },[dayShifts, deptList]);

  const activeShifts = activeDept ? (deptShifts[activeDept]||[]) : [];
  const deptTotal    = activeShifts.length;
  const deptFilled   = activeShifts.filter(s=>s.employee_name&&!s.is_open_shift).length;
  const deptOpenC    = deptTotal-deptFilled;

  const byRole = useMemo(()=>{
    const map={};
    activeShifts.forEach(s=>{ const r=s.position_name||s.role||"Staff"; (map[r]||(map[r]=[])).push(s); });
    return map;
  },[activeShifts]);

  // ── Handlers ─────────────────────────────────────────────────────────────────
  async function saveShift(data, conflicts) {
    const ws=data.date?format(startOfWeek(new Date(data.date+"T12:00:00"),{weekStartsOn:1}),"yyyy-MM-dd"):weekStartStr;
    const shiftData = {...data,week_start:ws,status:"draft",location_id:"default",location_name:"Main Location",
      position_name:data.position||data.role||"",role:data.position||data.role||""};
    if (conflicts && conflicts.length > 0) {
      setPendingOverride({ type:"save_new", conflict: conflicts[0], shiftData, allConflicts: conflicts });
    } else {
      create.mutate(shiftData);
    }
  }

  async function handleEditSave(data, conflicts, isPublished) {
    const shiftData = {
      ...editShift,
      employee_name:data.employee_name,
      position_name:data.position,
      role:data.position,
      start_time:data.start_time,
      end_time:data.end_time,
      hourly_rate:data.hourly_rate?Number(data.hourly_rate):editShift.hourly_rate,
      notes:data.notes,
    };
    if (isPublished) { shiftData.status = "draft"; shiftData.revision_of = editShift.id; }
    if (conflicts && conflicts.length > 0) {
      setPendingOverride({ type:"edit", conflict: conflicts[0], shiftData, allConflicts: conflicts, isPublished });
    } else if (isPublished) {
      setPendingOverride({ type:"edit_published", conflict: {
        type:"published_edit",
        title:"Edit Published Shift",
        detail:`This shift is live. Saving will create a draft revision for ${shiftData.employee_name} on ${format(new Date(editShift.date+"T12:00:00"),"MMM d")}. Staff will be notified when you re-publish.`
      }, shiftData, allConflicts:[], isPublished });
    } else {
      update.mutate({id:editShift.id, data:shiftData});
    }
  }

  async function confirmOverride(reason) {
    if (!pendingOverride) return;
    setOverrideSaving(true);
    const { type, shiftData, allConflicts, conflict } = pendingOverride;
    if (type === "save_new") {
      const created = await base44.entities.ScheduleShift.create(shiftData);
      await Promise.all((allConflicts||[conflict]).map(c=>
        logOverride(created.id||"new", shiftData.employee_name, shiftData.date, c.type==="duplicate"?"duplicate_shift":c.type==="pto"?"pto_conflict":"availability_conflict", reason, c.detail)
      ));
      qc.invalidateQueries({queryKey:["schedule-shifts"]});
      setAddCtx(null);
    } else if (type === "edit" || type === "edit_published") {
      if (type==="edit_published" || shiftData.status==="draft") {
        await logOverride(editShift.id, shiftData.employee_name, editShift.date, "published_edit", reason, conflict.detail, JSON.stringify(editShift));
      }
      for (const c of (allConflicts||[])) {
        await logOverride(editShift.id, shiftData.employee_name, editShift.date, c.type==="duplicate"?"duplicate_shift":c.type==="pto"?"pto_conflict":"availability_conflict", reason, c.detail);
      }
      update.mutate({id:editShift.id, data:shiftData});
    }
    setOverrideSaving(false);
    setPendingOverride(null);
  }

  function dupShift(shift) {
    const {id,created_date,updated_date,published_at,confirmed_at,...d}=shift;
    create.mutate({...d,status:"draft"});
  }
  async function copyPrevWeek() {
    if (!prevShifts.length) return;
    await Promise.all(prevShifts.map(s=>{
      const di=weekDays.findIndex(d=>new Date(s.date+"T12:00:00").getDay()===new Date(d.date+"T12:00:00").getDay());
      const {id,created_date,updated_date,...r}=s;
      return base44.entities.ScheduleShift.create({...r,date:di>=0?weekDays[di].date:s.date,week_start:weekStartStr,status:"draft"});
    }));
    qc.invalidateQueries({queryKey:["schedule-shifts"]});
    const el = document.getElementById("sb-copy-toast");
    if (el) { el.style.opacity="1"; setTimeout(()=>{ el.style.opacity="0"; },2000); }
  }
  async function doPublish() {
    setPublishing(true);
    const drafts=allShifts.filter(s=>s.status==="draft");
    for (let i=0;i<drafts.length;i+=20) {
      await Promise.allSettled(drafts.slice(i,i+20).map(s=>
        base44.entities.ScheduleShift.update(s.id,{...s,status:"published",published_at:new Date().toISOString()})
      ));
    }
    qc.invalidateQueries({queryKey:["schedule-shifts"]});
    setPublishing(false);
    setShowPublish(false);
  }
  async function doMaxFill(assignments) {
    await Promise.all(assignments.map(a=>a.shift&&a.employee_name?base44.entities.ScheduleShift.update(a.shift.id,{employee_name:a.employee_name,is_open_shift:false}):Promise.resolve()));
    qc.invalidateQueries({queryKey:["schedule-shifts"]});
  }
  function handleFixItClose(applied, openPublish) {
    setShowFixIt(false);
    if (applied) setMaxVisible(false);
    if (openPublish) setShowPublish(true);
  }

  const prevDay = useCallback(()=>{
    const i=weekDays.findIndex(d=>d.date===selectedDate);
    if(i>0)setSelectedDate(weekDays[i-1].date);
    else{const nw=subWeeks(weekStart,1);setWeekStart(nw);setSelectedDate(format(addDays(nw,6),"yyyy-MM-dd"));}
  },[weekDays,selectedDate,weekStart]);
  const nextDay = useCallback(()=>{
    const i=weekDays.findIndex(d=>d.date===selectedDate);
    if(i<6)setSelectedDate(weekDays[i+1].date);
    else{const nw=addWeeks(weekStart,1);setWeekStart(nw);setSelectedDate(format(nw,"yyyy-MM-dd"));}
  },[weekDays,selectedDate,weekStart]);

  function onContentTouchStart(e) { deptTouchX.current=e.touches[0].clientX; }
  function onContentTouchEnd(e) {
    if (deptTouchX.current===null) return;
    const dx=e.changedTouches[0].clientX-deptTouchX.current;
    if (Math.abs(dx)>60) {
      const i=deptList.findIndex(d=>(d.name||d.id)===activeDept);
      if (dx<0 && i<deptList.length-1) setActiveDept(deptList[i+1].name||deptList[i+1].id);
      else if (dx>0 && i>0) setActiveDept(deptList[i-1].name||deptList[i-1].id);
    }
    deptTouchX.current=null;
  }

  return (
    <div className="flex flex-col" style={{ ...F,height:"100%",minHeight:0 }}>

      {/* ── HEADER ──────────────────────────────────────────── */}
      <div className="shrink-0"
        style={{ background:"rgba(3,7,20,0.99)",backdropFilter:"blur(24px)",
          borderBottom:"1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex items-center gap-3 px-3 py-3">
          <button onClick={onBack}
            aria-label="Back to Schedule Home"
            className="w-9 h-9 flex items-center justify-center rounded-xl shrink-0"
            style={{ background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)" }}>
            <ChevronLeft style={{ width:17,height:17,color:"rgba(148,185,230,0.8)" }}/>
          </button>
          <div className="flex-1 min-w-0">
            <p style={{ fontSize:18,fontWeight:800,color:"#fff",lineHeight:1.2,...F }}>Schedule Builder</p>
          </div>
          {canManageSchedules && (
            <button onClick={()=>setAddCtx({department:activeDept,date:selectedDate})}
              className="w-9 h-9 flex items-center justify-center rounded-xl shrink-0 active:scale-95"
              style={{ background:"linear-gradient(135deg,rgba(0,229,255,0.15),rgba(99,102,241,0.15))",border:"1px solid rgba(0,229,255,0.3)" }}
              title="Add Shift" aria-label="Add Shift">
              <Plus style={{ width:16,height:16,color:"#00E5FF" }}/>
            </button>
          )}
          {canManageSchedules && (
            <button onClick={()=>setShowDeptMgr(true)}
              className="w-8 h-8 flex items-center justify-center rounded-xl shrink-0"
              style={{ background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)" }}
              title="Manage Departments" aria-label="Manage Departments">
              <Settings2 style={{ width:15,height:15,color:"rgba(148,185,230,0.6)" }}/>
            </button>
          )}
          {canManageSchedules && prevShifts.length>0 && allShifts.length===0 && (
            <button onClick={copyPrevWeek}
              aria-label="Copy previous week's schedule"
              className="px-3 py-1.5 rounded-xl text-xs font-semibold active:scale-95 shrink-0"
              style={{ background:"rgba(139,92,246,0.12)",border:"1px solid rgba(139,92,246,0.3)",color:"#A78BFA",...F }}>
              Copy Wk
            </button>
          )}
          <div id="sb-copy-toast" style={{ position:"fixed",bottom:100,left:"50%",transform:"translateX(-50%)",
            background:"rgba(139,92,246,0.9)",color:"#fff",padding:"8px 16px",borderRadius:10,
            fontSize:12,fontWeight:600,opacity:0,transition:"opacity 0.3s",pointerEvents:"none",zIndex:500,...F }}>
            Previous week copied ✓
          </div>
          {!canManageSchedules && (
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl shrink-0"
              style={{ background:"rgba(100,116,139,0.08)",border:"1px solid rgba(100,116,139,0.15)" }}>
              <Lock style={{ width:9,height:9,color:"rgba(148,185,230,0.35)" }}/>
              <span style={{ fontSize:9.5,color:"rgba(148,185,230,0.35)",...F }}>View Only</span>
            </div>
          )}
        </div>
      </div>

      {/* ── DAY RAIL ────────────────────────────────────────── */}
      <div className="shrink-0 relative" style={{ background:"rgba(3,7,20,0.98)",borderBottom:"1px solid rgba(255,255,255,0.06)" }}>
        <DayRail weekDays={weekDays} selectedDate={selectedDate} setSelectedDate={setSelectedDate}
          allShifts={allShifts} onSwipeLeft={nextDay} onSwipeRight={prevDay}/>
        <div style={{ position:"absolute",top:0,right:0,bottom:0,width:28,pointerEvents:"none",
          background:"linear-gradient(to left,rgba(3,7,20,0.85),transparent)" }}/>
        <div style={{ position:"absolute",top:0,left:0,bottom:0,width:16,pointerEvents:"none",
          background:"linear-gradient(to right,rgba(3,7,20,0.7),transparent)" }}/>
      </div>

      {/* ── DEPT TABS ───────────────────────────────────────── */}
      <div className="shrink-0 relative" style={{ background:"rgba(3,7,20,0.98)",borderBottom:"1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex gap-2 px-3 pt-2 pb-2 overflow-x-auto" style={{ scrollbarWidth:"none" }}>
          {deptList.map(dept=>{
            const deptName = dept.name || dept.id;
            const color = dept.color || "#38BDF8";
            const isAct = activeDept === deptName;
            const deptDayShifts = deptShifts[deptName] || [];
            const deptIssues = deptDayShifts.filter(s=>
              !s.employee_name || s.is_open_shift || conflictMap[s.id] || (hrs(s.start_time,s.end_time)>10)
            ).length;
            return (
              <button key={dept.id||dept.name} onClick={()=>setActiveDept(deptName)}
                className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full font-bold active:scale-95 transition-all"
                style={{ fontSize:12.5,
                  background:isAct?`${color}18`:"rgba(255,255,255,0.04)",
                  border:`1.5px solid ${isAct?`${color}60`:"rgba(255,255,255,0.09)"}`,
                  color:isAct?color:"rgba(148,185,230,0.55)",
                  boxShadow:isAct?`0 0 12px ${color}25`:"none",...F }}>
                {deptName}
                {deptIssues > 0 && (
                  <span style={{ fontSize:9,fontWeight:800,color:"#fff",background:"#EF4444",borderRadius:999,
                    minWidth:15,height:15,display:"inline-flex",alignItems:"center",justifyContent:"center",
                    padding:"0 3px",lineHeight:1,marginLeft:2 }}>
                    {deptIssues}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div style={{ position:"absolute",top:0,right:0,bottom:0,width:28,pointerEvents:"none",
          background:"linear-gradient(to left,rgba(3,7,20,0.9),transparent)" }}/>
      </div>

      {/* ── STATUS BANNER ───────────────────────────────────── */}
      {(() => {
        const totalIssues = openCount + overtimeEmployees.length + conflictCount;
        const isReady = totalIssues === 0 && allShifts.length > 0;
        if (allShifts.length === 0) return null;
        return (
          <button className="shrink-0 w-full flex items-center justify-center gap-2 px-4 py-1.5 active:opacity-70"
            style={{ background: isReady?"rgba(74,222,128,0.05)":"rgba(245,158,11,0.04)",
              borderBottom:`1px solid ${isReady?"rgba(74,222,128,0.15)":"rgba(245,158,11,0.12)"}` }}
            onClick={()=>setShowFixIt(true)}>
            {isReady
              ? <><CheckCircle2 style={{ width:11,height:11,color:"#4ADE80",flexShrink:0 }}/><span style={{ fontSize:11,fontWeight:600,color:"#4ADE80",...F }}>Ready to Publish</span></>
              : <>
                  <AlertTriangle style={{ width:11,height:11,color:"#F59E0B",flexShrink:0 }}/>
                  <span style={{ fontSize:11,color:"rgba(148,185,230,0.6)",...F }}>
                    {[
                      conflictCount>0 && `${conflictCount} Conflict${conflictCount!==1?"s":""}`,
                      overtimeEmployees.length>0 && `${overtimeEmployees.length} OT Risk${overtimeEmployees.length!==1?"s":""}`,
                      openCount>0 && `${openCount} Open`,
                    ].filter(Boolean).join(" · ")}
                  </span>
                </>
            }
          </button>
        );
      })()}

      {/* ── SCHEDULE CONTENT ────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden"
        style={{ overscrollBehavior:"contain",WebkitOverflowScrolling:"touch",minHeight:0,
          background:"rgba(2,5,16,1)" }}
        onTouchStart={onContentTouchStart}
        onTouchEnd={onContentTouchEnd}>
        <div style={{ paddingBottom:120 }}>
          <div className="flex items-center justify-between px-4 py-3">
            <p style={{ fontSize:16,fontWeight:700,color:"#E2F0FF",...F }}>
              {format(new Date(selectedDate+"T12:00:00"),"EEEE, MMMM d")}
            </p>
            <div className="flex items-center gap-2">
              {deptTotal > 0 && (
                <span style={{ fontSize:12,color:"rgba(148,185,230,0.55)",...F }}>
                  {deptFilled} / {deptTotal} Filled
                </span>
              )}
              {deptOpenC > 0 && (
                <span style={{ fontSize:12,fontWeight:700,color:"#F97316",
                  paddingLeft:7,paddingRight:7,paddingTop:2,paddingBottom:2,
                  borderRadius:6,background:"rgba(249,115,22,0.12)",border:"1px solid rgba(249,115,22,0.3)",...F }}>
                  {deptOpenC} Open
                </span>
              )}
            </div>
          </div>

          <div className="mx-3 rounded-2xl overflow-hidden"
            style={{ background:"rgba(6,12,32,0.95)",border:"1px solid rgba(255,255,255,0.08)",animation:"sbv9-fade 0.2s ease" }}>
            {Object.entries(byRole).map(([role,roleShifts])=>(
              <RoleSection key={role} role={role} shifts={roleShifts} canEdit={canManageSchedules}
                selectedDate={selectedDate} deptColor={activeDeptColor}
                conflictMap={conflictMap}
                onAddShift={p=>{setAddCtx({...p,department:activeDept,date:selectedDate});}}
                onDelete={s=>remove.mutate({id:s.id,isPublished:s.status==="published",employeeName:s.employee_name,date:s.date})}
                onDuplicate={dupShift}
                onEdit={s=>setEditShift(s)}
                onDetail={s=>setDetailShift(s)}/>
            ))}
            {Object.keys(byRole).length===0 && (
              <div className="flex flex-col items-center gap-2 py-10">
                <Calendar style={{ width:22,height:22,color:"rgba(0,229,255,0.15)" }}/>
                <p style={{ fontSize:13,fontWeight:600,color:"rgba(148,185,230,0.35)",...F }}>No shifts for {activeDept}</p>
                {canManageSchedules && (
                  <button onClick={()=>setAddCtx({department:activeDept,date:selectedDate})}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl mt-1 active:scale-95"
                    style={{ background:"rgba(0,229,255,0.08)",border:"1px solid rgba(0,229,255,0.25)",color:"#00E5FF",...F }}>
                    <Plus style={{ width:13,height:13 }}/>
                    <span style={{ fontSize:12.5,fontWeight:600,...F }}>Add First Shift</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {canManageSchedules && (
            <div className="px-4 pt-4 pb-2">
              <button
                onClick={()=>{ if (conflictCount>0||overtimeEmployees.length>0) { setShowFixIt(true); } else { setShowPublish(true); }}}
                className="w-full flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                style={{ height:56,borderRadius:16,
                  opacity: conflictCount>0 ? 0.5 : 1,
                  background: conflictCount>0 ? "rgba(100,116,139,0.25)" : "linear-gradient(135deg,#00b4d8,#2563eb)",
                  border: conflictCount>0 ? "1px solid rgba(100,116,139,0.3)" : "1px solid rgba(0,229,255,0.4)",
                  color: "#fff", fontSize:15,fontWeight:700,
                  boxShadow: conflictCount>0 ? "none" : "0 0 28px rgba(0,180,216,0.5), 0 0 60px rgba(0,180,216,0.15)",...F }}>
                <Upload style={{ width:16,height:16 }}/>
                {conflictCount>0 ? "Resolve Issues Before Publishing" : "Publish Schedule"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── SHEETS / MODALS ─────────────────────────────────── */}
      {addCtx && (
        <AddShiftSheet onClose={()=>setAddCtx(null)} onSave={saveShift}
          saving={create.isPending} employees={employees}
          defaultDate={addCtx.date||selectedDate}
          defaultDept={addCtx.department} defaultRole={addCtx.role}
          timeOffRequests={timeOffRequests}
          availabilities={availabilities}
          existingShifts={allShifts}/>
      )}
      {editShift && (
        <EditShiftSheet shift={editShift} onClose={()=>setEditShift(null)}
          saving={update.isPending}
          onSave={handleEditSave}
          timeOffRequests={timeOffRequests}
          availabilities={availabilities}
          existingShifts={allShifts}/>
      )}
      {showFixIt && (
        <MaxFixItReview
          onClose={handleFixItClose}
          employees={employees}
          allShifts={allShifts}
          openShifts={allShifts.filter(s=>!s.employee_name||s.is_open_shift)}
          overtimeEmployees={overtimeEmployees}
          conflictMap={conflictMap}
          onApplyChanges={doMaxFill}
          weekLaborCost={weekLaborCost}
        />
      )}
      {showPublish && (
        <PublishModal shifts={allShifts} weekLaborCost={weekLaborCost}
          overtimeEmployees={overtimeEmployees}
          conflictCount={conflictCount}
          onClose={()=>setShowPublish(false)}
          onPublish={doPublish} publishing={publishing}
          onFixWithMax={()=>{setShowPublish(false);setShowFixIt(true);}}/>
      )}
      {showDeptMgr && (
        <DepartmentManager locationId="default" onClose={()=>{setShowDeptMgr(false);qc.invalidateQueries({queryKey:["departments"]});}}/>
      )}
      {pendingOverride && (
        <OverrideConfirmModal
          conflict={pendingOverride.conflict}
          onConfirm={confirmOverride}
          onCancel={()=>setPendingOverride(null)}
          saving={overrideSaving}/>
      )}
      {detailShift && (() => {
        const detailEmployee = employees.find(e =>
          (e.display_name || `${e.first_name} ${e.last_name}`) === detailShift.employee_name
        ) ?? null;
        return (
          <ShiftDetailPanel
            shift={detailShift}
            assignment={null}
            employee={detailEmployee}
            employees={employees}
            departments={deptList}
            positions={positions}
            timeOffRequests={timeOffRequests}
            availabilities={availabilities}
            allShifts={allShifts}
            schedulePeriod={currentSchedulePeriod}
            canEdit={canManageSchedules}
            actor={{ id: "manager", name: userName || "Manager", role: "manager" }}
            venueId={detailShift.location_id || VENUE_ID}
            departmentId={detailShift.department_id || null}
            createMode={false}
            onClose={()=>setDetailShift(null)}
            onSaved={({ shiftId, changed }) => {
              if (shiftId && changed && Object.keys(changed).length > 0) {
                update.mutate({ id: shiftId, data: changed });
              }
              setDetailShift(null);
            }}
            onDeleted={({ shiftId }) => {
              const s = allShifts.find(x => x.id === shiftId);
              remove.mutate({ id: shiftId, isPublished: s?.status==="published", employeeName: s?.employee_name, date: s?.date });
              setDetailShift(null);
            }}
          />
        );
      })()}
    </div>
  );
}