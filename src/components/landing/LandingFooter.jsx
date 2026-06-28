import { Link } from "react-router-dom";

const MAX_HEAD = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/e41ca1fa9_IMG_1315.jpeg";
const inter = { fontFamily: "Inter, sans-serif" };

const FOOTER_LINKS = [
  {
    label: "Product",
    links: [
      { label: "Scheduling", href: "/scheduling" },
      { label: "SOP Library", href: "/sops" },
      { label: "Training Center", href: "/training-center" },
      { label: "Daily Checklists", href: "/daily-checklists" },
      { label: "Ask Max (AI)", href: "/ai-assistant" },
      { label: "Labor Analytics", href: "/labor-analytics-dashboard" },
    ],
  },
  {
    label: "For Operators",
    links: [
      { label: "Independent Restaurants", href: "#why" },
      { label: "Multi-Unit Groups", href: "#why" },
      { label: "Hotel F&B", href: "#why" },
      { label: "Interactive Demo", href: "/demo" },
    ],
  },
  {
    label: "Resources",
    links: [
      { label: "Feature Tour", href: "#features" },
      { label: "Pricing", href: "#pricing" },
      { label: "FAQ", href: "#trust" },
      { label: "Sign In", href: "/login" },
    ],
  },
];

export default function LandingFooter() {
  return (
    <footer className="border-t border-[#c9a96e]/10 bg-[#080806] pt-14 pb-10 px-6">
      <div className="max-w-7xl mx-auto">

        {/* Top row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-14">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2.5 mb-5">
              <img src={MAX_HEAD} alt="Max" className="w-8 h-8 rounded-full object-cover border border-[#c9a96e]/30" />
              <div>
                <p className="text-[8px] tracking-[0.3em] text-[#c9a96e]/60 uppercase leading-none mb-0.5" style={inter}>Powered By</p>
                <p className="text-sm tracking-[0.2em] text-[#f0ead8]/70 uppercase leading-none" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>The Pass</p>
              </div>
            </div>
            <p className="text-xs text-[#f0ead8]/30 leading-relaxed max-w-[200px]" style={inter}>
              The AI-powered restaurant operating system. Built for operators who can't afford to slow down.
            </p>
          </div>

          {/* Link columns */}
          {FOOTER_LINKS.map(section => (
            <div key={section.label}>
              <p className="text-[9px] tracking-[0.3em] uppercase text-[#f0ead8]/30 mb-4" style={inter}>{section.label}</p>
              <ul className="space-y-3">
                {section.links.map(link => (
                  <li key={link.label}>
                    {link.href.startsWith('/') ? (
                      <Link to={link.href} className="text-xs text-[#f0ead8]/45 hover:text-[#c9a96e] transition-colors" style={inter}>
                        {link.label}
                      </Link>
                    ) : (
                      <a href={link.href} className="text-xs text-[#f0ead8]/45 hover:text-[#c9a96e] transition-colors" style={inter}>
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom row */}
        <div className="border-t border-white/8 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-[10px] text-[#f0ead8]/20 tracking-widest" style={inter}>
            © 2026 The Pass · Powered by Max. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            {["Privacy Policy", "Terms of Service", "Security"].map(t => (
              <a key={t} href="#" className="text-[10px] text-[#f0ead8]/20 hover:text-[#f0ead8]/40 tracking-wide transition-colors" style={inter}>{t}</a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}