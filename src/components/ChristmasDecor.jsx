import { useEffect, useRef, useState } from "react";

const BULB_COLORS = ["#f87171", "#4ade80", "#facc15", "#60a5fa", "#c084fc"];

export default function ChristmasDecor({ theme = "dark", lang = "ge" }) {
  const [snowOn, setSnowOn] = useState(() => {
    try {
      return localStorage.getItem("gaumartive_snow") !== "off";
    } catch {
      return true;
    }
  });
  const canvasRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem("gaumartive_snow", snowOn ? "on" : "off");
    } catch { /* ignore */ }
  }, [snowOn]);

  useEffect(() => {
    if (!snowOn) return;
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
      r: Math.random() * 2.6 + 1.2,
      speedY: Math.random() * 0.95 + 0.35,
      speedX: Math.random() * 0.45 - 0.225,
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
        ctx.fillStyle = isDark
          ? `rgba(255, 255, 255, ${f.opacity})`
          : `rgba(96, 165, 250, ${f.opacity * 0.78})`;
        ctx.fill();
      }
      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, [snowOn, theme]);

  const label =
    lang === "ge"
      ? snowOn
        ? "❄️ თოვლი: ჩართ."
        : "❄️ თოვლი: გამორთ."
      : snowOn
      ? "❄️ Snow: ON"
      : "❄️ Snow: OFF";

  return (
    <>
      <style>{`
        .xmas-strand {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 28px;
          display: flex;
          justify-content: space-evenly;
          align-items: flex-start;
          pointer-events: none;
          z-index: 9998;
          overflow: hidden;
        }
        .xmas-strand::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: ${theme === "dark" ? "rgba(148, 163, 184, 0.25)" : "rgba(71, 85, 105, 0.2)"};
        }
        .xmas-lamp {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          animation: xmas-breathe 3s infinite ease-in-out;
        }
        .xmas-cap {
          width: 6px;
          height: 5px;
          background: #334155;
          border-radius: 1px 1px 0 0;
        }
        .xmas-glass {
          width: 9px;
          height: 13px;
          border-radius: 45% 45% 55% 55%;
        }
        @keyframes xmas-breathe {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(0.94); }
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
          border: 1px solid var(--border-strong);
          background: var(--bg-surface);
          color: var(--text-primary);
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
          transition: transform 0.15s ease;
        }
        .xmas-toggle:hover {
          transform: translateY(-1px);
        }
        @media (max-width: 820px) {
          .xmas-toggle {
            bottom: 78px;
            right: 12px;
            padding: 6px 11px;
            font-size: 11.5px;
          }
        }
      `}</style>

      {/* Smooth fairy lights — always stay ON */}
      <div className="xmas-strand" aria-hidden="true">
        {Array.from({ length: 22 }).map((_, i) => {
          const color = BULB_COLORS[i % BULB_COLORS.length];
          const drop = [2, 6, 9, 6][i % 4];
          return (
            <div
              key={i}
              className="xmas-lamp"
              style={{
                marginTop: `${drop}px`,
                animationDelay: `${(i % 5) * 0.55}s`,
              }}
            >
              <span className="xmas-cap" />
              <span
                className="xmas-glass"
                style={{
                  background: color,
                  boxShadow:
                    theme === "dark"
                      ? `0 0 10px ${color}, 0 0 20px ${color}`
                      : `0 0 6px ${color}`,
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Falling snow — toggled independently */}
      {snowOn && <canvas ref={canvasRef} className="xmas-snow" aria-hidden="true" />}

      <button
        className="xmas-toggle"
        onClick={() => setSnowOn((v) => !v)}
        title={lang === "ge" ? "თოვლის ჩართვა / გამორთვა" : "Toggle snow"}
      >
        {label}
      </button>
    </>
  );
}