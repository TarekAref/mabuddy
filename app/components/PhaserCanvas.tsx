"use client";

import { useEffect, useRef } from "react";

export default function PhaserCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let game: import("phaser").Game | undefined;
    let cancelled = false;

    async function boot() {
      const Phaser = (await import("phaser")).default;

      // The page may have closed while Phaser was loading.
      if (cancelled || !containerRef.current) return;

      game = new Phaser.Game({
        type: Phaser.AUTO,
        width: 800,
        height: 450,
        backgroundColor: "#1a1a2e",
        parent: containerRef.current,
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        scene: {
          create() {
            // blank scene — no game logic yet
          },
        },
      });
    }

    boot();

    return () => {
      cancelled = true;
      game?.destroy(true);
      game = undefined;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="Block world game area"
      className="w-full max-w-3xl aspect-video"
    />
  );
}