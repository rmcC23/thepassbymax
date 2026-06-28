import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import {
  HelpCircle, Search, Play, BookOpen, MessageSquare,
  Bug, Zap, Ticket, LifeBuoy, ChevronRight, Mail, Shield
} from "lucide-react";
import HelpArticles from "@/components/support/HelpArticles";
import FAQSection from "@/components/support/FAQSection";
import TutorialVideos from "@/components/support/TutorialVideos";
import SubmitTicket from "@/components/support/SubmitTicket";
import MyTickets from "@/components/support/MyTickets";
import QuickStartGuides from "@/components/support/QuickStartGuides";

const TABS = [
  { id: "articles",  label: "Help Articles",    icon: Search,        short: "Articles" },
  { id: "guides",    label: "Quick Start",       icon: Zap,           short: "Guides" },
  { id: "faq",       label: "FAQ",               icon: HelpCircle,    short: "FAQ" },
  { id: "videos",    label: "Tutorial Videos",   icon: Play,          short: "Videos" },
  { id: "contact",   label: "Contact Support",   icon: MessageSquare, short: "Contact" },
  { id: "bug",       label: "Bug Report",        icon: Bug,           short: "Bugs" },
  { id: "tickets",   label: "My Tickets",        icon: Ticket,        short: "Tickets" },
];

const QUICK_LINKS = [
  { label: "Setup Wizard", desc: "First-time setup guide", href: "/setup", icon: Zap },
  { label: "Demo Environment", desc: "Explore with sample data", href: "/demo", icon: BookOpen },
  { label: "Pricing & Plans", desc: "Upgrade or manage billing", href: "/pricing", icon: LifeBuoy },
];

export default function SupportCenter() {
  const [tab, setTab] = useState("articles");

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="bg-card border-b border-border px-5 md:px-10 py-10 md:py-14">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-3 py-1 mb-4">
            <LifeBuoy className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-medium text-primary">Support Center</span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-3">How can we help?</h1>
          <p className="text-muted-foreground text-base max-w-xl mx-auto">
            Browse help articles, follow quick-start guides, watch tutorials, or submit a support ticket.
          </p>
        </div>
      </div>

      {/* Tab nav */}
      <div className="border-b border-border bg-card/50 sticky top-0 z-10 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 overflow-x-auto">
          <div className="flex gap-0.5 py-1 min-w-max">
            {TABS.map(t => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                    tab === t.id
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{t.label}</span>
                  <span className="sm:hidden">{t.short}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 space-y-8">

        {tab === "articles" && (
          <div>
            <h2 className="text-lg font-semibold mb-1">Help Articles</h2>
            <p className="text-sm text-muted-foreground mb-5">Search or browse 16 articles across 6 categories.</p>
            <HelpArticles />
          </div>
        )}

        {tab === "guides" && (
          <div>
            <h2 className="text-lg font-semibold mb-1">Quick Start Guides</h2>
            <p className="text-sm text-muted-foreground mb-5">Step-by-step walkthroughs for common setup tasks.</p>
            <QuickStartGuides />
          </div>
        )}

        {tab === "faq" && (
          <div>
            <h2 className="text-lg font-semibold mb-1">Frequently Asked Questions</h2>
            <p className="text-sm text-muted-foreground mb-5">Quick answers to the most common questions.</p>
            <FAQSection />
          </div>
        )}

        {tab === "videos" && (
          <div>
            <h2 className="text-lg font-semibold mb-1">Tutorial Videos</h2>
            <p className="text-sm text-muted-foreground mb-5">Watch step-by-step walkthroughs for every major feature.</p>
            <TutorialVideos />
          </div>
        )}

        {tab === "contact" && (
          <div className="max-w-xl">
            <h2 className="text-lg font-semibold mb-1">Contact Support</h2>
            <p className="text-sm text-muted-foreground mb-5">Submit a ticket and we'll get back to you within 1 business day.</p>
            <div className="bg-card border border-border rounded-2xl p-5 md:p-6 space-y-5">
              <SubmitTicket onSuccess={() => setTimeout(() => setTab("tickets"), 1200)} />
            </div>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <a href="mailto:support@thepass.app" className="flex items-center gap-2.5 bg-card border border-border rounded-xl px-4 py-3 text-sm hover:border-primary/40 transition-all">
                <Mail className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <p className="font-medium text-foreground text-xs">Email Us</p>
                  <p className="text-muted-foreground text-xs">support@thepass.app</p>
                </div>
              </a>
              <div className="flex items-center gap-2.5 bg-card border border-border rounded-xl px-4 py-3 text-sm">
                <LifeBuoy className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <p className="font-medium text-foreground text-xs">Response Time</p>
                  <p className="text-muted-foreground text-xs">1 business day · Urgent: 4 hours</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "bug" && (
          <div className="max-w-xl">
            <h2 className="text-lg font-semibold mb-1">Report a Bug</h2>
            <p className="text-sm text-muted-foreground mb-5">Help us improve by describing what went wrong. Include steps to reproduce for the fastest fix.</p>
            <div className="bg-card border border-border rounded-2xl p-5 md:p-6">
              <SubmitTicket isBugReport onSuccess={() => setTimeout(() => setTab("tickets"), 1200)} />
            </div>
          </div>
        )}

        {tab === "tickets" && (
          <div>
            <h2 className="text-lg font-semibold mb-1">My Support Tickets</h2>
            <p className="text-sm text-muted-foreground mb-5">Track the status of your submitted tickets and see responses from our team.</p>
            <MyTickets />
          </div>
        )}

        {/* Quick links at bottom of articles/guides/faq */}
        {/* Legal docs section */}
        <div className="border-t border-border pt-8">
          <div className="flex items-center gap-2 mb-3">
            <Shield className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Legal Documents</span>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {[
              { label: "Terms of Service",         href: "/terms-of-service" },
              { label: "Privacy Policy",            href: "/privacy-policy" },
              { label: "Data Processing Agreement", href: "/data-processing-agreement" },
              { label: "Subscription Terms",        href: "/subscription-terms" },
              { label: "Refund Policy",             href: "/refund-policy" },
            ].map(doc => (
              <Link key={doc.label} to={doc.href} className="text-xs text-muted-foreground hover:text-primary transition-colors">
                {doc.label}
              </Link>
            ))}
          </div>
        </div>

        {["articles", "faq", "guides"].includes(tab) && (
          <div className="border-t border-border pt-8">
            <h3 className="text-sm font-semibold text-muted-foreground mb-3">Still need help?</h3>
            <div className="grid sm:grid-cols-3 gap-3">
              {QUICK_LINKS.map(link => {
                const Icon = link.icon;
                return (
                  <a key={link.label} href={link.href} className="flex items-center gap-3 bg-card border border-border rounded-xl p-3 hover:border-primary/40 transition-all group">
                    <Icon className="w-4 h-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{link.label}</p>
                      <p className="text-xs text-muted-foreground truncate">{link.desc}</p>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity ml-auto" />
                  </a>
                );
              })}
              <button
                onClick={() => setTab("contact")}
                className="flex items-center gap-3 bg-card border border-border rounded-xl p-3 hover:border-primary/40 transition-all group text-left"
              >
                <MessageSquare className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <p className="text-xs font-medium text-foreground">Contact Support</p>
                  <p className="text-xs text-muted-foreground">Submit a ticket</p>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity ml-auto" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Legal footer */}
      <div className="border-t border-border bg-card/30 px-5 py-6 mt-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-2 mb-3">
            <Shield className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Legal Documents</span>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {[
              { label: "Terms of Service",          href: "/terms-of-service" },
              { label: "Privacy Policy",             href: "/privacy-policy" },
              { label: "Data Processing Agreement",  href: "/data-processing-agreement" },
              { label: "Subscription Terms",         href: "/subscription-terms" },
              { label: "Refund Policy",              href: "/refund-policy" },
            ].map(doc => (
              <Link key={doc.label} to={doc.href} className="text-xs text-muted-foreground hover:text-primary transition-colors">
                {doc.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}