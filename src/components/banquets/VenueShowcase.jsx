import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Sparkles, Users, LayoutGrid, Zap, Eye, Share2, Link2
} from "lucide-react";

export default function VenueShowcase() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Venue Showcase</h2>
        <p className="text-muted-foreground">
          Showcase your spaces with interactive 3D tours and generate qualified leads
        </p>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          {
            icon: Eye,
            title: "Interactive 3D Visualization",
            description: "Let clients explore your venue with immersive 3D walkthroughs in photo-realistic detail",
            badge: "Premium"
          },
          {
            icon: Users,
            title: "Lead Generation",
            description: "Generate instant leads from website visitors with interactive content tools",
            badge: "High ROI"
          },
          {
            icon: Zap,
            title: "Accelerated Planning",
            description: "Speed up the event planning process and close more bookings faster",
            badge: "Time Saving"
          },
          {
            icon: Sparkles,
            title: "Customer Conversion",
            description: "Win customers over by showcasing their event in photo-realistic 3D",
            badge: "Proven"
          }
        ].map((feature, i) => {
          const Icon = feature.icon;
          return (
            <Card key={i} className="border-border hover:border-primary/50 transition-colors">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-foreground">{feature.title}</h3>
                      <Badge variant="secondary" className="text-xs">{feature.badge}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Call to Action */}
      <Card className="border-primary/30 bg-gradient-to-r from-primary/5 to-primary/10">
        <CardContent className="pt-8 pb-8">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h3 className="font-semibold text-lg text-foreground mb-1">Ready to showcase your space?</h3>
              <p className="text-sm text-muted-foreground">
                Start generating leads and accelerating bookings with interactive 3D tours
              </p>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <Button variant="outline" className="gap-2">
                <Link2 className="w-4 h-4" /> Get Link
              </Button>
              <Button className="gap-2">
                <Share2 className="w-4 h-4" /> Start Showcase
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Preview */}
      <Card className="border-border overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LayoutGrid className="w-5 h-5" /> Preview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <Eye className="w-6 h-6 text-primary" />
              </div>
              <p className="text-muted-foreground">Interactive 3D showcase will appear here</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}