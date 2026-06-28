import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Plus, Search, Package, AlertTriangle, Edit, Trash2, Upload, Check, X, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import IngredientFormDialog from "../components/IngredientFormDialog";
import BulkUploadDialog from "../components/BulkUploadDialog";
import InventoryKPIs from "../components/inventory/InventoryKPIs";
import InventoryForecast from "../components/inventory/InventoryForecast";
import AutoOrderSuggestions from "../components/inventory/AutoOrderSuggestions";
import PriceChangeAlerts from "../components/inventory/PriceChangeAlerts";
import { useSelectedVenue } from "../components/VenueSwitcher";
import { format } from "date-fns";

function InlineCountEditor({ item, onSave }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(String(item.quantity ?? ""));
  const inputRef = useRef(null);

  const start = () => { setVal(String(item.quantity ?? "")); setEditing(true); setTimeout(() => inputRef.current?.select(), 50); };
  const cancel = () => setEditing(false);
  const save = () => { const n = parseFloat(val); if (!isNaN(n)) onSave(n); setEditing(false); };
  const onKey = (e) => { if (e.key === "Enter") save(); if (e.key === "Escape") cancel(); };

  if (editing) {
    return (
      <div className="flex items-center gap-1">
        <Input
          ref={inputRef}
          type="number"
          value={val}
          onChange={e => setVal(e.target.value)}
          onKeyDown={onKey}
          className="h-7 w-20 text-xs rounded-lg px-2"
          step="any"
        />
        <span className="text-xs text-muted-foreground">{item.unit}</span>
        <button onClick={save} className="p-1 rounded text-green-400 hover:bg-green-500/10"><Check className="w-3.5 h-3.5" /></button>
        <button onClick={cancel} className="p-1 rounded text-muted-foreground hover:bg-muted"><X className="w-3.5 h-3.5" /></button>
      </div>
    );
  }

  return (
    <button
      onClick={start}
      title="Click to update count"
      className="text-xs text-muted-foreground hover:text-foreground hover:underline transition-colors text-left"
    >
      {item.quantity ?? "—"} {item.unit}
      {item.cost_per_unit ? ` · $${item.cost_per_unit}/${item.unit}` : ""}
      {item.supplier ? ` · ${item.supplier}` : ""}
      {item.last_counted ? ` · Counted ${format(new Date(item.last_counted), "MMM d")}` : ""}
    </button>
  );
}

export default function Inventory() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [selectedVenueId] = useSelectedVenue();
  const queryClient = useQueryClient();

  const { data: ingredients = [], isLoading } = useQuery({
    queryKey: ["ingredients"],
    queryFn: () => base44.entities.Ingredient.list("name", 500),
    refetchInterval: 30000, // real-time: refresh every 30s
  });

  const { data: venues = [] } = useQuery({
    queryKey: ["venues-list"],
    queryFn: () => base44.entities.Venue.list(),
    staleTime: 60000,
  });

  const createIngredient = useMutation({
    mutationFn: (data) => base44.entities.Ingredient.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["ingredients"] }); setShowForm(false); },
  });

  const updateIngredient = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Ingredient.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["ingredients"] }); setEditItem(null); },
  });

  const deleteIngredient = useMutation({
    mutationFn: (id) => base44.entities.Ingredient.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ingredients"] }),
  });

  const handleInlineCount = (item, newQty) => {
    updateIngredient.mutate({
      id: item.id,
      data: { quantity: newQty, in_stock: newQty > 0, last_counted: new Date().toISOString() }
    });
  };

  // Filter by venue (global switcher or per-item venue_id)
  const venueFiltered = ingredients.filter(i => {
    if (selectedVenueId === "all") return true;
    return i.venue_id === selectedVenueId;
  });

  const categories = [...new Set(ingredients.map(i => i.category).filter(Boolean))];

  const filtered = venueFiltered.filter(i => {
    const matchSearch = !search || i.name?.toLowerCase().includes(search.toLowerCase());
    const matchCat = categoryFilter === "all" || i.category === categoryFilter;
    return matchSearch && matchCat;
  });

  const lowStock = venueFiltered.filter(i => i.in_stock && i.low_stock_threshold && i.quantity <= i.low_stock_threshold);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Inventory</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {venueFiltered.length} ingredients tracked
            {selectedVenueId !== "all" && venues.find(v => v.id === selectedVenueId) && (
              <span className="ml-2 inline-flex items-center gap-1 text-primary">
                <Building2 className="w-3 h-3" />
                {venues.find(v => v.id === selectedVenueId)?.name}
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-xl gap-2" onClick={() => setBulkUploadOpen(true)}>
            <Upload className="w-4 h-4" /> Bulk Upload
          </Button>
          <Button className="rounded-xl gap-2" onClick={() => setShowForm(true)}>
            <Plus className="w-4 h-4" /> Add Ingredient
          </Button>
        </div>
      </div>

      {/* Price Change Alerts */}
      <PriceChangeAlerts />

      {/* KPI Dashboard */}
      <InventoryKPIs ingredients={venueFiltered} />

      {/* Low stock alert */}
      {lowStock.length > 0 && (
        <div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-foreground">{lowStock.length} items running low</p>
            <p className="text-xs text-muted-foreground mt-1">{lowStock.map(i => i.name).join(", ")}</p>
          </div>
        </div>
      )}

      {/* Auto-Order Suggestions */}
      <AutoOrderSuggestions ingredients={venueFiltered} />

      {/* AI Forecast */}
      <InventoryForecast ingredients={venueFiltered} />

      {/* Search + Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search ingredients…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 rounded-xl" />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-44 rounded-xl">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Ingredient List */}
      {filtered.length > 0 ? (
        <div className="space-y-6">
          {(search || categoryFilter !== "all" ? ["Results"] : categories.length > 0 ? categories : ["Uncategorized"]).map((cat) => {
            const items = (search || categoryFilter !== "all")
              ? filtered
              : filtered.filter((i) => (cat === "Uncategorized" ? !i.category : i.category === cat));
            if (items.length === 0) return null;
            return (
              <div key={cat}>
                <h3 className="font-heading font-semibold text-foreground mb-3">{cat}</h3>
                <div className="bg-card rounded-2xl border border-border divide-y divide-border overflow-hidden">
                  {items.map((item) => {
                    const isLow = item.in_stock && item.low_stock_threshold && item.quantity <= item.low_stock_threshold;
                    return (
                      <div key={item.id} className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${isLow ? "bg-amber-400" : item.in_stock ? "bg-green-500" : "bg-muted-foreground/30"}`} />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-sm text-foreground truncate">{item.name}</p>
                            <InlineCountEditor item={item} onSave={(qty) => handleInlineCount(item, qty)} />
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {isLow && <Badge className="text-xs bg-amber-500/20 text-amber-400 border-amber-500/30">Low</Badge>}
                          {!item.in_stock && <Badge variant="destructive" className="text-xs">Out</Badge>}
                          {item.venue_name && selectedVenueId === "all" && (
                            <Badge variant="outline" className="text-xs hidden sm:inline-flex">{item.venue_name}</Badge>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditItem(item)}>
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Remove {item.name}?</AlertDialogTitle>
                                <AlertDialogDescription>This ingredient will be permanently removed from your inventory.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                                <AlertDialogAction className="rounded-xl bg-destructive" onClick={() => deleteIngredient.mutate(item.id)}>Remove</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border p-16 text-center">
          <Package className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-lg font-heading font-semibold text-foreground mb-2">Your pantry is empty</p>
          <p className="text-muted-foreground text-sm mb-5">Start tracking your ingredients to stay organized</p>
          <Button className="rounded-xl gap-2" onClick={() => setShowForm(true)}>
            <Plus className="w-4 h-4" /> Add First Ingredient
          </Button>
        </div>
      )}

      <IngredientFormDialog
        open={showForm || !!editItem}
        onClose={() => { setShowForm(false); setEditItem(null); }}
        onSave={(data) => editItem
          ? updateIngredient.mutate({ id: editItem.id, data })
          : createIngredient.mutate(data)
        }
        saving={createIngredient.isPending || updateIngredient.isPending}
        initialData={editItem}
      />

      <BulkUploadDialog
        open={bulkUploadOpen}
        onClose={() => setBulkUploadOpen(false)}
      />
    </div>
  );
}