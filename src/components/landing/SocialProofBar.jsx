import { useEffect, useRef, useState } from "react";

const inter = { fontFamily: "Inter, sans-serif" };

const STATS = [
  { value: "10+", label: "Hours Saved Per Week" },
  { value: "3–5%", label: "Food Cost Reduction" },
  { value: "60+", label: "Operational Tools" },
  { value: "24/7", label: "Max AI Always On" },
];

const LOGOS = [
  "Independent Restaurants",
  "Multi-Unit Groups",
  "Hotel F&B Teams",
  "Ghost Kitchens",
  "Catering Operations",
];

function useCountUp(target, duration = 1800, active = false) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!active) return;
    const num = parseFloat(target.replace(/[^0-9.]/g, ""));
    if (isNaN(num)) return;
    let t0 = null;
    const step = (ts) => {
      if (!t0) t0 = ts;
      const p = Math.min((ts - t0) / duration, 1);
      setVal(Math.floor(p * num));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [active]);
  return val;
}

function Stat({ value, label, active }) {
  const num = useCountUp(value, 1800, active);
  const suffix = value.replace(/[0-9]/g, "");
  const isNum = !isNaN(parseFloat(value));
  return (
    <div className="text-center px-6 py-8 flex flex-col items-center">
      <div className="text-4xl md:text-5xl font-light text-[#c9a96e] tracking-tight mb-2">
        {isNum ? `${num}${suffix}` : value}
      </div>
      <div className="text-[10px] tracking-[0.2em] text-[#f0ead8]/35 uppercase" style={inter}>{label}</div>
    </div>
  );
}

export default function SocialProofBar() {
  const ref = useRef(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setActive(true); }, { threshold: 0.3 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  return (
    <section ref={ref} className="border-y border-[#c9a96e]/12 bg-[#0d0b07]">
      {/* Stats */}
      <div className="max-w-5xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 divide-x divide-[#c9a96e]/10">
        {STATS.map((s, i) => <Stat key={i} value={s.value} label={s.label} active={active} />)}
      </div>

      {/* Operator type logos */}
      <div className="border-t border-[#c9a96e]/10 py-5 px-6">
        <p className="text-center text-[9px] tracking-[0.3em] text-[#f0ead8]/25 uppercase mb-4" style={inter}>Trusted by operators across</p>
        <div className="flex flex-wrap items-center justify-center gap-6">
          {LOGOS.map(l => (
            <span key={l} className="text-[10px] tracking-[0.15em] uppercase text-[#f0ead8]/30 border border-white/8 px-4 py-1.5 rounded-full" style={inter}>{l}</span>
          ))}
        </div>
      </div>
    </section>
  );
}