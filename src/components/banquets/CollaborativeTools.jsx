import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  LayoutGrid, MessageSquare, FileStack, Users, AlertCircle, CheckCircle2, Zap
} from "lucide-react";

export default function CollaborativeTools() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Collaborative Planning</h2>
        <p className="text-muted-foreground">
          Tools for planners and suppliers to manage spaces collaboratively
        </p>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          {
            icon: LayoutGrid,
            title: "Event Diagrams",
            description: "Automate event diagrams and create to-scale layouts within minutes",
            status: "active"
          },
          {
            icon: MessageSquare,
            title: "Real-Time Collaboration",
            description: "Improve communication with commenting, file storage, and instant updates",
            status: "active"
          },
          {
            icon: AlertCircle,
            title: "3D Walkthroughs",
            description: "Take stakeholders on a photo-realistic 3D walkthrough of the event space",
            status: "active"
          },
          {
            icon: Users,
            title: "Seating & Meals",
            description: "Manage attendee details with visual seating charts and meal management",
            status: "active"
          }
        ].map((feature, i) => {
          const Icon = feature.icon;
          return (
            <Card key={i} className="border-border hover:border-primary/50 transition-colors">
              <CardContent className="pt-6">
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground mt-1">{feature.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-green-600">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Ready to use
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Workflow */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Workflow</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[
              { step: 1, label: "Create Event", desc: "Set up your event with basic details" },
              { step: 2, label: "Design Layout", desc: "Use diagrams to design the space layout" },
              { step: 3, label: "Collaborate", desc: "Share with suppliers and get real-time feedback" },
              { step: 4, label: "Finalize", desc: "Confirm seating, meals, and logistics" }
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0 font-semibold text-sm text-primary">
                  {item.step}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                {i < 3 && <div className="w-0.5 h-8 bg-border ml-5" />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Call to Action */}
      <Card className="border-primary/30 bg-gradient-to-r from-primary/5 to-primary/10">
        <CardContent className="pt-8 pb-8">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h3 className="font-semibold text-lg text-foreground mb-1">Ready to streamline planning?</h3>
              <p className="text-sm text-muted-foreground">
                Enable real-time collaboration across your entire event team
              </p>
            </div>
            <Button className="gap-2 flex-shrink-0">
              <Zap className="w-4 h-4" /> Enable Collaboration
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}