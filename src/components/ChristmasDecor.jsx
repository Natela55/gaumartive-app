import { useEffect, useRef, useState } from "react";

const BULB_COLORS = ["#f87171", "#4ade80", "#facc15", "#60a5fa", "#c084fc"];

// Coordinates along a smooth drooping wire (viewBox 0 0 1200 44)
const BULBS = Array.from({ length: 19 }, (_, i) => {
  const x = 35 + i * 63;
  // Gentle sine droop every 3 bulbs
  const y = 10 + Math.abs(Math.sin((i / 3) * Math.PI)) * 15;
  return { x, y, color: BULB_COLORS[i % BULB_COLORS.length], delay: (i % 5) * 0.6 };
});

export default function ChristmasDecor({ theme = "dark" }) {
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem("gaumartive_xmas") !== "off";
    } catch {
      return true;
    }
  });
  const canvasRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem("gaumartive_xmas", enabled ? "on" : "off");
    } catch {
      // ignore storage errors
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let animId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const flakeCount = Math.min(85, Math.floor(width / 16));
    const flakes = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.8 + 1.2,
      speedY: Math.random() * 1.0 + 0.35,
      speedX: Math.random() * 0.5 - 0.25,
      opacity: Math.random() * 0.55 + 0.3,
      sway: Math.random() * Math.PI * 2,
    }));

    const isDark = theme === "dark";

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.sway += 0.01;
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(f.sway) * 0.4;

        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x > width + 6) f.x = -6;
        if (f.x < -6) f.x = width + 6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        // White glow in Dark Mode, crisp icy-blue in Light Mode
        ctx.fillStyle = isDark
          ? `rgba(255, 255, 255, ${f.opacity})` : `rgba(96, 165, 250, ${f.opacity * 0.75})`;
        ctx.fill();
      }
      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, [enabled, theme]);

  return (
    <>
      <style>{`
        .xmas-garland {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 44px;
          pointer-events: none;
          z-index: 9998;
          overflow: visible;
        }
        .xmas-bulb-svg {
          animation: xmas-soft-glow 3.2s infinite ease-in-out;
          transform-box: fill-box;
          transform-origin: center;
        }
        @keyframes xmas-soft-glow {
          0%, 100% { opacity: 0.95; }
          50% { opacity: 0.42; }
        }
        .xmas-snow {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 9996;
        }
        .xmas-toggle {
          position: fixed;
          bottom: 18px;
          right: 18px;
          z-index: 9999;
          padding: 8px 14px;
          border-radius: 999px;
          border: 1px solid rgba(148, 163, 184, 0.25);
          background: rgba(15, 23, 42, 0.88);
          color: #f8fafc;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          backdrop-filter: blur(10px);
          transition: transform 0.15s ease, border-color 0.15s ease;
        }
        .xmas-toggle:hover {
          transform: translateY(-1px);
          border-color: rgba(167, 139, 250, 0.7);
        }
        @media (max-width: 768px) {
          .xmas-toggle {
            bottom: 76px;
            right: 12px;
            padding: 6px 11px;
            font-size: 12px;
          }
        }
      `}</style>

      {enabled && (
        <>
          <svg
            className="xmas-garland"
            viewBox="0 0 1200 44"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 0,6 Q 100,28 200,6 T 400,6 T 600,6 T 800,6 T 1000,6 T 1200,6"
              fill="none"
              stroke={theme === "dark" ? "rgba(148, 163, 184, 0.35)" : "rgba(71, 85, 105, 0.28)"}
              strokeWidth="2"
            />
            {BULBS.map((b, i) => (
              <g
                key={i}
                className="xmas-bulb-svg"
                style={{
                  animationDelay: `${b.delay}s`,
                  filter: `drop-shadow(0 0 ${theme === "dark" ? "7px" : "4px"} ${b.color})`,
                }}
              >
                <rect x={b.x - 2.5} y={b.y - 4} width="5" height="4" rx="1" fill="#334155" />
                <ellipse cx={b.x} cy={b.y + 4} rx="4.5" ry="6.5" fill={b.color} />
              </g>
            ))}
          </svg>
          <canvas ref={canvasRef} className="xmas-snow" aria-hidden="true" />
        </>
      )}

      <button
        className="xmas-toggle"
        onClick={() => setEnabled((v) => !v)}
        title="Toggle Christmas decorations"
      >
        {enabled ? "❄️ Snow: ON" : "❄️ Snow: OFF"}
      </button>
    </>
  );
}