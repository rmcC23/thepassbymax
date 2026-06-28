import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, Trophy, Bot, Sparkles, ClipboardCheck } from "lucide-react";
import TrainingPaths from "../components/training/TrainingPaths";
import TrainingLeaderboard from "../components/training/TrainingLeaderboard";
import MaxRoleplay from "../components/training/MaxRoleplay";
import TrainingAdminPanel from "../components/training/TrainingAdminPanel";
import QuizGenerator from "../components/training/QuizGenerator";

export default function TrainingCenter() {
  const [activeTab, setActiveTab] = useState("paths");

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
            <span className="text-3xl">🎓</span> Max Training Center
          </h1>
          <p className="text-muted-foreground text-sm mt-1">AI-powered training by department, position & role</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="rounded-xl w-full md:w-auto grid grid-cols-5 md:inline-flex">
          <TabsTrigger value="paths" className="rounded-xl gap-2 text-xs md:text-sm">
            <BookOpen className="w-4 h-4 hidden md:block" /> Learning Paths
          </TabsTrigger>
          <TabsTrigger value="quizzes" className="rounded-xl gap-2 text-xs md:text-sm">
            <ClipboardCheck className="w-4 h-4 hidden md:block" /> Quizzes
          </TabsTrigger>
          <TabsTrigger value="roleplay" className="rounded-xl gap-2 text-xs md:text-sm">
            <Bot className="w-4 h-4 hidden md:block" /> AI Roleplay
          </TabsTrigger>
          <TabsTrigger value="leaderboard" className="rounded-xl gap-2 text-xs md:text-sm">
            <Trophy className="w-4 h-4 hidden md:block" /> Leaderboard
          </TabsTrigger>
          <TabsTrigger value="admin" className="rounded-xl gap-2 text-xs md:text-sm">
            <Sparkles className="w-4 h-4 hidden md:block" /> Build Lessons
          </TabsTrigger>
        </TabsList>

        <TabsContent value="paths"><TrainingPaths /></TabsContent>
        <TabsContent value="quizzes"><QuizGenerator /></TabsContent>
        <TabsContent value="roleplay"><MaxRoleplay /></TabsContent>
        <TabsContent value="leaderboard"><TrainingLeaderboard /></TabsContent>
        <TabsContent value="admin"><TrainingAdminPanel /></TabsContent>
      </Tabs>
    </div>
  );
}