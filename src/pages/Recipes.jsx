import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Plus, Search, Filter, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import RecipeCard from "../components/RecipeCard";
import RecipeFormDialog from "../components/RecipeFormDialog";

export default function Recipes() {
  const [search, setSearch] = useState("");
  const [cuisineFilter, setCuisineFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const { data: recipes = [], isLoading } = useQuery({
    queryKey: ["recipes"],
    queryFn: () => base44.entities.Recipe.list("-created_date", 100),
  });

  const createRecipe = useMutation({
    mutationFn: (data) => base44.entities.Recipe.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      setShowForm(false);
    },
  });

  const filtered = recipes.filter((r) => {
    const matchesSearch = !search || r.title?.toLowerCase().includes(search.toLowerCase());
    const matchesCuisine = cuisineFilter === "all" || r.cuisine === cuisineFilter;
    const matchesCategory = categoryFilter === "all" || r.category === categoryFilter;
    return matchesSearch && matchesCuisine && matchesCategory;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Recipe Collection</h1>
          <p className="text-muted-foreground text-sm mt-1">{recipes.length} recipes in your library</p>
        </div>
        <div className="flex gap-2">
          <Link to="/ai-assistant">
            <Button variant="outline" className="rounded-xl gap-2">
              <Sparkles className="w-4 h-4" /> AI Generate
            </Button>
          </Link>
          <Button className="rounded-xl gap-2" onClick={() => setShowForm(true)}>
            <Plus className="w-4 h-4" /> Add Recipe
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search recipes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 rounded-xl"
          />
        </div>
        <Select value={cuisineFilter} onValueChange={setCuisineFilter}>
          <SelectTrigger className="w-full sm:w-40 rounded-xl">
            <SelectValue placeholder="Cuisine" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Cuisines</SelectItem>
            {["Italian","French","Mexican","Japanese","Indian","Thai","American","Mediterranean","Chinese","Korean"].map(c => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-40 rounded-xl">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {["Appetizer","Main Course","Dessert","Soup","Salad","Side Dish","Breakfast","Beverage","Snack"].map(c => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Recipe Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border p-16 text-center">
          <span className="text-5xl mb-4 block">📖</span>
          <p className="text-lg font-heading font-semibold text-foreground mb-2">No recipes found</p>
          <p className="text-muted-foreground text-sm mb-5">
            {search || cuisineFilter !== "all" || categoryFilter !== "all"
              ? "Try adjusting your filters"
              : "Start building your collection"}
          </p>
          <Button className="rounded-xl gap-2" onClick={() => setShowForm(true)}>
            <Plus className="w-4 h-4" /> Add Your First Recipe
          </Button>
        </div>
      )}

      <RecipeFormDialog open={showForm} onClose={() => setShowForm(false)} onSave={(data) => createRecipe.mutate(data)} saving={createRecipe.isPending} />
    </div>
  );
}