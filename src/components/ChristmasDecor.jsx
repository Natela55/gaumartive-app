import { useEffect, useRef, useState } from "react";

const LIGHT_COLORS = ["#ef4444", "#22c55e", "#facc15", "#38bdf8", "#a78bfa"];

export default function ChristmasDecor() {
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

    const flakeCount = Math.min(70, Math.floor(width / 20));
    const flakes = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.4 + 1,
      speedY: Math.random() * 1.1 + 0.4,
      speedX: Math.random() * 0.6 - 0.3,
      opacity: Math.random() * 0.55 + 0.25,
      sway: Math.random() * Math.PI * 2,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.sway += 0.012;
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(f.sway) * 0.35;

        if (f.y > height + 5) {
          f.y = -5;
          f.x = Math.random() * width;
        }
        if (f.x > width + 5) f.x = -5;
        if (f.x < -5) f.x = width + 5;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
        ctx.fill();
      }
      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, [enabled]);

  return (
    <>
      <style>{`
        .xmas-lights {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          display: flex;
          justify-content: space-around;
          pointer-events: none;
          z-index: 9998;
          padding: 0 8px;
          overflow: hidden;
        }
        .xmas-wire {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 3px;
          background: rgba(255, 255, 255, 0.14);
          pointer-events: none;
          z-index: 9997;
        }
        .xmas-bulb {
          width: 9px;
          height: 14px;
          border-radius: 50% 50% 55% 55%;
          margin-top: 2px;
          position: relative;
          animation: xmas-twinkle 2.2s infinite ease-in-out;
        }
        .xmas-bulb::before {
          content: "";
          position: absolute;
          top: -3px;
          left: 2px;
          width: 5px;
          height: 4px;
          background: #334155;
          border-radius: 2px;
        }
        @keyframes xmas-twinkle {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.92); }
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
          padding: 8px 13px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          background: rgba(15, 17, 23, 0.85);
          color: #f8fafc;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          backdrop-filter: blur(8px);
          transition: transform 0.15s ease, border-color 0.15s ease;
        }
        .xmas-toggle:hover {
          transform: translateY(-1px);
          border-color: rgba(167, 139, 250, 0.6);
        }
      `}</style>

      {enabled && (
        <>
          <div className="xmas-wire" />
          <div className="xmas-lights" aria-hidden="true">
            {Array.from({ length: 24 }).map((_, i) => {
              const color = LIGHT_COLORS[i % LIGHT_COLORS.length];
              return (
                <span
                  key={i}
                  className="xmas-bulb"
                  style={{
                    backgroundColor: color,
                    boxShadow: `0 0 10px ${color}, 0 0 18px ${color}`,
                    animationDelay: `${(i % 5) * 0.4}s`,
                  }}
                />
              );
            })}
          </div>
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