import React, { useRef, useLayoutEffect, useState } from "react";
import { RotateCcw, Pause, Play } from "lucide-react";

const path =
  "M160 419 C212 342 346 358 450 306 C550 230 484 179 452 231 C420 287 494 290 574 193";
const vertices = [
  [221, -112, 0],
  [-77, -28, -95],
  [0, 0, -20],
  [10, 51, 10],
  [42, 9, 18],
  [88, 40, 109],
];
const faces = [
  [0, 1, 2],
  [0, 2, 3],
  [0, 3, 4],
  [0, 4, 5],
];
const paint = [
  ["#ffffff", "#d2e9ff", "#95c4ff"],
  ["#1647da", "#08269d", "#01145f"],
  ["#327dff", "#0054ef", "#001eac"],
  ["#68baff", "#2176ff", "#0631c8"],
];
function FlightScene({ mode }) {
  const scene = useRef(null);
  useLayoutEffect(() => {
    const root = scene.current,
      curve = root.querySelector("#course"),
      plane = root.querySelector("#glider"),
      polygons = plane.querySelectorAll("polygon"),
      trace = root.querySelector("#draw");
    const length = curve.getTotalLength(),
      motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame,
      elapsed = 0,
      last = null;
    function render(ms) {
      const p = Math.min(1, ms / 2150),
        t = 1 - Math.pow(1 - p, 1.52);
      const s = length * t,
        at = curve.getPointAtLength(s),
        ahead = curve.getPointAtLength(Math.min(s + 1, length)),
        behind = curve.getPointAtLength(Math.max(s - 1, 0));
      const tangent = Math.atan2(ahead.y - behind.y, ahead.x - behind.x);
      const cruise = Math.max(0, ms - 2150) / 1000;
      const bob = Math.sin(cruise * 1.28);
      const bank =
        0.26 * Math.sin(2 * Math.PI * t) + 0.09 * Math.sin(1.65 * cruise);
      const angle = ((tangent * 180) / Math.PI + 27) * (1 - t ** 8) + bob * 1.7;
      const scale = 0.09 + 0.12 * t + 0.79 * Math.pow(t, 6);
      const coords = vertices.map(([x, y, z]) => {
        const h = y * Math.cos(bank) - z * Math.sin(bank),
          depth = z * Math.cos(bank) + y * Math.sin(bank);
        const perspective = 1200 / (1200 - depth);
        return [x * perspective, h * perspective].join(",");
      });
      polygons.forEach((el, i) =>
        el.setAttribute("points", faces[i].map((k) => coords[k]).join(" ")),
      );
      plane.setAttribute(
        "transform",
        `translate(${at.x + 3 * Math.sin(cruise)} ${at.y + 6 * bob}) rotate(${angle}) scale(${scale})`,
      );
      trace.setAttribute("stroke-dashoffset", length - s);
      root.style.setProperty("--drift", Math.sin(ms / 7000));
      root.style.setProperty("--arrival", 1 - t);
    }
    trace.setAttribute("stroke-dasharray", length + " " + length);
    function tick(now) {
      if (last !== null) elapsed += now - last;
      last = now;
      render(elapsed);
      frame = requestAnimationFrame(tick);
    }
    let visible = true;
    function sync() {
      cancelAnimationFrame(frame);
      last = null;
      if (motion.matches) {
        render(2150);
        return;
      }
      if (visible && mode.current === "playing")
        frame = requestAnimationFrame(tick);
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    io.observe(root);
    motion.addEventListener("change", sync);
    mode.sync = sync;
    render(0);
    sync();
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", sync);
    };
  }, []);
  return (
    <div
      ref={scene}
      className="scene"
      role="img"
      aria-label="A folded blue and white airplane soaring over islands in the clouds"
    >
      <img className="skyline" fetchPriority="high" src="/sky.webp" alt="" />
      <img className="mist far" src="/cloud.webp" alt="" />
      <svg viewBox="0 0 850 386" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          {paint.map(([a, b, c], i) => (
            <linearGradient
              id={"fold" + i}
              key={i}
              x1="0"
              y1="0"
              x2={i === 0 ? ".2" : ".75"}
              y2="1"
            >
              <stop stopColor={a} />
              <stop offset=".57" stopColor={b} />
              <stop offset="1" stopColor={c} />
            </linearGradient>
          ))}
          <mask id="route">
            <path
              id="draw"
              stroke="white"
              strokeWidth="6"
              fill="none"
              d={path}
            />
          </mask>
        </defs>
        <path
          id="course"
          mask="url(#route)"
          stroke="#2855ce"
          strokeWidth="1.55"
          strokeDasharray="4 5"
          strokeLinecap="round"
          fill="none"
          d={path}
        />
        <g id="glider">
          {faces.map((_, i) => (
            <polygon
              key={i}
              fill={"url(#fold" + i + ")"}
              stroke="#e8f7ff"
              strokeWidth=".42"
              strokeLinejoin="round"
            />
          ))}
        </g>
      </svg>
      <img className="mist near" src="/cloud.webp" alt="" />
      <img className="mist edge" src="/cloud.webp" alt="" />
    </div>
  );
}
export default function Flight() {
  const mode = useRef("playing"),
    [paused, pause] = useState(false),
    [key, restart] = useState(0);
  return (
    <>
      <FlightScene key={key} mode={mode} />
      <div className="flight-controls">
        <button
          aria-label={paused ? "Resume animation" : "Pause animation"}
          onClick={() => {
            mode.current = paused ? "playing" : "paused";
            mode.sync();
            pause(!paused);
          }}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <button
          aria-label="Replay flight"
          onClick={() => {
            mode.current = "playing";
            pause(false);
            restart(key + 1);
          }}
        >
          <RotateCcw />
        </button>
      </div>
    </>
  );
}
