import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Search, Phone, Mail, MapPin, AlertCircle, User, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function EmployeeDirectory({ onMessageUser }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [venueFilter, setVenueFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");

  const { data: employees = [] } = useQuery({
    queryKey: ["employees-directory"],
    queryFn: () => base44.entities.Employee.list("-created_date"),
  });

  const { data: venues = [] } = useQuery({
    queryKey: ["venues-directory"],
    queryFn: () => base44.entities.Venue.list(),
  });

  const departments = [...new Set(employees.map(e => e.department).filter(Boolean))];
  const venueNames = [...new Set(employees.map(e => e.venue_name).filter(Boolean))];

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = emp.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         emp.role?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         emp.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment = departmentFilter === "all" || emp.department === departmentFilter;
    const matchesVenue = venueFilter === "all" || emp.venue_name === venueFilter;
    const matchesStatus = statusFilter === "all" || 
                         (statusFilter === "active" && emp.status === "Active") ||
                         (statusFilter === "onboarding" && emp.status === "Onboarding");
    
    return matchesSearch && matchesDepartment && matchesVenue && matchesStatus;
  });

  const getStatusColor = (status) => {
    switch(status) {
      case "Active": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "Onboarding": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "On Leave": return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "Terminated": return "bg-red-500/10 text-red-600 border-red-500/20";
      default: return "bg-gray-500/10 text-gray-600 border-gray-500/20";
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, role, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-40">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map(dept => (
                <SelectItem key={dept} value={dept}>{dept}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={venueFilter} onValueChange={setVenueFilter}>
            <SelectTrigger className="w-40">
              <MapPin className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Venue" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Venues</SelectItem>
              {venueNames.map(venue => (
                <SelectItem key={venue} value={venue}>{venue}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="onboarding">Onboarding</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {filteredEmployees.length} employee{filteredEmployees.length !== 1 ? "s" : ""} found
        </p>
      </div>

      {/* Employee Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredEmployees.map(emp => (
          <Card key={emp.id} className="border-border hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{emp.full_name}</h3>
                    <p className="text-xs text-muted-foreground">{emp.role}</p>
                  </div>
                </div>
                <Badge className={getStatusColor(emp.status)}>{emp.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {emp.department && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <MapPin className="w-3 h-3" />
                  <span>{emp.department} {emp.venue_name ? `· ${emp.venue_name}` : ""}</span>
                </div>
              )}
              
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <Mail className="w-3 h-3 text-muted-foreground" />
                  <a href={`mailto:${emp.email}`} className="text-primary hover:underline truncate">
                    {emp.email || "No email"}
                  </a>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <Phone className="w-3 h-3 text-muted-foreground" />
                  <a href={`tel:${emp.phone}`} className="text-primary hover:underline">
                    {emp.phone || "No phone"}
                  </a>
                </div>
              </div>

              {emp.emergency_contact && (
                <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-lg p-2">
                  <div className="flex items-center gap-1.5 mb-1">
                    <AlertCircle className="w-3 h-3 text-red-600" />
                    <span className="text-xs font-semibold text-red-700 dark:text-red-400">Emergency Contact</span>
                  </div>
                  <p className="text-xs text-red-600 dark:text-red-400">{emp.emergency_contact}</p>
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                className="w-full gap-2"
                onClick={() => onMessageUser?.(emp)}
              >
                <Mail className="w-3 h-3" /> Send Message
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredEmployees.length === 0 && (
        <Card className="border-border">
          <CardContent className="py-12 text-center">
            <User className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
            <p className="font-medium text-muted-foreground">No employees found</p>
            <p className="text-sm text-muted-foreground mt-1">Try adjusting your search or filters</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}