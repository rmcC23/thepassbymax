import { Link } from "react-router-dom";
import { Clock, Users, Sparkles, DollarSign } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function RecipeCard({ recipe }) {
  const totalTime = (recipe.prep_time_minutes || 0) + (recipe.cook_time_minutes || 0);

  return (
    <Link to={`/recipes/${recipe.id}`} className="group block">
      <div className="bg-card rounded-2xl border border-border overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
        <div className="aspect-[4/3] relative overflow-hidden">
          {recipe.image_url ? (
            <img
              src={recipe.image_url}
              alt={recipe.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
              <span className="text-4xl">🍽️</span>
            </div>
          )}
          {recipe.is_ai_generated && (
            <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span className="text-xs text-white font-medium">AI</span>
            </div>
          )}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
            <h3 className="font-display text-lg font-semibold text-white leading-tight">{recipe.title}</h3>
          </div>
        </div>
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            {totalTime > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {totalTime}m
              </span>
            )}
            {recipe.servings && (
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> {recipe.servings}
              </span>
            )}
            {recipe.estimated_cost > 0 && (
              <span className="flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5" /> ${recipe.estimated_cost?.toFixed(2)}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recipe.cuisine && <Badge variant="secondary" className="text-xs">{recipe.cuisine}</Badge>}
            {recipe.difficulty && <Badge variant="outline" className="text-xs">{recipe.difficulty}</Badge>}
          </div>
        </div>
      </div>
    </Link>
  );
}