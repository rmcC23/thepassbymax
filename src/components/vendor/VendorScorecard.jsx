import { Star, TrendingDown, Clock, PackageCheck, AlertTriangle } from "lucide-react";

const MOCK_METRICS = {
  "Sysco":                   { price_score: 72, delivery_score: 88, accuracy_score: 91, freshness_score: 85 },
  "US Foods":                { price_score: 68, delivery_score: 92, accuracy_score: 87, freshness_score: 90 },
  "Performance Food Group":  { price_score: 81, delivery_score: 79, accuracy_score: 93, freshness_score: 83 },
  "Gordon Food Service":     { price_score: 76, delivery_score: 85, accuracy_score: 89, freshness_score: 88 },
  "Restaurant Depot":        { price_score: 90, delivery_score: 70, accuracy_score: 82, freshness_score: 78 },
  "Baldor Specialty Foods":  { price_score: 65, delivery_score: 94, accuracy_score: 96, freshness_score: 97 },
};

function ScoreBadge({ score }) {
  const color = score >= 85 ? "#4ADE80" : score >= 70 ? "#FACC15" : "#FF4D7A";
  return (
    <span className="font-bold text-lg" style={{ color }}>{score}</span>
  );
}

function ScoreBar({ label, icon: Icon, score, color }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[10px] mb-1">
        <span className="flex items-center gap-1" style={{ color: "rgba(148,185,230,0.55)" }}>
          <Icon className="w-3 h-3" /> {label}
        </span>
        <span className="font-semibold" style={{ color }}>{score}/100</span>
      </div>
      <div className="h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.05)" }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${score}%`, background: color }} />
      </div>
    </div>
  );
}

export default function VendorScorecard({ vendors }) {
  if (vendors.length === 0) {
    return (
      <div className="text-center py-12 rounded-2xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.08)" }}>
        <p className="text-sm" style={{ color: "rgba(148,185,230,0.4)" }}>Connect vendors to see performance scores</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {vendors.map(vendor => {
        const metrics = MOCK_METRICS[vendor.name] || {
          price_score: Math.floor(65 + Math.random() * 30),
          delivery_score: Math.floor(70 + Math.random() * 25),
          accuracy_score: Math.floor(75 + Math.random() * 20),
          freshness_score: Math.floor(70 + Math.random() * 25),
        };
        const overall = Math.round((metrics.price_score + metrics.delivery_score + metrics.accuracy_score + metrics.freshness_score) / 4);
        const overallColor = overall >= 85 ? "#4ADE80" : overall >= 70 ? "#FACC15" : "#FF4D7A";

        return (
          <div key={vendor.id} className="rounded-2xl p-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(56,189,248,0.1)" }}>
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>{vendor.name}</p>
                <p className="text-[10px] mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>
                  {vendor.item_count || 0} products · {vendor.connection_method?.toUpperCase()}
                </p>
              </div>
              <div className="text-center px-3 py-2 rounded-xl" style={{ background: `${overallColor}12`, border: `1px solid ${overallColor}25` }}>
                <ScoreBadge score={overall} />
                <p className="text-[8px] font-semibold uppercase mt-0.5" style={{ color: overallColor }}>Overall</p>
              </div>
            </div>

            {/* Score bars */}
            <div className="space-y-2.5">
              <ScoreBar label="Price Competitiveness" icon={TrendingDown} score={metrics.price_score}
                color={metrics.price_score >= 80 ? "#4ADE80" : metrics.price_score >= 65 ? "#FACC15" : "#FF4D7A"} />
              <ScoreBar label="Delivery Reliability" icon={Clock} score={metrics.delivery_score}
                color={metrics.delivery_score >= 85 ? "#4ADE80" : metrics.delivery_score >= 70 ? "#FACC15" : "#FF4D7A"} />
              <ScoreBar label="Order Accuracy" icon={PackageCheck} score={metrics.accuracy_score}
                color={metrics.accuracy_score >= 85 ? "#4ADE80" : metrics.accuracy_score >= 70 ? "#FACC15" : "#FF4D7A"} />
              <ScoreBar label="Freshness / Quality" icon={Star} score={metrics.freshness_score}
                color={metrics.freshness_score >= 85 ? "#4ADE80" : metrics.freshness_score >= 70 ? "#FACC15" : "#FF4D7A"} />
            </div>

            {/* Flags */}
            {overall < 70 && (
              <div className="mt-4 flex items-center gap-2 px-3 py-2 rounded-lg"
                style={{ background: "rgba(255,77,122,0.08)", border: "1px solid rgba(255,77,122,0.2)" }}>
                <AlertTriangle className="w-3 h-3 shrink-0" style={{ color: "#FF4D7A" }} />
                <p className="text-[10px]" style={{ color: "#FF4D7A" }}>Consider renegotiating contract</p>
              </div>
            )}
            {overall >= 85 && (
              <div className="mt-4 flex items-center gap-2 px-3 py-2 rounded-lg"
                style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)" }}>
                <Star className="w-3 h-3 shrink-0" style={{ color: "#4ADE80" }} />
                <p className="text-[10px]" style={{ color: "#4ADE80" }}>Top performer — prioritize this vendor</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}