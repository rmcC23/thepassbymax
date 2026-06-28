import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Clock, Users, DollarSign, Sparkles, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import RecipeFormDialog from "../components/RecipeFormDialog";

export default function RecipeDetail() {
  const { recipeId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data: recipe, isLoading } = useQuery({
    queryKey: ["recipe", recipeId],
    queryFn: () => base44.entities.Recipe.get(recipeId),
  });

  const updateRecipe = useMutation({
    mutationFn: (data) => base44.entities.Recipe.update(recipeId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recipe", recipeId] });
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      setEditing(false);
    },
  });

  const deleteRecipe = useMutation({
    mutationFn: () => base44.entities.Recipe.delete(recipeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      navigate("/recipes");
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="p-10 text-center">
        <p className="text-muted-foreground">Recipe not found</p>
        <Button variant="outline" className="mt-4 rounded-xl" onClick={() => navigate("/recipes")}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Recipes
        </Button>
      </div>
    );
  }

  const totalTime = (recipe.prep_time_minutes || 0) + (recipe.cook_time_minutes || 0);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Hero Image */}
      <div className="relative h-64 md:h-96 overflow-hidden">
        {recipe.image_url ? (
          <img src={recipe.image_url} alt={recipe.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
            <span className="text-6xl">🍽️</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute top-4 left-4">
          <Button variant="ghost" className="rounded-xl bg-black/40 text-white hover:bg-black/60" onClick={() => navigate("/recipes")}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
        </div>
        <div className="absolute bottom-6 left-6 right-6">
          <div className="flex items-center gap-2 mb-2">
            {recipe.is_ai_generated && (
              <Badge className="bg-amber-500/80 text-white border-0 gap-1">
                <Sparkles className="w-3 h-3" /> AI Generated
              </Badge>
            )}
            {recipe.cuisine && <Badge variant="secondary" className="bg-white/20 text-white border-0">{recipe.cuisine}</Badge>}
            {recipe.difficulty && <Badge variant="secondary" className="bg-white/20 text-white border-0">{recipe.difficulty}</Badge>}
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-white">{recipe.title}</h1>
        </div>
      </div>

      <div className="p-6 md:p-10 space-y-8">
        {/* Quick Stats */}
        <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
          {totalTime > 0 && (
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              <span><strong className="text-foreground">{totalTime}</strong> minutes total</span>
            </span>
          )}
          {recipe.servings && (
            <span className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              <span><strong className="text-foreground">{recipe.servings}</strong> servings</span>
            </span>
          )}
          {recipe.estimated_cost > 0 && (
            <span className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" />
              <span><strong className="text-foreground">${recipe.estimated_cost?.toFixed(2)}</strong> estimated cost</span>
            </span>
          )}
        </div>

        {/* Description */}
        {recipe.description && (
          <p className="text-muted-foreground leading-relaxed">{recipe.description}</p>
        )}

        {/* Ingredients */}
        {recipe.ingredients_list && (
          <div>
            <h2 className="font-display text-xl font-bold text-foreground mb-4">Ingredients</h2>
            <div className="bg-card rounded-2xl border border-border p-5">
              {recipe.ingredients_list.split("\n").filter(Boolean).map((line, i) => (
                <div key={i} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                  <div className="w-2 h-2 rounded-full bg-primary/50 shrink-0" />
                  <span className="text-sm text-foreground">{line}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Instructions */}
        {recipe.instructions && (
          <div>
            <h2 className="font-display text-xl font-bold text-foreground mb-4">Instructions</h2>
            <div className="space-y-4">
              {recipe.instructions.split("\n").filter(Boolean).map((step, i) => (
                <div key={i} className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shrink-0">
                    {i + 1}
                  </div>
                  <p className="text-sm text-foreground leading-relaxed pt-1.5">{step}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {recipe.notes && (
          <div className="bg-muted rounded-2xl p-5">
            <h3 className="font-heading font-semibold text-foreground mb-2">Chef's Notes</h3>
            <p className="text-sm text-muted-foreground">{recipe.notes}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-4 border-t border-border">
          <Button variant="outline" className="rounded-xl gap-2" onClick={() => setEditing(true)}>
            <Edit className="w-4 h-4" /> Edit
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="rounded-xl gap-2 text-destructive hover:text-destructive">
                <Trash2 className="w-4 h-4" /> Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this recipe?</AlertDialogTitle>
                <AlertDialogDescription>This action cannot be undone. The recipe will be permanently removed.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                <AlertDialogAction className="rounded-xl bg-destructive" onClick={() => deleteRecipe.mutate()}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <RecipeFormDialog
        open={editing}
        onClose={() => setEditing(false)}
        onSave={(data) => updateRecipe.mutate(data)}
        saving={updateRecipe.isPending}
        initialData={recipe}
      />
    </div>
  );
}