import React, { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";

export default function Overview() {
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const intent = useRef(true);
  useEffect(() => {
    const player = video.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    function sync() {
      if (visible && !document.hidden && intent.current)
        player.play().catch(() => setPlaying(false));
      else player.pause();
    }
    function preference() {
      intent.current = !motion.matches;
      sync();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    preference();
    observer.observe(player);
    motion.addEventListener("change", preference);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", preference);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  function control(replay) {
    const player = video.current;
    intent.current = replay || player.paused;
    if (replay) player.currentTime = 0;
    if (intent.current) player.play().catch(() => setPlaying(false));
    else player.pause();
  }
  return (
    <>
      <div className="overview" aria-hidden="true">
        <video
          ref={video}
          muted
          playsInline
          loop
          preload="none"
          src="/overview.mp4"
          poster="/poster.webp"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
        />
      </div>
      {!failed && (
        <div className="video-controls">
          <button
            aria-label={playing ? "Pause video" : "Play video"}
            onClick={() => control(false)}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <button aria-label="Replay video" onClick={() => control(true)}>
            <RotateCcw />
          </button>
        </div>
      )}
    </>
  );
}
