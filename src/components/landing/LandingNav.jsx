import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const MAX_HEAD = "https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/e41ca1fa9_IMG_1315.jpeg";
const inter = { fontFamily: "Inter, sans-serif" };

export default function LandingNav() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/8 bg-[#0a0a0a]/95 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-5 py-3.5 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <img src={MAX_HEAD} alt="Max" className="w-8 h-8 rounded-full object-cover border border-[#c9a96e]/40" />
          <div>
            <p className="text-[8px] tracking-[0.3em] text-[#c9a96e]/70 uppercase leading-none mb-0.5" style={inter}>Powered By</p>
            <h1 className="text-sm font-light tracking-[0.2em] text-[#f0ead8] uppercase leading-none">The Pass</h1>
          </div>
        </div>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-6">
          <a href="#why" className="text-[11px] text-[#f0ead8]/50 hover:text-[#f0ead8] tracking-widest uppercase transition-colors" style={inter}>Why The Pass</a>
          <a href="#features" className="text-[11px] text-[#f0ead8]/50 hover:text-[#f0ead8] tracking-widest uppercase transition-colors" style={inter}>Features</a>
          <a href="#pricing" className="text-[11px] text-[#f0ead8]/50 hover:text-[#f0ead8] tracking-widest uppercase transition-colors" style={inter}>Pricing</a>
          <a href="#demo" className="text-[11px] text-[#f0ead8]/50 hover:text-[#f0ead8] tracking-widest uppercase transition-colors" style={inter}>Demo</a>
        </div>

        {/* CTAs */}
        <div className="flex items-center gap-3">
          <Link to="/login">
            <button className="hidden sm:block text-[10px] tracking-[0.25em] uppercase text-[#f0ead8]/60 hover:text-[#f0ead8] transition-colors px-3 py-2" style={inter}>
              Sign In
            </button>
          </Link>
          <Link to="/demo">
            <button className="group inline-flex items-center gap-2 bg-[#c9a96e] text-[#0a0a0a] px-4 py-2.5 text-[10px] tracking-[0.2em] uppercase font-semibold hover:bg-[#dfc08a] transition-all" style={inter}>
              Free Trial
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </Link>
        </div>
      </div>
    </nav>
  );
}