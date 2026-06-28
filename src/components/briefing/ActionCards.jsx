/**
 * ActionCards
 * Three priority action cards shown after the briefing completes.
 * Each card navigates to the relevant dashboard.
 */
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const PRIORITY_COLORS = ["#00E5FF", "#4ADE80", "#A78BFA"];

export default function ActionCards({ cards = [], accent = "#00E5FF" }) {
  if (!cards.length) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2, duration: 0.4 }}
      className="w-full flex flex-col gap-2 mt-4"
    >
      <p className="text-[9px] tracking-[0.3em] uppercase text-center mb-1"
        style={{ color: "rgba(148,185,230,0.35)", fontFamily: "Inter" }}>
        TODAY'S PRIORITIES
      </p>
      {cards.map((card, i) => (
        <Link key={i} to={card.route}>
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.1 }}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all hover:scale-[1.02] cursor-pointer"
            style={{
              background: `${PRIORITY_COLORS[i]}08`,
              border: `1px solid ${PRIORITY_COLORS[i]}25`,
            }}
          >
            <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[9px] font-bold"
              style={{ background: `${PRIORITY_COLORS[i]}18`, color: PRIORITY_COLORS[i] }}>
              {i + 1}
            </div>
            <span className="flex-1 text-xs font-medium" style={{ color: "#D8EAFF", fontFamily: "Inter" }}>
              {card.label}
            </span>
            <ArrowRight className="w-3.5 h-3.5" style={{ color: PRIORITY_COLORS[i] }} />
          </motion.div>
        </Link>
      ))}
    </motion.div>
  );
}