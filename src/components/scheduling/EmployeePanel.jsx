import { useState } from "react";
import { ChevronDown, ChevronRight, Clock, AlertTriangle, CheckCircle, User } from "lucide-react";
import { cn } from "@/lib/utils";

const DEPARTMENTS = [
  { id: "foh", label: "Front of House", color: "#3B82F6", icon: "🍽️" },
  { id: "boh", label: "Back of House", color: "#EF4444", icon: "👨‍🍳" },
  { id: "mgmt", label: "Management", color: "#8B5CF6", icon: "💼" },
  { id: "banquets", label: "Banquets", color: "#10B981", icon: "🎉" },
  { id: "other", label: "Other", color: "#6B7280", icon: "📦" },
];

function EmployeeCard({ employee, onClick }) {
  const overtimeRisk = employee.hours_scheduled > 40;
  
  return (
    <div
      onClick={onClick}
      className={cn(
        "p-3 rounded-lg border transition-all cursor-pointer",
        "hover:border-primary/50 hover:bg-primary/5",
        "bg-card/50 border-border/50"
      )}
    >
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
          <User className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">{employee.display_name}</p>
          <p className="text-xs text-muted-foreground">{employee.position}</p>
          
          <div className="flex items-center gap-2 mt-2">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              <span>{employee.hours_scheduled}h</span>
            </div>
            {overtimeRisk ? (
              <div className="flex items-center gap-1 text-xs text-amber-500">
                <AlertTriangle className="w-3 h-3" />
                <span>OT Risk</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-xs text-green-500">
                <CheckCircle className="w-3 h-3" />
                <span>OK</span>
              </div>
            )}
          </div>
          
          <div className="mt-1.5">
            <span className={cn(
              "text-[10px] px-1.5 py-0.5 rounded",
              employee.availability === "Open" ? "bg-green-500/10 text-green-500" :
              employee.availability === "Limited" ? "bg-amber-500/10 text-amber-500" :
              "bg-red-500/10 text-red-500"
            )}>
              {employee.availability}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EmployeePanel({ employees, selectedDept, onDeptChange, onEmployeeClick }) {
  const [expandedDepts, setExpandedDepts] = useState({ foh: true, boh: true, mgmt: true, banquets: false, other: false });
  
  const toggleDept = (deptId) => {
    setExpandedDepts(prev => ({ ...prev, [deptId]: !prev[deptId] }));
  };

  // Group employees by department
  const employeesByDept = {
    foh: employees.filter(e => e.department === "foh" || e.position.includes("Server") || e.position.includes("Bartender") || e.position.includes("Host")),
    boh: employees.filter(e => e.department === "boh" || e.position.includes("Chef") || e.position.includes("Cook") || e.position.includes("Kitchen")),
    mgmt: employees.filter(e => e.department === "mgmt" || e.position.includes("Manager") || e.position.includes("General Manager")),
    banquets: employees.filter(e => e.department === "banquets" || e.position.includes("Banquet") || e.position.includes("Event")),
    other: employees.filter(e => !employeesByDept.foh.find(x => x.id === e.id) && !employeesByDept.boh.find(x => x.id === e.id) && !employeesByDept.mgmt.find(x => x.id === e.id) && !employeesByDept.banquets.find(x => x.id === e.id)),
  };

  const filteredEmployees = selectedDept === "all" 
    ? employees 
    : employeesByDept[selectedDept] || [];

  return (
    <div className="w-64 bg-card border-r border-border flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <h2 className="text-sm font-semibold text-foreground">EMPLOYEES</h2>
        <p className="text-xs text-muted-foreground mt-0.5">{employees.length} total staff</p>
      </div>

      {/* Department Filter Tabs */}
      <div className="p-3 border-b border-border">
        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => onDeptChange("all")}
            className={cn(
              "text-[10px] px-2 py-1 rounded transition-colors",
              selectedDept === "all" 
                ? "bg-primary text-primary-foreground" 
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
          >
            All Staff
          </button>
          {DEPARTMENTS.map(dept => (
            <button
              key={dept.id}
              onClick={() => onDeptChange(dept.id)}
              className={cn(
                "text-[10px] px-2 py-1 rounded transition-colors",
                selectedDept === dept.id 
                  ? "bg-primary text-primary-foreground" 
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              )}
              style={selectedDept === dept.id ? { backgroundColor: dept.color } : {}}
            >
              {dept.icon} {dept.label.split(" ")[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Employee List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {selectedDept === "all" ? (
          // Show all departments expanded
          DEPARTMENTS.map(dept => {
            const deptEmployees = employeesByDept[dept.id] || [];
            if (deptEmployees.length === 0) return null;
            
            return (
              <div key={dept.id}>
                <button
                  onClick={() => toggleDept(dept.id)}
                  className="flex items-center gap-2 w-full text-left mb-2"
                >
                  {expandedDepts[dept.id] ? (
                    <ChevronDown className="w-3 h-3 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="w-3 h-3 text-muted-foreground" />
                  )}
                  <span className="text-xs font-semibold" style={{ color: dept.color }}>
                    {dept.icon} {dept.label}
                  </span>
                  <span className="text-[10px] text-muted-foreground">({deptEmployees.length})</span>
                </button>
                
                {expandedDepts[dept.id] && (
                  <div className="space-y-2">
                    {deptEmployees.map(emp => (
                      <EmployeeCard 
                        key={emp.id} 
                        employee={emp} 
                        onClick={() => onEmployeeClick(emp)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          // Show filtered employees
          <div className="space-y-2">
            {filteredEmployees.map(emp => (
              <EmployeeCard 
                key={emp.id} 
                employee={emp} 
                onClick={() => onEmployeeClick(emp)}
              />
            ))}
          </div>
        )}
        
        {filteredEmployees.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-8">
            No employees in this department
          </p>
        )}
      </div>
    </div>
  );
}