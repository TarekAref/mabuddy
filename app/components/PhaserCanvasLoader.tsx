"use client";

import dynamic from "next/dynamic";

const PhaserCanvas = dynamic(() => import("./PhaserCanvas"), { ssr: false });

export default function PhaserCanvasLoader() {
  return <PhaserCanvas />;
}
