"use client";

import { useEffect, useRef } from "react";
import type { WorldLayout } from "@/lib/world/layout";
import { describeWorld } from "@/lib/world/describe";
import { loadLastSeenBlocks, saveLastSeenBlocks } from "@/lib/store";

// Island palette: fill color
const ISLAND_COLORS: Record<string, number> = {
  meadow: 0x4ade80,  // green
  beach:  0xf59e0b,  // amber (stands out from sand edge)
  forest: 0x15803d,  // dark green
  snow:   0xe0f2fe,  // pale blue
};

// Darker stroke per tile per theme (1px border so tiles read as blocks)
const TILE_STROKES: Record<string, number> = {
  meadow: 0x16a34a,
  beach:  0xd97706,
  forest: 0x14532d,
  snow:   0x93c5fd,
};

// Island display names
const ISLAND_NAMES: Record<string, string> = {
  meadow: "Meadow",
  beach:  "Beach",
  forest: "Forest",
  snow:   "Snow",
};

const CAPACITY = 60;

const TILE_SIZE = 14;
const TILE_GAP  = 1;
const ISLAND_GAP = 32;
const COLS = 10;
const ROWS = 6;
const LABEL_H = 18; // height reserved for the island name label below

const ISLAND_W = COLS * (TILE_SIZE + TILE_GAP) - TILE_GAP;
const ISLAND_H = ROWS * (TILE_SIZE + TILE_GAP) - TILE_GAP;

interface Props {
  layout: WorldLayout;
}

export default function PhaserCanvas({ layout }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const description = describeWorld(layout);

  const totalIslands = layout.islands.length;
  const canvasW = totalIslands * ISLAND_W + (totalIslands - 1) * ISLAND_GAP + 32;
  const canvasH = ISLAND_H + LABEL_H + 32;

  useEffect(() => {
    let game: import("phaser").Game | undefined;
    let cancelled = false;

    async function boot() {
      const Phaser = (await import("phaser")).default;
      if (cancelled || !containerRef.current) return;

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
        backgroundColor: "#bfdbfe",
        parent: containerRef.current,
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        scene: {
          create(this: Phaser.Scene) {
            // Phaser passes the scene as `this`; a named alias keeps nested callbacks readable.
            // eslint-disable-next-line @typescript-eslint/no-this-alias
            const scene = this;
            let blockIndex = 0; // cumulative tile index across all islands

            layout.islands.forEach((island, islandIdx) => {
              const originX = 16 + islandIdx * (ISLAND_W + ISLAND_GAP);
              const originY = 8;

              // Island name label (below the grid)
              const displayName = ISLAND_NAMES[island.theme] ?? island.theme;
              scene.add
                .text(originX + ISLAND_W / 2, originY + ISLAND_H + 4, displayName, {
                  fontSize: "11px",
                  fontStyle: island.locked ? "normal" : "bold",
                  color: island.locked ? "#334155" : "#1e293b",
                })
                .setOrigin(0.5, 0);

              if (island.locked) {
                // Locked island: white fill at 40%, 0x64748b outline
                const rect = scene.add.rectangle(
                  originX + ISLAND_W / 2,
                  originY + ISLAND_H / 2,
                  ISLAND_W,
                  ISLAND_H,
                );
                rect.setStrokeStyle(1, 0x64748b, 1);
                rect.setFillStyle(0xffffff, 0.4);

                // "Locked — N more blocks"
                const unlocked = layout.islands.filter((i) => !i.locked);
                const islandsNeeded = unlocked.length; // this island index = unlocked.length
                const blocksOnIslands = unlocked.reduce((s, i) => s + i.tiles.length, 0);
                const neededTotal = islandsNeeded * CAPACITY;
                const moreBlocks = neededTotal - blocksOnIslands;
                const lockedLabel = `Locked — ${moreBlocks} more block${moreBlocks === 1 ? "" : "s"}`;

                scene.add
                  .text(originX + ISLAND_W / 2, originY + ISLAND_H / 2, lockedLabel, {
                    fontSize: "11px",
                    color: "#334155",
                    align: "center",
                    wordWrap: { width: ISLAND_W - 8 },
                  })
                  .setOrigin(0.5, 0.5);
              } else {
                // Sandy edge: rounded rect 4 px larger on every side, drawn before tiles
                const sandEdge = scene.add.rectangle(
                  originX + ISLAND_W / 2,
                  originY + ISLAND_H / 2,
                  ISLAND_W + 8,
                  ISLAND_H + 8,
                  0xE8D5A3,
                );
                sandEdge.setStrokeStyle(0);

                const fillColor = ISLAND_COLORS[island.theme] ?? 0x888888;
                const strokeColor = TILE_STROKES[island.theme] ?? 0x555555;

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
                  rect.setStrokeStyle(1, strokeColor, 1);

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

                // Draw landmarks (tower, flag, tree) in the top area
                island.landmarks.forEach((lm) => {
                  const lx = originX + lm.x * ISLAND_W;
                  const ly = originY + lm.y * ISLAND_H;

                  if (lm.kind === "tower") {
                    // Tall rectangle
                    scene.add.rectangle(lx, ly, 6, 14, 0xd4a373).setOrigin(0.5, 1);
                    scene.add.rectangle(lx, ly - 14, 10, 5, 0xa0785a).setOrigin(0.5, 1);
                  } else if (lm.kind === "flag") {
                    // Pole
                    scene.add.rectangle(lx, ly, 2, 14, 0xd4c5a0).setOrigin(0.5, 1);
                    // Triangle flag: draw as a small rectangle to keep it simple
                    scene.add.triangle(
                      lx + 1, ly - 14,
                      0, 0,
                      10, 4,
                      0, 8,
                      0xe63946,
                    ).setOrigin(0, 0.5);
                  } else {
                    // tree: trunk + circle crown
                    scene.add.rectangle(lx, ly, 4, 8, 0x8b5e3c).setOrigin(0.5, 1);
                    scene.add.circle(lx, ly - 8, 7, 0x2d6a4f);
                  }
                });
              }
            });

            // Overflow label — dark text on light background
            if (layout.overflow > 0) {
              scene.add.text(
                canvasW / 2,
                canvasH - 8,
                `+${layout.overflow} more`,
                { fontSize: "12px", color: "#1e293b" },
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
  }, [layout, canvasW, canvasH]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 p-4 flex flex-col gap-3">
      <div
        ref={containerRef}
        role="img"
        aria-label={description}
        style={{ aspectRatio: `${canvasW} / ${canvasH}` }}
          className="w-full mx-auto"
      />
      <p className="text-sm text-slate-700 dark:text-slate-300">{description}</p>
    </div>
  );
}
