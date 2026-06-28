import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { ArrowLeft, ShoppingBag, Zap, CheckCircle, Lock } from "lucide-react";
import { getLevelInfo } from "@/lib/arcadeData";

// ── Shop catalog ──────────────────────────────────────────────
const SHOP_ITEMS = [
  // Avatar skins
  { id: "skin_neon",      category: "Avatar Skin",  name: "Neon Ghost",      emoji: "👻", cost: 200,  color: "#00E5FF", desc: "Glowing cyan phantom skin" },
  { id: "skin_fire",      category: "Avatar Skin",  name: "Fire Starter",    emoji: "🔥", cost: 350,  color: "#FF4D7A", desc: "Blazing red-hot avatar frame" },
  { id: "skin_galaxy",    category: "Avatar Skin",  name: "Galaxy Brain",    emoji: "🌌", cost: 600,  color: "#A78BFA", desc: "Deep space purple aura" },
  { id: "skin_gold",      category: "Avatar Skin",  name: "Gold Tier",       emoji: "✨", cost: 1000, color: "#FACC15", desc: "Exclusive golden glow — rare" },

  // Profile badges
  { id: "badge_chef",     category: "Profile Badge", name: "Master Chef",    emoji: "👨‍🍳", cost: 150,  color: "#4ADE80", desc: "Show off your kitchen cred" },
  { id: "badge_speedster",category: "Profile Badge", name: "Speedster",      emoji: "⚡", cost: 250,  color: "#FACC15", desc: "Always first, never late" },
  { id: "badge_nightowl", category: "Profile Badge", name: "Night Owl",      emoji: "🦉", cost: 300,  color: "#A78BFA", desc: "Closing shift specialist" },
  { id: "badge_mvp",      category: "Profile Badge", name: "Team MVP",       emoji: "🏆", cost: 500,  color: "#FF4D7A", desc: "The one everyone counts on" },
  { id: "badge_legend",   category: "Profile Badge", name: "Arcade Legend",  emoji: "👑", cost: 1500, color: "#00E5FF", desc: "Reserved for top earners only" },

  // Nameplates
  { id: "plate_hologram", category: "Nameplate",    name: "Hologram Frame",  emoji: "🔷", cost: 400,  color: "#38BDF8", desc: "Animated holographic nameplate border" },
  { id: "plate_onfire",   category: "Nameplate",    name: "On Fire",         emoji: "🔥", cost: 450,  color: "#F97316", desc: "Flickering flame nameplate style" },
  { id: "plate_royal",    category: "Nameplate",    name: "Royal Crest",     emoji: "🛡️", cost: 800,  color: "#C084FC", desc: "Noble purple shield design" },
];

const CATEGORIES = ["All", "Avatar Skin", "Profile Badge", "Nameplate"];

function XPBar({ xp }) {
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
      style={{ background: "rgba(250,204,21,0.1)", border: "1px solid rgba(250,204,21,0.2)" }}>
      <Zap className="w-3.5 h-3.5" style={{ color: "#FACC15" }} />
      <span className="text-sm font-bold" style={{ color: "#FACC15" }}>{(xp || 0).toLocaleString()} XP</span>
    </div>
  );
}

function ShopItemCard({ item, owned, canAfford, onBuy, buying }) {
  return (
    <div
      className="rounded-2xl p-4 flex flex-col gap-3 transition-all"
      style={{
        background: owned
          ? `linear-gradient(135deg, ${item.color}12, ${item.color}06)`
          : "rgba(255,255,255,0.03)",
        border: owned
          ? `1px solid ${item.color}35`
          : "1px solid rgba(56,189,248,0.08)",
      }}
    >
      {/* Emoji + name */}
      <div className="flex items-start justify-between">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
          style={{ background: `${item.color}18` }}>
          {item.emoji}
        </div>
        {owned && (
          <div className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
            style={{ background: "rgba(74,222,128,0.1)", color: "#4ADE80", border: "1px solid rgba(74,222,128,0.2)" }}>
            <CheckCircle className="w-2.5 h-2.5" /> Owned
          </div>
        )}
      </div>

      <div className="flex-1">
        <p className="text-[9px] uppercase tracking-widest mb-0.5" style={{ color: `${item.color}99` }}>{item.category}</p>
        <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>{item.name}</p>
        <p className="text-[11px] mt-0.5" style={{ color: "rgba(148,185,230,0.5)" }}>{item.desc}</p>
      </div>

      {/* Cost + buy */}
      <div className="flex items-center justify-between pt-1" style={{ borderTop: "1px solid rgba(56,189,248,0.07)" }}>
        <div className="flex items-center gap-1">
          <Zap className="w-3 h-3" style={{ color: "#FACC15" }} />
          <span className="text-sm font-bold" style={{ color: "#FACC15" }}>{item.cost.toLocaleString()}</span>
        </div>

        {owned ? (
          <span className="text-xs" style={{ color: "rgba(74,222,128,0.6)" }}>In collection</span>
        ) : canAfford ? (
          <button
            onClick={() => onBuy(item)}
            disabled={buying}
            className="text-xs font-bold px-3 py-1.5 rounded-lg transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
            style={{ background: `linear-gradient(135deg, ${item.color}, ${item.color}cc)`, color: "#0a0f1e" }}
          >
            {buying ? "…" : "Buy"}
          </button>
        ) : (
          <div className="flex items-center gap-1 text-[11px]" style={{ color: "rgba(148,185,230,0.35)" }}>
            <Lock className="w-3 h-3" /> Need more XP
          </div>
        )}
      </div>
    </div>
  );
}

export default function ArcadeShop() {
  const [user, setUser] = useState(null);
  const [activeCategory, setActiveCategory] = useState("All");
  const [buyingId, setBuyingId] = useState(null);
  const [toast, setToast] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: profile } = useQuery({
    queryKey: ["arcade-profile-shop", user?.id],
    queryFn: () => base44.entities.ArcadeProfile.filter({ user_id: user.id }),
    enabled: !!user?.id,
    staleTime: 2 * 60 * 1000,
    select: (d) => d[0] || null,
  });

  const xp = profile?.xp || 0;
  const ownedItems = profile?.unlocked_badges || [];

  const filteredItems = SHOP_ITEMS.filter(
    item => activeCategory === "All" || item.category === activeCategory
  );

  async function handleBuy(item) {
    if (!profile || xp < item.cost) return;
    setBuyingId(item.id);
    const newXP = xp - item.cost;
    const newOwned = [...ownedItems, item.id];
    await base44.entities.ArcadeProfile.update(profile.id, {
      xp: newXP,
      unlocked_badges: newOwned,
    });
    queryClient.invalidateQueries({ queryKey: ["arcade-profile-shop"] });
    setToast(`${item.emoji} ${item.name} unlocked!`);
    setTimeout(() => setToast(null), 3000);
    setBuyingId(null);
  }

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-2xl mx-auto">
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl font-semibold text-sm shadow-xl"
          style={{ background: "linear-gradient(135deg, rgba(74,222,128,0.9), rgba(0,229,255,0.9))", color: "#0a0f1e" }}>
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-3 mb-1">
        <Link to="/max-arcade" className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: "rgba(56,189,248,0.1)", color: "#38BDF8" }}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold" style={{ color: "#E2F0FF" }}>Reward Shop</h1>
          <p className="text-xs" style={{ color: "rgba(148,185,230,0.5)" }}>Spend your XP on exclusive cosmetics</p>
        </div>
        <ShoppingBag className="w-5 h-5" style={{ color: "#A78BFA" }} />
      </div>

      {/* XP balance */}
      <div className="flex items-center justify-between my-4 px-4 py-3 rounded-2xl"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.1)" }}>
        <div>
          <p className="text-[10px] uppercase tracking-widest" style={{ color: "rgba(148,185,230,0.4)" }}>Available Balance</p>
          <p className="text-xs mt-0.5" style={{ color: "rgba(148,185,230,0.4)" }}>
            {profile ? `${getLevelInfo(xp).current.title} · Lv.${getLevelInfo(xp).current.level}` : "Loading…"}
          </p>
        </div>
        <XPBar xp={xp} />
      </div>

      {/* Category filter */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className="shrink-0 text-[11px] font-semibold px-3 py-1.5 rounded-full transition-all"
            style={{
              background: activeCategory === cat ? "rgba(0,229,255,0.15)" : "rgba(255,255,255,0.04)",
              color: activeCategory === cat ? "#00E5FF" : "rgba(148,185,230,0.5)",
              border: activeCategory === cat ? "1px solid rgba(0,229,255,0.3)" : "1px solid rgba(56,189,248,0.08)",
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Item grid */}
      <div className="grid grid-cols-2 gap-3">
        {filteredItems.map(item => (
          <ShopItemCard
            key={item.id}
            item={item}
            owned={ownedItems.includes(item.id)}
            canAfford={xp >= item.cost}
            onBuy={handleBuy}
            buying={buyingId === item.id}
          />
        ))}
      </div>

      {/* Footer note */}
      <p className="text-center text-[10px] mt-6" style={{ color: "rgba(148,185,230,0.25)" }}>
        Earn XP by completing daily challenges &amp; spinning the wheel
      </p>
    </div>
  );
}