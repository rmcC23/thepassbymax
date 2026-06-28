import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Building2, Link, CheckCircle2 } from "lucide-react";

export default function JobBoardsPanel() {
  const [connections, setConnections] = useState({
    indeed: { connected: false, apiKey: "", accountName: "" },
    ziprecruiter: { connected: false, apiKey: "", accountName: "" },
    linkedin: { connected: false, apiKey: "", accountName: "" },
    glassdoor: { connected: false, apiKey: "", accountName: "" },
  });

  const handleConnect = (platform) => {
    // In a real implementation, this would trigger OAuth or validate API keys
    setConnections(prev => ({
      ...prev,
      [platform]: { ...prev[platform], connected: true }
    }));
  };

  const handleDisconnect = (platform) => {
    setConnections(prev => ({
      ...prev,
      [platform]: { ...prev[platform], connected: false }
    }));
  };

  const updateConnection = (platform, field, value) => {
    setConnections(prev => ({
      ...prev,
      [platform]: { ...prev[platform], [field]: value }
    }));
  };

  const platforms = [
    {
      id: "indeed",
      name: "Indeed",
      description: "Post jobs to the world's #1 job site",
      color: "bg-blue-600",
      docs: "https://employer.indeed.com/"
    },
    {
      id: "ziprecruiter",
      name: "ZipRecruiter",
      description: "AI-powered hiring platform",
      color: "bg-red-600",
      docs: "https://www.ziprecruiter.com/"
    },
    {
      id: "linkedin",
      name: "LinkedIn",
      description: "Professional networking and job postings",
      color: "bg-blue-700",
      docs: "https://business.linkedin.com/talent-solutions"
    },
    {
      id: "glassdoor",
      name: "Glassdoor",
      description: "Employer branding and job listings",
      color: "bg-green-600",
      docs: "https://www.glassdoor.com/employers/"
    }
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        {platforms.map((platform) => {
          const conn = connections[platform.id];
          return (
            <Card key={platform.id} className="border-border">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg ${platform.color} flex items-center justify-center`}>
                      <Building2 className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{platform.name}</CardTitle>
                      <CardDescription className="text-xs">{platform.description}</CardDescription>
                    </div>
                  </div>
                  {conn.connected && (
                    <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                      <CheckCircle2 className="w-3 h-3 mr-1" /> Connected
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {!conn.connected ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor={`${platform.id}-account`}>Account Name</Label>
                      <Input
                        id={`${platform.id}-account`}
                        placeholder="Your company account name"
                        value={conn.accountName}
                        onChange={(e) => updateConnection(platform.id, "accountName", e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`${platform.id}-key`}>API Key</Label>
                      <Input
                        id={`${platform.id}-key`}
                        type="password"
                        placeholder="Enter your API key"
                        value={conn.apiKey}
                        onChange={(e) => updateConnection(platform.id, "apiKey", e.target.value)}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleConnect(platform.id)}
                        disabled={!conn.apiKey || !conn.accountName}
                        className="flex-1"
                      >
                        <Link className="w-4 h-4 mr-2" /> Connect
                      </Button>
                      <Button variant="outline" asChild>
                        <a href={platform.docs} target="_blank" rel="noopener noreferrer">
                          Docs
                        </a>
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-xs text-muted-foreground">Account</p>
                      <p className="text-sm font-medium">{conn.accountName || "Not specified"}</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-xs text-muted-foreground">API Key</p>
                      <p className="text-sm font-mono">••••••••••••{conn.apiKey?.slice(-4) || "••••"}</p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => handleDisconnect(platform.id)}
                      className="w-full border-destructive/50 text-destructive hover:bg-destructive/10"
                    >
                      Disconnect
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-border bg-muted/30">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Building2 className="w-5 h-5 text-muted-foreground mt-0.5" />
            <div className="text-sm text-muted-foreground">
              <p className="font-medium text-foreground mb-1">How to get your API keys</p>
              <p>
                Each platform requires an employer account. Visit their documentation links above to set up your account and generate API credentials.
                Once connected, job postings from the Applicant Tracking System will automatically sync to these platforms.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}