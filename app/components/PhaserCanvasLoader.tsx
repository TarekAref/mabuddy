"use client";

import dynamic from "next/dynamic";
import type { WorldLayout } from "@/lib/world/layout";

const PhaserCanvas = dynamic(() => import("./PhaserCanvas"), { ssr: false });

export default function PhaserCanvasLoader({ layout }: { layout: WorldLayout }) {
  return <PhaserCanvas layout={layout} />;
}
