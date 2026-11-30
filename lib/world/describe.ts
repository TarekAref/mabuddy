import type { WorldLayout } from "./layout.ts";

const ISLAND_NAMES: Record<string, string> = {
  meadow: "Meadow",
  beach: "Beach",
  forest: "Forest",
  snow: "Snow",
};

const UNLOCK_NEXT: Record<string, string> = {
  meadow: "Beach",
  beach: "Forest",
  forest: "Snow",
};

export function describeWorld(layout: WorldLayout): string {
  const unlocked = layout.islands.filter((i) => !i.locked);
  const nextLocked = layout.islands.find((i) => i.locked);

  const totalBlocks = unlocked.reduce((sum, i) => sum + i.tiles.length, 0) + layout.overflow;
  const islandCount = unlocked.length;

  const blockWord = totalBlocks === 1 ? "block" : "blocks";
  const islandWord = islandCount === 1 ? "island" : "islands";

  const islandNames = unlocked.map((i) => ISLAND_NAMES[i.theme] ?? i.theme);
  let islandPhrase: string;
  if (islandNames.length === 1) {
    islandPhrase = `the ${islandNames[0]}`;
  } else if (islandNames.length === 2) {
    islandPhrase = `the ${islandNames[0]} and the ${islandNames[1]}`;
  } else {
    const last = islandNames[islandNames.length - 1];
    const rest = islandNames.slice(0, -1).map((n) => `the ${n}`).join(", ");
    islandPhrase = `${rest}, and the ${last}`;
  }

  let sentence = `Your world has ${totalBlocks} ${blockWord} on ${islandCount} ${islandWord}, ${islandPhrase}.`;

  if (nextLocked) {
    const lockedName = ISLAND_NAMES[nextLocked.theme] ?? nextLocked.theme;
    sentence += ` Defeat a boss quest to unlock the ${lockedName}.`;
  } else {
    sentence += ` You've unlocked every island!`;
  }

  return sentence;
}
