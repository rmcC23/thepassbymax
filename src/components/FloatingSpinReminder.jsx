import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";

// Check once per session at module level — avoids re-fetching on every navigation
let sessionChecked = false;
let sessionShow = false;

export default function FloatingSpinReminder() {
  const [show, setShow] = useState(sessionShow);
  const navigate = useNavigate();
  const location = useLocation();

  const onArcadePage = location.pathname === "/max-arcade";

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);

    // Clear stale cache from a previous day
    const cached = localStorage.getItem("arcade_spin_date");
    if (cached && cached !== today) {
      localStorage.removeItem("arcade_spin_date");
      sessionChecked = false; // force re-check on new day
    }

    // Already spun today (from localStorage)
    if (cached === today) {
      sessionShow = false;
      setShow(false);
      return;
    }

    // Already checked this session — no extra API call
    if (sessionChecked) {
      setShow(sessionShow);
      return;
    }

    async function check() {
      try {
        const user = await base44.auth.me();
        if (!user?.id) return;
        const profiles = await base44.entities.ArcadeProfile.filter({ user_id: user.id });
        const profile = profiles[0];
        const spunToday = profile?.last_spin_date === today;
        if (spunToday) {
          localStorage.setItem("arcade_spin_date", today);
          sessionShow = false;
        } else {
          sessionShow = true;
        }
        sessionChecked = true;
        setShow(sessionShow);
      } catch {
        sessionChecked = true;
        setShow(false);
      }
    }

    check();
  }, []); // run once on mount only

  // Hide when user navigates to arcade page
  if (!show || onArcadePage) return null;

  return (
    <>
      <style>{`
        @keyframes spinFloat {
          0%   { transform: translateY(0px) rotate(0deg); }
          25%  { transform: translateY(-6px) rotate(15deg); }
          50%  { transform: translateY(0px) rotate(0deg); }
          75%  { transform: translateY(-4px) rotate(-10deg); }
          100% { transform: translateY(0px) rotate(0deg); }
        }
        @keyframes spinPulse {
          0%, 100% { box-shadow: 0 0 16px rgba(167,139,250,0.5), 0 0 32px rgba(167,139,250,0.2); }
          50%       { box-shadow: 0 0 28px rgba(250,204,21,0.7), 0 0 56px rgba(250,204,21,0.3); }
        }
        @keyframes spinBadge {
          0%, 100% { transform: scale(1); }
          50%       { transform: scale(1.15); }
        }
        .spin-float-btn {
          animation: spinFloat 2.2s ease-in-out infinite, spinPulse 2.2s ease-in-out infinite;
        }
      `}</style>

      <button
        onClick={() => {
          sessionShow = false;
          setShow(false);
          navigate("/max-arcade");
        }}
        className="spin-float-btn fixed z-50 flex items-center justify-center rounded-full"
        style={{
          bottom: 88,
          right: 16,
          width: 58,
          height: 58,
          background: "linear-gradient(135deg, #7C3AED, #A78BFA)",
          border: "2px solid rgba(250,204,21,0.6)",
          cursor: "pointer",
          fontSize: 28,
        }}
        title="Spin your daily wheel!"
      >
        🎰
        <span
          className="absolute -top-1.5 -right-1.5 text-[8px] font-black px-1.5 py-0.5 rounded-full"
          style={{
            background: "linear-gradient(135deg, #FACC15, #F59E0B)",
            color: "#0a0f1e",
            animation: "spinBadge 1.1s ease-in-out infinite",
            letterSpacing: "0.05em",
          }}
        >
          SPIN!
        </span>
      </button>
    </>
  );
}