import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Plus, Sparkles, Loader2, BookOpen, Trash2, Upload, ScanLine, Send, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const MENU_TYPES = ["Breakfast", "Lunch", "Dinner", "Brunch", "Tasting", "Banquet", "Seasonal", "Custom"];

export default function MenuBuilder() {
  const [showCreate, setShowCreate] = useState(false);
  const [showView, setShowView] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [form, setForm] = useState({ name: "", menu_type: "", description: "", target_food_cost_pct: "28", season: "", notes: "" });
  const [aiPrompt, setAiPrompt] = useState("");
  const [chatMessages, setChatMessages] = useState([{ role: "assistant", content: "Hi! I'm Max. Upload your existing menu or start fresh — I can help you redesign sections, adjust pricing, add seasonal items, optimize food cost, or create a brand new menu. What would you like to work on?" }]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [uploadedMenuUrl, setUploadedMenuUrl] = useState(null);
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: menus = [], isLoading } = useQuery({
    queryKey: ["menus"],
    queryFn: () => base44.entities.Menu.list("-created_date", 50),
  });

  const { data: recipes = [] } = useQuery({
    queryKey: ["recipes"],
    queryFn: () => base44.entities.Recipe.list("-created_date", 100),
  });

  const createMenu = useMutation({
    mutationFn: (data) => base44.entities.Menu.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["menus"] }); setShowCreate(false); },
  });

  const deleteMenu = useMutation({
    mutationFn: (id) => base44.entities.Menu.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["menus"] }),
  });

  const handleMenuUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setUploadedMenuUrl(file_url);
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Extract the full content of this menu. Return the menu name, type, and all sections/items with descriptions and prices exactly as shown.`,
      file_urls: [file_url],
      response_json_schema: {
        type: "object",
        properties: {
          menu_name: { type: "string" },
          menu_type: { type: "string" },
          items: { type: "string", description: "Full menu content with all sections, items, descriptions and prices" },
        }
      }
    });
    setForm(f => ({ ...f, name: f.name || result.menu_name || "", menu_type: f.menu_type || result.menu_type || "", items: result.items || "" }));
    setChatMessages(prev => [...prev, {
      role: "assistant",
      content: `I've scanned your menu! I can see "${result.menu_name || "your menu"}". I've loaded the content below. Would you like me to help optimize pricing, improve descriptions, add new sections, or redesign it entirely?`
    }]);
    setScanning(false);
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = chatInput.trim();
    setChatInput("");
    setChatMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setChatLoading(true);
    const context = form.items ? `Current menu content:\n${form.items}\n\n` : "";
    const history = chatMessages.slice(-6).map(m => `${m.role === "user" ? "User" : "Max"}: ${m.content}`).join("\n");
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are Max, an expert restaurant menu consultant and chef. Help the user with their menu.
${context}Conversation history:\n${history}\n\nUser: ${userMsg}

If the user wants you to update or rewrite the menu, provide the full updated menu content in a code block labeled MENU_CONTENT. Otherwise just respond conversationally with expert advice.`,
    });
    // Check if Max returned updated menu content
    const menuMatch = result.match(/MENU_CONTENT\n([\s\S]+?)(?:\n```|$)/);
    if (menuMatch) {
      setForm(f => ({ ...f, items: menuMatch[1].trim() }));
    }
    setChatMessages(prev => [...prev, { role: "assistant", content: result.replace(/```MENU_CONTENT[\s\S]+?```/g, "✅ Menu content updated in the editor below.") }]);
    setChatLoading(false);
  };

  const generateMenu = async () => {
    setGenerating(true);
    const recipeList = recipes.map(r => `${r.title} (${r.cuisine}, ${r.category}, $${r.estimated_cost})`).join("\n");
    const prompt = `You are an expert chef and menu consultant. Create a professional ${form.menu_type || "dinner"} menu.

Context: ${aiPrompt || "Create a well-balanced, seasonal menu"}
Season: ${form.season || "current season"}
Target food cost: ${form.target_food_cost_pct}%
Available recipes in the system: ${recipeList || "None yet - create new recipes"}

Build a complete, professional menu with:
- Clear sections (Appetizers, Mains, Desserts etc.)
- 4-6 items per section
- Balanced flavors and dietary options
- Menu descriptions that sell the dish
- Suggested pricing for each item`;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          menu_name: { type: "string" },
          sections: { type: "string", description: "Section names separated by commas" },
          items: { type: "string", description: "Full menu content with sections, items, descriptions, and prices - formatted as text" },
          notes: { type: "string" },
        }
      }
    });

    setForm(f => ({ ...f, name: f.name || result.menu_name, sections: result.sections, items: result.items, notes: result.notes }));
    setGenerating(false);
  };

  const handleSave = (e) => {
    e.preventDefault();
    createMenu.mutate({ ...form, target_food_cost_pct: Number(form.target_food_cost_pct), is_active: true });
  };

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">Menu Builder</h1>
          <p className="text-muted-foreground text-sm mt-1">Create professional menus with AI assistance</p>
        </div>
        <Button className="rounded-xl gap-2" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4" /> New Menu
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
      ) : menus.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-16 text-center">
          <BookOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="font-heading font-semibold text-foreground mb-2">No menus yet</p>
          <Button className="rounded-xl gap-2 mt-3" onClick={() => setShowCreate(true)}><Plus className="w-4 h-4" /> Create First Menu</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {menus.map((menu) => (
            <div key={menu.id} className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-3 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display font-bold text-foreground">{menu.name}</h3>
                  <div className="flex gap-2 mt-1.5">
                    {menu.menu_type && <Badge variant="secondary" className="text-xs">{menu.menu_type}</Badge>}
                    {menu.is_active && <Badge className="text-xs bg-green-500/10 text-green-700 border-green-200">Active</Badge>}
                  </div>
                </div>
              </div>
              {menu.description && <p className="text-sm text-muted-foreground">{menu.description}</p>}
              {menu.target_food_cost_pct && <p className="text-xs text-muted-foreground">Target food cost: {menu.target_food_cost_pct}%</p>}
              <div className="flex gap-2 mt-auto pt-2">
                <Button variant="outline" size="sm" className="rounded-xl flex-1" onClick={() => setShowView(menu)}>View Menu</Button>
                <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:text-destructive" onClick={() => deleteMenu.mutate(menu.id)}><Trash2 className="w-4 h-4" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Menu Dialog */}
      <Dialog open={showCreate} onOpenChange={(open) => { setShowCreate(open); if (!open) { setChatMessages([{ role: "assistant", content: "Hi! I'm Max. Upload your existing menu or start fresh — I can help you redesign sections, adjust pricing, add seasonal items, optimize food cost, or create a brand new menu. What would you like to work on?" }]); setUploadedMenuUrl(null); } }}>
        <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-xl">Menu Builder</DialogTitle></DialogHeader>

          <Tabs defaultValue="chat" className="w-full">
            <TabsList className="rounded-xl mb-4 w-full">
              <TabsTrigger value="chat" className="rounded-xl flex-1 gap-2"><Bot className="w-4 h-4" /> Chat with Max</TabsTrigger>
              <TabsTrigger value="generate" className="rounded-xl flex-1 gap-2"><Sparkles className="w-4 h-4" /> Quick Generate</TabsTrigger>
              <TabsTrigger value="editor" className="rounded-xl flex-1 gap-2">Menu Editor</TabsTrigger>
            </TabsList>

            {/* Tab: Chat with Max */}
            <TabsContent value="chat" className="space-y-4">
              {/* Upload banner */}
              <div className="bg-muted/50 border border-border rounded-xl p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-foreground">📷 Scan or upload an existing menu</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Photo, PDF, or image — Max will extract and help you improve it</p>
                </div>
                <input ref={fileInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={handleMenuUpload} />
                <Button variant="outline" className="rounded-xl gap-2 shrink-0" onClick={() => fileInputRef.current?.click()} disabled={scanning}>
                  {scanning ? <><Loader2 className="w-4 h-4 animate-spin" /> Scanning...</> : <><ScanLine className="w-4 h-4" /> Scan Menu</>}
                </Button>
              </div>
              {uploadedMenuUrl && <p className="text-xs text-green-400 flex items-center gap-1">✅ Menu scanned — content loaded in editor</p>}

              {/* Chat window */}
              <div className="bg-card border border-border rounded-xl p-4 space-y-3 max-h-72 overflow-y-auto">
                {chatMessages.map((msg, i) => (
                  <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    {msg.role === "assistant" && <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-0.5"><Bot className="w-4 h-4 text-primary" /></div>}
                    <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm whitespace-pre-wrap ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                      {msg.content}
                    </div>
                  </div>
                ))}
                {chatLoading && <div className="flex gap-2"><div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0"><Bot className="w-4 h-4 text-primary" /></div><div className="bg-muted rounded-xl px-3 py-2 text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-3 h-3 animate-spin" /> Max is thinking...</div></div>}
              </div>
              <div className="flex gap-2">
                <Input value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendChatMessage()} placeholder="Ask Max to improve your menu, add items, adjust pricing..." className="rounded-xl" />
                <Button className="rounded-xl gap-2" onClick={sendChatMessage} disabled={chatLoading || !chatInput.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </TabsContent>

            {/* Tab: Quick Generate */}
            <TabsContent value="generate" className="space-y-4">
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-3">
                <Textarea value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder="Describe your menu concept... (e.g. 'Modern Italian tasting menu for summer, 5 courses, upscale dining')" className="rounded-xl" rows={3} />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Menu Type</Label>
                    <Select value={form.menu_type} onValueChange={(v) => setForm({...form, menu_type: v})}>
                      <SelectTrigger className="rounded-xl mt-1"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{MENU_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Season</Label><Input value={form.season} onChange={(e) => setForm({...form, season: e.target.value})} className="rounded-xl mt-1" placeholder="Summer, Winter..." /></div>
                </div>
                <Button className="w-full rounded-xl gap-2" onClick={generateMenu} disabled={generating}>
                  {generating ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</> : <><Sparkles className="w-4 h-4" /> Generate with AI</>}
                </Button>
              </div>
            </TabsContent>

            {/* Tab: Editor */}
            <TabsContent value="editor">
              <form onSubmit={handleSave} className="space-y-3">
                <div><Label>Menu Name *</Label><Input required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className="rounded-xl mt-1" /></div>
                <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} className="rounded-xl mt-1" rows={2} /></div>
                <div><Label>Menu Content</Label><Textarea value={form.items} onChange={(e) => setForm({...form, items: e.target.value})} className="rounded-xl mt-1 font-mono text-sm" rows={14} placeholder="Your full menu content..." /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Target Food Cost %</Label><Input type="number" value={form.target_food_cost_pct} onChange={(e) => setForm({...form, target_food_cost_pct: e.target.value})} className="rounded-xl mt-1" /></div>
                  <div><Label>Notes</Label><Input value={form.notes} onChange={(e) => setForm({...form, notes: e.target.value})} className="rounded-xl mt-1" /></div>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <Button type="button" variant="outline" className="rounded-xl" onClick={() => setShowCreate(false)}>Cancel</Button>
                  <Button type="submit" className="rounded-xl" disabled={createMenu.isPending}>Save Menu</Button>
                </div>
              </form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* View Menu Dialog */}
      <Dialog open={!!showView} onOpenChange={() => setShowView(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{showView?.name}</DialogTitle>
            <div className="flex gap-2 mt-1">{showView?.menu_type && <Badge variant="secondary">{showView.menu_type}</Badge>}</div>
          </DialogHeader>
          <pre className="whitespace-pre-wrap text-sm text-foreground font-body leading-relaxed">{showView?.items}</pre>
          {showView?.notes && <div className="bg-muted rounded-xl p-3 text-sm text-muted-foreground mt-4">{showView.notes}</div>}
        </DialogContent>
      </Dialog>
    </div>
  );
}