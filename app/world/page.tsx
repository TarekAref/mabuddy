import { world } from "@/lib/sample-data";
import PhaserCanvasLoader from "@/app/components/PhaserCanvasLoader";

export default function WorldPage() {
  return (
    <main className="max-w-3xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-6">Your world</h1>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-gray-700 mb-8">
        <dt className="font-medium">Blocks earned</dt>
        <dd>{world.blocks_earned}</dd>
        <dt className="font-medium">Quests completed</dt>
        <dd>{world.quests_completed}</dd>
        <dt className="font-medium">Boss quest</dt>
        <dd>{world.boss_quest}</dd>
      </dl>

      <PhaserCanvasLoader />
    </main>
  );
}
