import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { TrendingUp, TrendingDown, Minus, ChevronLeft, ChevronRight, Newspaper } from "lucide-react";

const TREND_ICON = { up: TrendingUp, down: TrendingDown, neutral: Minus };
const TREND_COLOR = { up: "text-red-500", down: "text-green-500", neutral: "text-muted-foreground" };

async function fetchFoodNews() {
  const result = await base44.integrations.Core.InvokeLLM({
    prompt: "Search for the 6 most recent and relevant news articles (American national news AND local/regional US news) that would affect food prices for restaurants and professional kitchens. Focus on: commodity prices, supply chain disruptions, weather impacts on crops, tariffs, inflation, fuel costs affecting food delivery, and labor costs. For each article give a short punchy headline, a 1-sentence summary, a price impact direction (up/down/neutral), and a source name. Return today's most current articles.",
    add_context_from_internet: true,
    response_json_schema: {
      type: "object",
      properties: {
        articles: {
          type: "array",
          items: {
            type: "object",
            properties: {
              headline: { type: "string" },
              summary: { type: "string" },
              source: { type: "string" },
              impact: { type: "string", enum: ["up", "down", "neutral"] },
              category: { type: "string" }
            }
          }
        }
      }
    }
  });
  return result.articles || [];
}

export default function NewsReel() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const VISIBLE = 1;

  const { data: articles = [], isLoading } = useQuery({
    queryKey: ["food-news"],
    queryFn: fetchFoodNews,
    staleTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (articles.length <= VISIBLE) return;
    const timer = setInterval(() => {
      setCurrentIndex((i) => (i + 1) % articles.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [articles.length]);

  const canPrev = currentIndex > 0;
  const canNext = currentIndex < articles.length - 1;

  const visible = articles.slice(currentIndex, currentIndex + VISIBLE);

  return (
    <div className="bg-card rounded-2xl border border-border p-5 space-y-4 h-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Newspaper className="w-4 h-4 text-primary" />
          <h2 className="font-display text-lg font-bold text-foreground">Market &amp; Food News</h2>
          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">Live</span>
        </div>
        {articles.length > VISIBLE && (
          <div className="flex gap-1">
            <button onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))} disabled={!canPrev} className="w-7 h-7 rounded-lg border border-border flex items-center justify-center hover:bg-muted disabled:opacity-30 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentIndex((i) => Math.min(articles.length - 1, i + 1))} disabled={!canNext} className="w-7 h-7 rounded-lg border border-border flex items-center justify-center hover:bg-muted disabled:opacity-30 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="bg-muted rounded-xl p-4 space-y-2 animate-pulse">
              <div className="h-3 bg-muted-foreground/20 rounded w-1/3" />
              <div className="h-4 bg-muted-foreground/20 rounded w-full" />
              <div className="h-3 bg-muted-foreground/20 rounded w-4/5" />
              <div className="h-3 bg-muted-foreground/20 rounded w-3/5" />
            </div>
          ))}
        </div>
      ) : articles.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">Unable to load news. Check back shortly.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {visible.map((article, idx) => {
              const Icon = TREND_ICON[article.impact] || Minus;
              const color = TREND_COLOR[article.impact] || "text-muted-foreground";
              return (
                <div key={currentIndex + idx} className="bg-muted/50 rounded-xl p-4 space-y-2 hover:bg-muted transition-colors border border-border/50 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground font-medium truncate">{article.source}</span>
                      <div className={`flex items-center gap-1 shrink-0 ${color}`}>
                        <Icon className="w-3.5 h-3.5" />
                        <span className="text-xs font-semibold">{article.impact === "up" ? "Price up" : article.impact === "down" ? "Price down" : "Watch"}</span>
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-foreground leading-snug">{article.headline}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{article.summary}</p>
                  </div>
                  {article.category && (
                    <span className="inline-block text-xs bg-background border border-border text-muted-foreground px-2 py-0.5 rounded-full w-fit">{article.category}</span>
                  )}
                </div>
              );
            })}
          </div>

          {articles.length > VISIBLE && (
            <div className="flex justify-center gap-1.5 pt-1">
              {Array.from({ length: articles.length }).map((_, i) => (
                <button key={i} onClick={() => setCurrentIndex(i)} className={`w-1.5 h-1.5 rounded-full transition-colors ${i === currentIndex ? "bg-primary" : "bg-muted-foreground/30"}`} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}