import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const CAPABILITIES = [
  { label: "Recipe Creation", desc: "Build and cost recipes in seconds", icon: "🍽️", link: "/recipes" },
  { label: "Food Cost Analysis", desc: "Track your food cost % in real time", icon: "📊", link: "/food-cost-dashboard" },
  { label: "Staff Scheduling", desc: "Build and manage weekly schedules", icon: "📅", link: "/scheduling" },
  { label: "Invoice Reading", desc: "Upload invoices and extract data instantly", icon: "🧾", link: "/invoice-reader" },
  { label: "Labor Management", desc: "Monitor labor costs vs. sales", icon: "👥", link: "/labor-dashboard" },
  { label: "Menu Engineering", desc: "Price and design your menu smartly", icon: "📋", link: "/menu-builder" },
  { label: "AI Shift Summaries", desc: "Get automated flash reports", icon: "⚡", link: "/ai-assistant" },
  { label: "Banquet Planning", desc: "Plan and profit-track events", icon: "🎉", link: "/banquets" },
  { label: "Waste Tracking", desc: "Log and analyze food waste", icon: "♻️", link: "/waste-log" },
  { label: "HACCP Compliance", desc: "Stay food-safe with guided plans", icon: "✅", link: "/haccp" },
];

const MAX_IMAGE = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/5f3764adf_generated_image.png";

export default function MaxReel() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % CAPABILITIES.length);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  const cap = CAPABILITIES[current];

  return (
    <div className="w-full rounded-2xl bg-gradient-to-br from-[hsl(220,65%,10%)] to-[hsl(220,60%,14%)] border border-[hsl(220,50%,22%)] overflow-hidden">
      <div className="flex items-center gap-4 p-4 md:p-6">
        {/* Max image */}
        <div className="flex-shrink-0 w-20 h-24 md:w-28 md:h-36 relative">
          <img
            src={MAX_IMAGE}
            alt="Max"
            className="w-full h-full object-contain object-bottom"
          />
        </div>

        {/* Text reel */}
        <div className="flex-1 min-w-0">
          <p className="text-xs text-blue-400 font-medium mb-1 tracking-wide uppercase">Max can help with</p>
          <div key={current} className="animate-fade-in">
            <h3 className="text-white font-bold text-lg md:text-xl font-display leading-tight">
              {cap.icon} {cap.label}
            </h3>
            <p className="text-white/60 text-sm mt-1">{cap.desc}</p>
          </div>

          <div className="flex items-center justify-between mt-3">
            {/* Dot indicators */}
            <div className="flex gap-1">
              {CAPABILITIES.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === current ? "bg-blue-400 w-4" : "bg-white/20 w-1.5"
                  }`}
                />
              ))}
            </div>

            {/* Quick link */}
            <Link
              to={cap.link}
              className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 font-medium transition-colors"
            >
              Open <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}