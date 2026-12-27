import React, { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";

export default function Overview() {
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [autoplay, setAutoplay] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const intent = useRef(autoplay);
  useEffect(() => {
    const player = video.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    player.defaultMuted = true;
    player.muted = true;
    player.playsInline = true;
    let visible = true;
    function sync() {
      const play = visible && !document.hidden && intent.current;
      player.autoplay = play;
      if (!play) {
        player.pause();
      } else if (player.paused) {
        player.play().catch(() => {
          if (player.paused) setPlaying(false);
        });
      }
    }
    function preference() {
      intent.current = !motion.matches;
      setAutoplay(intent.current);
      sync();
    }
    sync();
    const observer =
      window.IntersectionObserver &&
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
    observer?.observe(player);
    motion.addEventListener("change", preference);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pageshow", sync);
    player.addEventListener("canplay", sync);
    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", preference);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pageshow", sync);
      player.removeEventListener("canplay", sync);
    };
  }, []);
  function control(replay) {
    const player = video.current;
    intent.current = replay || player.paused;
    setAutoplay(intent.current);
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
          autoPlay={autoplay}
          preload={autoplay ? "auto" : "none"}
          poster="/poster.webp"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={(e) => {
            if (e.target === e.currentTarget) setFailed(true);
          }}
        >
          <source src="/overview.mp4" type='video/mp4; codecs="avc1.640020"' />
          <source
            src="/overview.webm"
            type="video/webm"
            onError={() => setFailed(true)}
          />
        </video>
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
