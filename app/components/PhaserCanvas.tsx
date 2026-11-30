"use client";

import { useEffect, useRef } from "react";
import type { WorldLayout } from "@/lib/world/layout";
import { describeWorld } from "@/lib/world/describe";
import { loadLastSeenBlocks, saveLastSeenBlocks } from "@/lib/store";

// Island palette: fill color and locked tint
const ISLAND_COLORS: Record<string, number> = {
  meadow: 0x4ade80,  // green
  beach:  0xfcd34d,  // sand/yellow
  forest: 0x166534,  // dark green
  snow:   0xbae6fd,  // pale blue
};

const TILE_SIZE = 14;
const TILE_GAP  = 1;
const ISLAND_GAP = 24;
const COLS = 10;
const ROWS = 6;

const ISLAND_W = COLS * (TILE_SIZE + TILE_GAP) - TILE_GAP;
const ISLAND_H = ROWS * (TILE_SIZE + TILE_GAP) - TILE_GAP;

interface Props {
  layout: WorldLayout;
}

export default function PhaserCanvas({ layout }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const description = describeWorld(layout);

  useEffect(() => {
    let game: import("phaser").Game | undefined;
    let cancelled = false;

    async function boot() {
      const Phaser = (await import("phaser")).default;
      if (cancelled || !containerRef.current) return;

      const totalIslands = layout.islands.length;
      const canvasW = totalIslands * ISLAND_W + (totalIslands - 1) * ISLAND_GAP + 32;
      const canvasH = ISLAND_H + 48; // extra for labels + overflow text

      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Which blocks are "new" (drop in)?
      const lastSeen = loadLastSeenBlocks();
      const totalBlocks = layout.islands.reduce((s, i) => s + i.tiles.length, 0) + layout.overflow;
      saveLastSeenBlocks(totalBlocks);

      game = new Phaser.Game({
        type: Phaser.AUTO,
        width: canvasW,
        height: canvasH,
        backgroundColor: "#1a1a2e",
        parent: containerRef.current,
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        scene: {
          create(this: Phaser.Scene) {
            const scene = this;
            let blockIndex = 0; // cumulative tile index across all islands

            layout.islands.forEach((island, islandIdx) => {
              const originX = 16 + islandIdx * (ISLAND_W + ISLAND_GAP);
              const originY = 8;

              if (island.locked) {
                // Draw faint outline
                const rect = scene.add.rectangle(
                  originX + ISLAND_W / 2,
                  originY + ISLAND_H / 2,
                  ISLAND_W,
                  ISLAND_H,
                );
                rect.setStrokeStyle(1, 0x555577, 0.5);
                rect.setFillStyle(0x222244, 0.3);

                scene.add
                  .text(originX + ISLAND_W / 2, originY + ISLAND_H / 2, "Locked", {
                    fontSize: "13px",
                    color: "#6677aa",
                  })
                  .setOrigin(0.5, 0.5);
              } else {
                const fillColor = ISLAND_COLORS[island.theme] ?? 0x888888;

                island.tiles.forEach((tile) => {
                  const tileX = originX + tile.col * (TILE_SIZE + TILE_GAP);
                  const tileY = originY + tile.row * (TILE_SIZE + TILE_GAP);
                  const isNew = blockIndex >= lastSeen;
                  blockIndex++;

                  const rect = scene.add.rectangle(
                    tileX + TILE_SIZE / 2,
                    tileY + TILE_SIZE / 2,
                    TILE_SIZE,
                    TILE_SIZE,
                    fillColor,
                  );

                  if (isNew && !reducedMotion) {
                    // Start above canvas, tween down
                    rect.setY(tileY + TILE_SIZE / 2 - ISLAND_H - 20);
                    scene.tweens.add({
                      targets: rect,
                      y: tileY + TILE_SIZE / 2,
                      duration: 300,
                      ease: "Bounce.Out",
                      delay: (blockIndex - lastSeen - 1) * 60,
                    });
                  }
                });
              }
            });

            // Overflow label
            if (layout.overflow > 0) {
              scene.add.text(
                canvasW / 2,
                canvasH - 12,
                `+${layout.overflow} more`,
                { fontSize: "12px", color: "#aaaacc" },
              ).setOrigin(0.5, 1);
            }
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
  }, [layout]);

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={containerRef}
        role="img"
        aria-label={description}
        className="w-full max-w-3xl aspect-video"
      />
      <p className="text-sm text-gray-700">{description}</p>
    </div>
  );
}
