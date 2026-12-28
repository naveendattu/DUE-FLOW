import React, { useEffect, useRef } from "react";

export default function Overview() {
  const video = useRef(null);
  useEffect(() => {
    const player = video.current;
    player.defaultMuted = true;
    player.muted = true;
    player.playsInline = true;
    const resume = () => {
      if (document.hidden) {
        player.pause();
      } else if (player.paused && !player.error) {
        player.play().catch(() => {});
      }
    };
    resume();
    player.addEventListener("canplay", resume);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("pointerdown", resume, { passive: true });
    window.addEventListener("keydown", resume);
    return () => {
      player.removeEventListener("canplay", resume);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
    };
  }, []);
  return (
    <div className="overview" aria-hidden="true">
      <video
        ref={video}
        autoPlay
        muted
        playsInline
        loop
        controls={false}
        disablePictureInPicture
        disableRemotePlayback
        preload="auto"
        style={{ pointerEvents: "none" }}
        poster="/poster.webp"
      >
        <source src="/overview.mp4" type="video/mp4" />
        <source src="/overview.webm" type="video/webm" />
      </video>
    </div>
  );
}
