import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, BookOpen, Bot, Star, Clock, AlertCircle, X, Filter, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import SOPCard from "../components/sop/SOPCard";
import SOPFormDialog from "../components/sop/SOPFormDialog";
import SOPMaxSearch from "../components/sop/SOPMaxSearch";

const DEPARTMENTS = ["All", "Kitchen", "Front of House", "Bar", "Management", "Maintenance"];

const CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "opening", label: "Opening", emoji: "🌅" },
  { value: "closing", label: "Closing", emoji: "🌙" },
  { value: "cleaning", label: "Cleaning", emoji: "🧹" },
  { value: "food_safety", label: "Food Safety", emoji: "🛡️" },
  { value: "service", label: "Service Standards", emoji: "🍽️" },
  { value: "equipment", label: "Equipment", emoji: "🔧" },
  { value: "recipes", label: "Recipes", emoji: "📖" },
  { value: "hr", label: "HR", emoji: "👥" },
  { value: "emergency", label: "Emergency", emoji: "🚨" },
  { value: "other", label: "Other", emoji: "📋" },
];

const DEPT_EMOJIS = {
  "Kitchen": "🍳",
  "Front of House": "🍽️",
  "Bar": "🍸",
  "Management": "💼",
  "Maintenance": "🔧",
};

const RECENT_KEY = "sop_recent_ids";
const FAVS_KEY = "sop_fav_ids";

function getStored(key) {
  try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
}
function addToStored(key, id, max = 6) {
  const arr = [id, ...getStored(key).filter(x => x !== id)].slice(0, max);
  localStorage.setItem(key, JSON.stringify(arr));
}
function toggleStored(key, id) {
  const arr = getStored(key);
  const next = arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id];
  localStorage.setItem(key, JSON.stringify(next));
  return next.includes(id);
}

export default function SOPs() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("All");
  const [category, setCategory] = useState("all");
  const [tab, setTab] = useState("library"); // library | recents | favorites
  const [showForm, setShowForm] = useState(false);
  const [showMaxSearch, setShowMaxSearch] = useState(false);
  const [favIds, setFavIds] = useState(() => getStored(FAVS_KEY));
  const [recentIds] = useState(() => getStored(RECENT_KEY));

  const { data: sops = [], isLoading } = useQuery({
    queryKey: ["sops"],
    queryFn: () => base44.entities.SOP.filter({ status: "active" }),
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ["sop-assignments"],
    queryFn: () => base44.entities.SOPAssignment.list(),
  });

  const overdue = assignments.filter(a => a.status === "overdue").length;

  const handleFavToggle = (sopId, e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleStored(FAVS_KEY, sopId);
    setFavIds(getStored(FAVS_KEY));
  };

  const baseFiltered = useMemo(() => {
    return sops.filter(s => {
      if (dept !== "All" && s.department_name !== dept) return false;
      if (category !== "all" && s.category !== category) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.title.toLowerCase().includes(q) ||
          (s.tags || []).some(t => t.toLowerCase().includes(q)) ||
          (s.department_name || "").toLowerCase().includes(q) ||
          (s.content || "").toLowerCase().includes(q) ||
          (s.code || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [sops, dept, category, search]);

  const grouped = useMemo(() => {
    const map = {};
    baseFiltered.forEach(s => {
      const d = s.department_name || "General";
      if (!map[d]) map[d] = [];
      map[d].push(s);
    });
    return map;
  }, [baseFiltered]);

  const favSOPs = sops.filter(s => favIds.includes(s.id));
  const recentSOPs = recentIds.map(id => sops.find(s => s.id === id)).filter(Boolean);
  const displaySOPs = tab === "favorites" ? favSOPs : tab === "recents" ? recentSOPs : null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="bg-card border-b border-border px-4 md:px-8 py-5">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2.5">
                <BookOpen className="w-7 h-7 text-primary" /> SOP Library
              </h1>
              <p className="text-muted-foreground text-sm mt-1">Your restaurant knowledge base</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button variant="outline" className="gap-2 hidden sm:flex" onClick={() => setShowMaxSearch(true)}>
                <Bot className="w-4 h-4 text-primary" /> Ask Max
              </Button>
              <Button className="gap-2" onClick={() => setShowForm(true)}>
                <Plus className="w-4 h-4" /> New SOP
              </Button>
            </div>
          </div>

          {/* Stats + search row */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                className="pl-9 h-10"
                placeholder="Search SOPs, tags, procedures…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button className="absolute right-3 top-1/2 -translate-y-1/2" onClick={() => setSearch("")}>
                  <X className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              )}
            </div>
            <Button variant="outline" className="gap-2 sm:hidden" onClick={() => setShowMaxSearch(true)}>
              <Bot className="w-4 h-4 text-primary" />
            </Button>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5" /> {sops.length} SOPs</span>
              {overdue > 0 && (
                <span className="flex items-center gap-1.5 text-destructive"><AlertCircle className="w-3.5 h-3.5" /> {overdue} overdue</span>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mt-4">
            {[
              { id: "library", label: "Library" },
              { id: "recents", label: `Recent${recentSOPs.length > 0 ? ` (${recentSOPs.length})` : ""}` },
              { id: "favorites", label: `Favorites${favSOPs.length > 0 ? ` (${favSOPs.length})` : ""}` },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`text-xs px-4 py-2 rounded-lg font-medium transition-colors ${
                  tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Body: sidebar + content */}
      <div className="flex-1 flex max-w-6xl mx-auto w-full">

        {/* Sidebar — desktop only */}
        <aside className="hidden md:block w-52 shrink-0 border-r border-border py-5 px-3 space-y-5">
          {/* Departments */}
          <div>
            <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2 px-2">Department</p>
            <div className="space-y-0.5">
              {DEPARTMENTS.map(d => (
                <button
                  key={d}
                  onClick={() => { setDept(d); setTab("library"); }}
                  className={`w-full flex items-center gap-2 text-sm px-3 py-2 rounded-xl transition-colors text-left ${
                    dept === d && tab === "library"
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {d !== "All" && <span className="text-base">{DEPT_EMOJIS[d]}</span>}
                  {d === "All" && <BookOpen className="w-4 h-4" />}
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div>
            <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2 px-2">Category</p>
            <div className="space-y-0.5">
              {CATEGORIES.map(c => (
                <button
                  key={c.value}
                  onClick={() => { setCategory(c.value); setTab("library"); }}
                  className={`w-full flex items-center gap-2 text-xs px-3 py-1.5 rounded-xl transition-colors text-left ${
                    category === c.value && tab === "library"
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {c.emoji && <span>{c.emoji}</span>}
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 min-w-0 px-4 md:px-6 py-5">

          {/* Mobile filters */}
          <div className="md:hidden flex gap-2 mb-4 overflow-x-auto pb-1">
            {DEPARTMENTS.map(d => (
              <button
                key={d}
                onClick={() => { setDept(d); setTab("library"); }}
                className={`shrink-0 text-xs px-3 py-1.5 rounded-full border transition-colors ${
                  dept === d && tab === "library"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-border text-muted-foreground"
                }`}
              >
                {DEPT_EMOJIS[d] || ""} {d}
              </button>
            ))}
          </div>

          {/* Category pills — mobile */}
          <div className="md:hidden flex gap-2 mb-4 overflow-x-auto pb-1">
            {CATEGORIES.map(c => (
              <button
                key={c.value}
                onClick={() => { setCategory(c.value); setTab("library"); }}
                className={`shrink-0 text-xs px-3 py-1.5 rounded-full border transition-colors ${
                  category === c.value && tab === "library"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-border text-muted-foreground"
                }`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>

          {/* Overdue alert */}
          {overdue > 0 && tab === "library" && (
            <div className="flex items-center gap-3 bg-destructive/10 border border-destructive/30 rounded-xl px-4 py-3 mb-4">
              <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
              <span className="text-sm text-destructive">{overdue} overdue assignment{overdue > 1 ? "s" : ""} need attention</span>
            </div>
          )}

          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[1,2,3,4,5,6].map(i => <div key={i} className="bg-card border border-border rounded-xl h-32 animate-pulse" />)}
            </div>
          ) : displaySOPs !== null ? (
            /* Recents / Favorites view */
            displaySOPs.length === 0 ? (
              <div className="text-center py-20">
                <Star className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
                <p className="font-semibold text-muted-foreground">
                  {tab === "favorites" ? "No favorites yet" : "No recent SOPs"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {tab === "favorites" ? "Star SOPs to save them here" : "SOPs you open will appear here"}
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {displaySOPs.map(sop => (
                  <SOPCard
                    key={sop.id}
                    sop={sop}
                    assignments={assignments}
                    isFav={favIds.includes(sop.id)}
                    onFavToggle={handleFavToggle}
                    onOpen={() => addToStored(RECENT_KEY, sop.id)}
                  />
                ))}
              </div>
            )
          ) : (
            /* Library grouped view */
            search.trim() ? (
              /* Flat search results */
              baseFiltered.length === 0 ? (
                <div className="text-center py-20">
                  <Search className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
                  <p className="font-semibold text-muted-foreground">No SOPs match "{search}"</p>
                  <button onClick={() => setShowMaxSearch(true)} className="text-sm text-primary mt-2 underline">
                    Ask Max instead
                  </button>
                </div>
              ) : (
                <div>
                  <p className="text-xs text-muted-foreground mb-3">{baseFiltered.length} results for "{search}"</p>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {baseFiltered.map(sop => (
                      <SOPCard
                        key={sop.id}
                        sop={sop}
                        assignments={assignments}
                        isFav={favIds.includes(sop.id)}
                        onFavToggle={handleFavToggle}
                        onOpen={() => addToStored(RECENT_KEY, sop.id)}
                      />
                    ))}
                  </div>
                </div>
              )
            ) : Object.keys(grouped).length === 0 ? (
              <div className="text-center py-20">
                <BookOpen className="w-14 h-14 text-muted-foreground/20 mx-auto mb-4" />
                <p className="font-semibold text-muted-foreground text-lg">No SOPs found</p>
                <p className="text-sm text-muted-foreground mt-1 mb-5">
                  {dept !== "All" || category !== "all" ? "Try changing your filters" : "Create your first SOP to get started"}
                </p>
                <Button className="gap-2" onClick={() => setShowForm(true)}>
                  <Plus className="w-4 h-4" /> Create SOP
                </Button>
              </div>
            ) : (
              <div className="space-y-8">
                {Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b)).map(([deptName, deptSOPs]) => (
                  <div key={deptName}>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-lg">{DEPT_EMOJIS[deptName] || "📋"}</span>
                      <h2 className="text-sm font-bold text-foreground">{deptName}</h2>
                      <span className="text-xs text-muted-foreground">({deptSOPs.length})</span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {deptSOPs.map(sop => (
                        <SOPCard
                          key={sop.id}
                          sop={sop}
                          assignments={assignments}
                          isFav={favIds.includes(sop.id)}
                          onFavToggle={handleFavToggle}
                          onOpen={() => addToStored(RECENT_KEY, sop.id)}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>

      {showForm && <SOPFormDialog open onOpenChange={setShowForm} />}
      {showMaxSearch && <SOPMaxSearch open onOpenChange={setShowMaxSearch} sops={sops} />}
    </div>
  );
}