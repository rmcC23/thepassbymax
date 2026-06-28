// ── Level definitions ──────────────────────────────────────────
export const LEVELS = [
  { level: 1,  minXP: 0,     title: "Rookie",           color: "#94A3B8" },
  { level: 2,  minXP: 200,   title: "Line Cook",        color: "#38BDF8" },
  { level: 3,  minXP: 500,   title: "Prep Pro",         color: "#4ADE80" },
  { level: 4,  minXP: 1000,  title: "Shift Veteran",    color: "#00E5FF" },
  { level: 5,  minXP: 2000,  title: "Grill Master",     color: "#FACC15" },
  { level: 6,  minXP: 3500,  title: "Inventory Ninja",  color: "#F97316" },
  { level: 7,  minXP: 5500,  title: "Floor Captain",    color: "#A78BFA" },
  { level: 8,  minXP: 8000,  title: "Shift Legend",     color: "#FF4D7A" },
  { level: 9,  minXP: 12000, title: "Operations Ace",   color: "#C084FC" },
  { level: 10, minXP: 15000, title: "MAX Legend",       color: "#00E5FF" },
];

export function getLevelInfo(xp) {
  let current = LEVELS[0];
  let next = LEVELS[1];
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (xp >= LEVELS[i].minXP) {
      current = LEVELS[i];
      next = LEVELS[i + 1] || null;
      break;
    }
  }
  const rangeStart = current.minXP;
  const rangeEnd = next ? next.minXP : current.minXP + 5000;
  const progress = Math.min(100, Math.round(((xp - rangeStart) / (rangeEnd - rangeStart)) * 100));
  return { current, next, progress };
}

// ── Badges ────────────────────────────────────────────────────
export const BADGES = [
  { id: "first_win",  name: "First Win",       emoji: "🏆", desc: "Get your first question correct" },
  { id: "streak_3",   name: "On Fire",         emoji: "🔥", desc: "3-day streak" },
  { id: "streak_7",   name: "Week Warrior",    emoji: "⚡", desc: "7-day streak" },
  { id: "streak_30",  name: "Monthly Legend",  emoji: "💎", desc: "30-day streak" },
  { id: "level_5",    name: "Grill Master",    emoji: "👨‍🍳", desc: "Reach Level 5" },
  { id: "level_max",  name: "MAX Legend",      emoji: "👑", desc: "Reach Level 10" },
  { id: "spin_badge", name: "Lucky Spin",      emoji: "🎰", desc: "Win a badge from the spin wheel" },
];

// ── Unlockable Arcade Avatars ─────────────────────────────────
// These are Max skins unlocked via gameplay, switchable in the Max Command Center.
export const ARCADE_AVATARS = [
  {
    id: "neo",
    name: "Neo Max",
    tagline: "The Original",
    description: "Your friendly AI co-pilot. Default starter skin — always unlocked.",
    emoji: "🤖",
    color: "#38BDF8",
    glow: "rgba(56,189,248,0.5)",
    gradient: "linear-gradient(135deg, #06182E, #0D2540)",
    unlockRequirement: "Default — always unlocked",
    unlockXP: 0,
    unlockCondition: () => true,
    isDefault: true,
  },
  {
    id: "vortex",
    name: "Vortex Max",
    tagline: "Chaos · Speed · Grind",
    description: "Born in the digital underground. Fast, electric, unstoppable.",
    emoji: "⚡",
    color: "#FACC15",
    glow: "rgba(250,204,21,0.55)",
    gradient: "linear-gradient(135deg, #1A1400, #2A1F00)",
    unlockRequirement: "Play 3 daily challenges",
    unlockXP: 0,
    unlockCondition: (p) => (p?.total_played || 0) >= 3,
    badgeLabel: "EASY",
    badgeColor: "#4ADE80",
  },
  {
    id: "phantom_arc",
    name: "Phantom Arc",
    tagline: "Shadow · Stealth · Precision",
    description: "Dark-mode energy. A ghost in the system who knows every move before it happens.",
    emoji: "👤",
    color: "#A78BFA",
    glow: "rgba(167,139,250,0.55)",
    gradient: "linear-gradient(135deg, #0D0520, #14082A)",
    unlockRequirement: "Get a 3-day streak",
    unlockXP: 0,
    unlockCondition: (p) => (p?.streak || 0) >= 3 || (p?.longest_streak || 0) >= 3,
    badgeLabel: "STREAK",
    badgeColor: "#A78BFA",
  },
  {
    id: "neon_chef",
    name: "Neon Chef",
    tagline: "Fire · Flavor · Vibes",
    description: "Late-night kitchen energy meets cyberpunk aesthetics. Cooking is an art form.",
    emoji: "🔥",
    color: "#FF4D7A",
    glow: "rgba(255,77,122,0.55)",
    gradient: "linear-gradient(135deg, #1A0510, #260818)",
    unlockRequirement: "Reach 200 XP",
    unlockXP: 200,
    unlockCondition: (p) => (p?.xp || 0) >= 200,
    badgeLabel: "200 XP",
    badgeColor: "#FF4D7A",
  },
  {
    id: "galaxy_max",
    name: "Galaxy Max",
    tagline: "Cosmos · Infinite · Rare",
    description: "Pulled from the stars. A limited-edition cosmic entity that sees beyond the shift.",
    emoji: "🌌",
    color: "#00E5FF",
    glow: "rgba(0,229,255,0.6)",
    gradient: "linear-gradient(135deg, #020B20, #04173A)",
    unlockRequirement: "Reach 500 XP",
    unlockXP: 500,
    unlockCondition: (p) => (p?.xp || 0) >= 500,
    badgeLabel: "500 XP",
    badgeColor: "#00E5FF",
  },
  {
    id: "glitch_max",
    name: "Glitch Max",
    tagline: "Broken · Beautiful · Viral",
    description: "An AI who broke the simulation and came out cooler for it. Glitchy, unpredictable, iconic.",
    emoji: "📡",
    color: "#4ADE80",
    glow: "rgba(74,222,128,0.55)",
    gradient: "linear-gradient(135deg, #021208, #051A0C)",
    unlockRequirement: "Answer 10 correctly",
    unlockXP: 0,
    unlockCondition: (p) => (p?.total_correct || 0) >= 10,
    badgeLabel: "10 CORRECT",
    badgeColor: "#4ADE80",
  },
  {
    id: "arcade_legend",
    name: "MAX Legend",
    tagline: "Elite · Rare · Earned",
    description: "The rarest skin. Only the most dedicated players ever see this activated.",
    emoji: "👑",
    color: "#F59E0B",
    glow: "rgba(245,158,11,0.6)",
    gradient: "linear-gradient(135deg, #1A0A00, #2A1200)",
    unlockRequirement: "Reach 1000 XP",
    unlockXP: 1000,
    unlockCondition: (p) => (p?.xp || 0) >= 1000,
    badgeLabel: "LEGENDARY",
    badgeColor: "#F59E0B",
  },
];

// ── Daily Questions Bank ──────────────────────────────────────
const QUESTIONS = [
  {
    question: "What does 'FIFO' stand for in food storage?",
    choices: ["First In, First Out", "Fast Inventory, Fresh Output", "Food In, Food Out", "First Item, Final Order"],
    correct_index: 0,
    category: "Food Safety",
    explanation: "FIFO means using the oldest stock first to reduce waste and prevent spoilage.",
  },
  {
    question: "What is the safe internal temperature for cooked chicken?",
    choices: ["145°F", "155°F", "165°F", "175°F"],
    correct_index: 2,
    category: "Food Safety",
    explanation: "Chicken must reach 165°F to kill harmful bacteria like Salmonella.",
  },
  {
    question: "What percentage range is typically considered a healthy food cost for a restaurant?",
    choices: ["10–15%", "28–35%", "45–50%", "55–60%"],
    correct_index: 1,
    category: "Operations",
    explanation: "A food cost of 28–35% of revenue is the industry standard for profitability.",
  },
  {
    question: "Which of these is a cross-contamination risk?",
    choices: [
      "Using separate cutting boards for meat and vegetables",
      "Washing hands before handling food",
      "Cutting raw chicken then vegetables on the same unwashed board",
      "Storing food in sealed containers",
    ],
    correct_index: 2,
    category: "Food Safety",
    explanation: "Using the same board for raw meat and vegetables without washing spreads harmful bacteria.",
  },
  {
    question: "What does 'mise en place' mean?",
    choices: ["Put in place", "Ready to serve", "Chef's choice", "Season to taste"],
    correct_index: 0,
    category: "Kitchen Culture",
    explanation: "'Mise en place' is French for 'put in place' — prepping everything before service starts.",
  },
  {
    question: "Which handwashing technique is correct?",
    choices: [
      "Quick rinse with cold water",
      "Scrub with soap for at least 20 seconds",
      "Use sanitizer only",
      "Wipe hands on apron",
    ],
    correct_index: 1,
    category: "Food Safety",
    explanation: "The FDA recommends scrubbing hands with soap and water for at least 20 seconds.",
  },
  {
    question: "What is the 'danger zone' temperature range for food?",
    choices: ["0°F–32°F", "32°F–40°F", "40°F–140°F", "140°F–165°F"],
    correct_index: 2,
    category: "Food Safety",
    explanation: "Bacteria multiply rapidly between 40°F and 140°F — this is the danger zone.",
  },
  {
    question: "What does 'labor cost percentage' measure?",
    choices: [
      "Total hours worked per week",
      "Wages as a percentage of total revenue",
      "Number of employees per shift",
      "Cost of benefits and PTO",
    ],
    correct_index: 1,
    category: "Operations",
    explanation: "Labor cost % = (total labor cost / revenue) × 100. The target is typically 25–35%.",
  },
  {
    question: "Which is the best practice for thawing frozen meat?",
    choices: [
      "Leave on the counter overnight",
      "Thaw in hot water",
      "Thaw in the refrigerator",
      "Microwave on high heat",
    ],
    correct_index: 2,
    category: "Food Safety",
    explanation: "Refrigerator thawing keeps food at a safe temperature throughout the process.",
  },
  {
    question: "What does 'upselling' mean in a restaurant context?",
    choices: [
      "Raising menu prices",
      "Suggesting higher-priced or additional items to guests",
      "Offering discounts to regulars",
      "Promoting the daily special",
    ],
    correct_index: 1,
    category: "Service",
    explanation: "Upselling increases average check size by recommending add-ons, upgrades, or premium options.",
  },
  {
    question: "What is the purpose of a par level in inventory?",
    choices: [
      "The maximum amount you can store",
      "The minimum stock level that triggers a reorder",
      "The price per unit of each item",
      "The daily usage rate",
    ],
    correct_index: 1,
    category: "Operations",
    explanation: "Par level is the minimum quantity of an item you should always have on hand before reordering.",
  },
  {
    question: "What should you do if a guest has a food allergy?",
    choices: [
      "Tell them to avoid ordering that dish",
      "Remove the allergen from the dish yourself",
      "Inform the kitchen immediately and follow your allergy protocol",
      "Suggest they try a small amount to test",
    ],
    correct_index: 2,
    category: "Service",
    explanation: "Always alert the kitchen and follow your establishment's allergy protocol — never guess or improvise.",
  },
  {
    question: "What does 'covers' mean in restaurant terminology?",
    choices: [
      "The number of tables available",
      "The number of guests served in a period",
      "The amount of food prepped",
      "The number of reservations taken",
    ],
    correct_index: 1,
    category: "Operations",
    explanation: "'Covers' refers to the number of individual guests served, used to measure service volume.",
  },
  {
    question: "Which action helps reduce food waste the most?",
    choices: [
      "Prepping extra food for every service",
      "Accurate sales forecasting and portion control",
      "Buying in bulk regardless of demand",
      "Using larger plates",
    ],
    correct_index: 1,
    category: "Operations",
    explanation: "Forecasting demand and controlling portions are the most effective ways to cut food waste.",
  },
];

// Return a deterministic question based on the current day
export function getTodayQuestion() {
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  return QUESTIONS[dayOfYear % QUESTIONS.length];
}

// ── Spin Wheel Prizes ─────────────────────────────────────────
export const SPIN_PRIZES = [
  { id: "xp_25",    label: "+25 XP",         emoji: "⭐",  type: "xp",     value: 25,   color: "#38BDF8" },
  { id: "xp_50",    label: "+50 XP",         emoji: "💫",  type: "xp",     value: 50,   color: "#00E5FF" },
  { id: "xp_100",   label: "+100 XP",        emoji: "🌟",  type: "xp",     value: 100,  color: "#FACC15" },
  { id: "xp_200",   label: "+200 XP",        emoji: "🚀",  type: "xp",     value: 200,  color: "#FF4D7A" },
  { id: "raffle_1", label: "1 Raffle Ticket",emoji: "🎟️",  type: "raffle", value: 1,    color: "#4ADE80" },
  { id: "raffle_3", label: "3 Raffle Tickets",emoji: "🎫", type: "raffle", value: 3,    color: "#A78BFA" },
  { id: "xp_75",    label: "+75 XP",         emoji: "✨",  type: "xp",     value: 75,   color: "#F97316" },
  { id: "badge",    label: "Lucky Badge",    emoji: "🏅",  type: "badge",  value: "spin_badge", color: "#C084FC" },
];

// Weighted random spin
export function spinWheel() {
  const weights = [20, 18, 10, 5, 15, 8, 16, 8]; // probability weights
  const total = weights.reduce((a, b) => a + b, 0);
  let rand = Math.random() * total;
  for (let i = 0; i < SPIN_PRIZES.length; i++) {
    rand -= weights[i];
    if (rand <= 0) return SPIN_PRIZES[i];
  }
  return SPIN_PRIZES[0];
}