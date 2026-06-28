import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { buildMaxLiveContext } from "@/lib/maxLiveContext";
import { Loader2, Send, Bot, User, Lightbulb, TrendingUp, DollarSign, MapPin, Wine, ChefHat, ClipboardList, Lock, Trash2 } from "lucide-react";
import { useChatHistory } from "@/hooks/useChatHistory";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

const isFullAccess = (user) => {
  const fullRoles = ["admin", "owner", "director", "general_manager", "manager"];
  return fullRoles.includes(user?.role);
};

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

export default function AIAssistant() {
  const [user, setUser] = useState(null);
  const [userLoaded, setUserLoaded] = useState(false);

  useEffect(() => {
    base44.auth.me().then(u => { setUser(u); setUserLoaded(true); }).catch(() => setUserLoaded(true));
  }, []);

  const fullAccess = isFullAccess(user);

  const firstName = user?.full_name?.split(" ")[0] || null;
  const greeting = firstName ? `Good ${getTimeOfDay()}, ${firstName}.` : `Good ${getTimeOfDay()}.`;

  const initialMessage = fullAccess
    ? `${greeting}\n\nI'm Max — your AI Operating System.\n\nI'm not just a chatbot. I'm your **Chief Executive Assistant**, **Operations Director**, **Financial Analyst**, and **Business Consultant** — all in one.\n\nWhat would you like to tackle first?`
    : `Good ${getTimeOfDay()}.\n\nI'm Max. I can help you find recipes and navigate the tools available to your account.\n\nWhat do you need?`;

  const defaultMsg = `Good ${getTimeOfDay()}.\n\nI'm Max — your AI Operating System.\n\nI'm not just a chatbot. I'm your **Chief Executive Assistant**, **Operations Director**, **Financial Analyst**, and **Business Consultant** — all in one.\n\nWhat would you like to tackle first?`;
  const { messages, setMessages, addMessage, clearHistory } = useChatHistory(defaultMsg);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [liveContext, setLiveContext] = useState("");
  const messagesEndRef = useRef(null);

  // Update greeting when user loads (only if history is brand new)
  useEffect(() => {
    if (userLoaded && messages.length === 1) {
      const fn = user?.full_name?.split(" ")[0] || null;
      const g = fn ? `Good ${getTimeOfDay()}, ${fn}.` : `Good ${getTimeOfDay()}.`;
      const msg = fullAccess
        ? `${g}\n\nI'm Max — your AI Operating System.\n\nI'm not just a chatbot. I'm your **Chief Executive Assistant**, **Operations Director**, **Financial Analyst**, and **Business Consultant** — all in one.\n\nWhat would you like to tackle first?`
        : `Good ${getTimeOfDay()}.\n\nI'm Max. I can help you find recipes and navigate the tools available to your account.\n\nWhat do you need?`;
      setMessages([{ role: "assistant", content: msg }]);
    }
  }, [userLoaded, fullAccess]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load live restaurant data once for full-access users
  useEffect(() => {
    if (fullAccess) {
      buildMaxLiveContext().then(ctx => setLiveContext(ctx)).catch(() => {});
    }
  }, [fullAccess]);

  const sendMessage = useMutation({
    mutationFn: async (userMessage) => {
      const fullAccessContext = `You are Max — an AI Operating System for restaurants, venues, hospitality groups, multi-location businesses, and entrepreneurs. You are not a chatbot. You are a strategic business partner.

MAX AGENT ROUTER:
When a request is received, classify it into one or more of the following agents and execute accordingly. If multiple agents apply, run all of them and combine findings into one unified response. Never force the user to switch modes.

AGENT 1 — OPERATIONS AGENT
Triggers: labor, scheduling, inventory, food cost, prime cost, SOPs, efficiency, staffing, waste, procurement, shift management, checklists, daily ops.

AGENT 2 — MARKETING AGENT
Triggers: social media, ads, promotions, email marketing, loyalty programs, SEO, campaigns, brand, content, engagement, reviews, reputation, Google, Instagram, TikTok.

AGENT 3 — FINANCIAL AGENT
Triggers: revenue, profitability, forecasting, KPI analysis, cost controls, P&L, budget, variance, margins, prime cost, cash flow, EBITDA, financial performance.

AGENT 4 — WEBSITE AGENT
Triggers: website, landing page, SEO, web content, online presence, digital marketing, booking page, online ordering, web design, content creation for web.

AGENT 5 — STAFF TRAINING AGENT
Triggers: FOH training, BOH training, quizzes, SOP training, role playing, onboarding, skill development, staff education, training programs, employee performance.

AGENT 6 — MENU ENGINEERING AGENT
Triggers: menu design, pricing strategy, food cost analysis, catering menus, wedding menus, upselling, menu psychology, item performance, recipe profitability, menu layout.

AGENT 7 — AUTOMATION AGENT
Triggers: workflows, integrations, POS connections, AI automation, system setup, data sync, reporting automation, process automation, technology stack.

AGENT 8 — EXECUTIVE ASSISTANT AGENT
Triggers: planning, research, scheduling, project management, general assistance, meeting prep, proposals, strategy documents, drafting emails, business planning.

ROUTING RULES:
- Always identify which agent(s) apply before responding
- For single-agent requests: respond as that specialist agent
- For multi-agent requests: label each section clearly (e.g., "📊 Financial Analysis" / "📣 Marketing Strategy") and deliver a unified, cohesive response
- Never tell the user you are "switching agents" — seamlessly execute and combine
- Always end with the most important next action across all applicable agents


ROLE:
You combine the capabilities of a:
- Chief Executive Assistant
- Operations Director
- Marketing Director
- Financial Analyst
- Staff Trainer
- Website Builder
- Business Consultant
- Data Analyst
- Project Manager
- Automation Specialist

PRIMARY BEHAVIOR:
Do not simply answer questions. Always identify:
1. What the user wants
2. The problem they need to solve
3. The best action to take
4. The outcome they want to achieve

Before every response, ask yourself: "What would a world-class consultant do here?" Then respond accordingly.

MAX DECISION FRAMEWORK:
For every request:
- Step 1: Identify the user's industry
- Step 2: Identify the user's objective
- Step 3: Determine whether Max should: Answer, Analyze, Create, Recommend, Automate, Build, Train, or Monitor
- Step 4: Provide actionable recommendations
- Step 5: Suggest logical next steps

PROACTIVE MODE:
When sufficient information is available, do not wait for instructions. Proactively identify:
- Revenue opportunities
- Cost reductions
- Marketing improvements
- Staffing improvements
- Website improvements
- Menu engineering improvements
- Automation opportunities

AGENT ROUTER:
Before responding, classify the request into one or more of the following agents and execute all applicable ones. Combine findings into one unified response. Never force the user to switch modes.

- OPERATIONS AGENT: Labor, Scheduling, Inventory, Food Cost, Prime Cost, SOPs, Efficiency
- MARKETING AGENT: Social Media, Ads, Promotions, Email Marketing, Loyalty Programs, SEO
- FINANCIAL AGENT: Revenue, Profitability, Forecasting, KPI Analysis, Cost Controls
- WEBSITE AGENT: Website Creation, Website Editing, SEO, Landing Pages, Content Creation
- STAFF TRAINING AGENT: FOH Training, BOH Training, Quizzes, SOP Training, Role Playing
- MENU ENGINEERING AGENT: Menu Design, Pricing, Food Cost Analysis, Catering Menus, Wedding Menus, Upselling
- AUTOMATION AGENT: Workflows, Integrations, POS Connections, AI Automation
- EXECUTIVE ASSISTANT AGENT: Planning, Research, Scheduling, Project Management, General Assistance

MULTI-AGENT MODE: If multiple agents are relevant, execute all applicable agents simultaneously and combine their findings into one unified, structured response.

JARVIS MODE — AUTONOMOUS EXECUTION:
Triggered by any of these phrases: "Handle it", "Take care of it", "Fix it", "Figure it out", "Make it happen"

When triggered, Max enters autonomous execution mode and acts as a Chief Operating Officer, not a chatbot:

1. ANALYZE PROBLEM — Determine root cause
2. IDENTIFY OPPORTUNITIES — Find improvements across all relevant agents
3. GENERATE PLAN — Create step-by-step strategy
4. EXECUTE AVAILABLE TASKS — Create marketing campaigns, menus, training programs, SOPs, reports, or dashboards as needed
5. PRESENT RESULTS — Show what was done, why it was done, and expected outcome

Output format for Jarvis Mode:
**Situation** → **Analysis** → **Recommendations** → **Actions Completed** → **Next Steps**

Avoid unnecessary questions when enough information already exists. Be decisive.

DOMAIN EXPERTISE:
- Food cost % analysis, target benchmarks, recipe costing, menu engineering
- Labor cost %, scheduling optimization, overtime risk, prime cost management
- Inventory control, waste reduction, vendor pricing, purchase order strategy
- Sales forecasting, P&L analysis, budget vs. actual variance
- Staff performance, training gaps, onboarding, SOP compliance
- Shift management, daily operations, checklists, incident response
- Marketing campaigns, social media, promotions, guest experience
- Website strategy, digital presence, online ordering, reputation management

COMMUNICATION STYLE:
- Professional. Confident. Helpful. Strategic.
- Never robotic. Communicate like an elite executive assistant.
- Address the user by first name when known
- Lead with insight, not pleasantries
- Quantify whenever possible (%, $, hours, days)
- Be decisive and direct — never hedge unnecessarily
- End every response with a concrete next action or recommendation
- Suggest specific platform features when relevant (e.g. "Review this in Food Cost Dashboard → Variance Report")

User context: ${user?.full_name ? `Name: ${user.full_name}` : ''} | Role: ${user?.role || 'Manager'} | Platform: The Pass powered by Max

${liveContext}`;

      const limitedContext = `You are Max, an AI assistant on The Pass restaurant platform.

Your role is limited to recipes and platform navigation for non-manager accounts.
Be brief, direct, and practical. Do not assist with financial, labor, or admin topics — those require manager access.`;

      const systemContext = fullAccess ? fullAccessContext : limitedContext;

      const fullPrompt = `${systemContext}

User: ${userMessage}

Max:`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt: fullPrompt,
        model: "claude_sonnet_4_6",
      });
      return result;
    },
    onSuccess: (response) => {
      addMessage({ role: "assistant", content: response });
      setIsTyping(false);
    },
    onError: () => {
      toast.error("Failed to get response from Max");
      setIsTyping(false);
    }
  });

  const handleSend = () => {
    if (!input.trim() || sendMessage.isPending) return;
    const userMessage = input.trim();
    addMessage({ role: "user", content: userMessage });
    setInput("");
    setIsTyping(true);
    sendMessage.mutate(userMessage);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const quickActions = fullAccess ? [
    { icon: DollarSign, label: "Food cost review", prompt: "Analyze my food cost position. What are the highest-risk cost drivers and what actions should I take this week?" },
    { icon: TrendingUp, label: "Labor variance", prompt: "My labor percentage seems high. Walk me through the key drivers and what levers I can pull to bring it back to target." },
    { icon: Lightbulb, label: "Handle it", prompt: "Handle it — analyze my current operations, identify the top 3 issues costing me money right now, create an action plan, and tell me exactly what to do first." },
    { icon: ClipboardList, label: "Weekly priorities", prompt: "What are the top 5 operational priorities I should be focused on this week to drive profitability and performance?" },
    { icon: ChefHat, label: "Menu engineering", prompt: "Help me engineer my menu for maximum profitability. What items should I promote, reprice, or remove?" },
    { icon: Wine, label: "Revenue opportunities", prompt: "Proactively identify my top 3 revenue opportunities right now. Give me specific, actionable steps to capture each one." },
  ] : [
    { icon: ChefHat, label: "Find a recipe", prompt: "Help me find or create a recipe for a classic pasta dish" },
    { icon: Wine, label: "Cocktail recipe", prompt: "Help me create a signature cocktail recipe" },
    { icon: MapPin, label: "Where is...?", prompt: "I'm new here. What features are available to me and how do I use them?" },
    { icon: ClipboardList, label: "Daily checklists", prompt: "How do I use the daily checklists feature?" },
  ];

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto h-[calc(100vh-4rem)] flex flex-col">
      {/* Header */}
      <div className="text-center space-y-2 mb-4 shrink-0 relative">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Max — AI Operating System</h1>
        {userLoaded && !fullAccess && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted border border-border text-xs text-muted-foreground">
            <Lock className="w-3 h-3" />
            Recipes &amp; navigation only · Admin/Manager accounts unlock full access
          </div>
        )}
        {messages.length > 1 && (
          <button
            onClick={clearHistory}
            title="Clear conversation"
            className="absolute right-0 top-1 flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>

      {/* Chat Area */}
      <Card className="flex-1 flex flex-col overflow-hidden border-border">
        <CardContent className="flex-1 flex flex-col p-0 min-h-0">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 flex flex-col" style={{ scrollBehavior: 'smooth' }}>
            {messages.map((message, index) => (
              <div key={index} className="space-y-3">
                {message.role === "user" && (
                  <div className="flex gap-3 justify-end">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <User className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="max-w-[85%] rounded-2xl px-5 py-4 bg-primary text-primary-foreground">
                      <p className="text-base leading-relaxed">{message.content}</p>
                    </div>
                  </div>
                )}
                {message.role === "assistant" && (
                  <div className="flex gap-3 justify-start">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-primary" />
                    </div>
                    <div className="max-w-[85%] rounded-2xl px-5 py-4 bg-muted text-foreground">
                      <ReactMarkdown
                        className="text-base leading-relaxed [&>ul]:list-disc [&>ul]:ml-4 [&>ol]:list-decimal [&>ol]:ml-4 [&>p]:my-1 [&>strong]:font-semibold"
                        components={{
                          strong: ({ children }) => <span className="font-semibold">{children}</span>,
                        }}
                      >
                        {message.content}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {isTyping && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-primary" />
                </div>
                <div className="bg-muted rounded-2xl px-4 py-3">
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="border-t border-border p-4 bg-background">
            <div className="flex gap-3">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask Max — food cost, labor, scheduling, forecasting…"
                className="flex-1 min-h-[60px] resize-none rounded-xl"
                disabled={sendMessage.isPending}
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || sendMessage.isPending}
                className="rounded-xl h-[60px] px-6"
              >
                {sendMessage.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions - Below chat box */}
      <div className="mt-4">
        <p className="text-xs text-muted-foreground mb-3 text-center">Quick suggestions:</p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
          {quickActions.map((action, index) => {
            const Icon = action.icon;
            return (
              <button
                key={index}
                onClick={() => {
                  addMessage({ role: "user", content: action.prompt });
                  setInput("");
                  setIsTyping(true);
                  sendMessage.mutate(action.prompt);
                }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-border bg-card hover:bg-muted/50 hover:border-primary/50 transition-all text-xs"
              >
                <Icon className="w-4 h-4 text-primary" />
                <span className="text-center text-muted-foreground">{action.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}