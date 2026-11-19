"use client";

import { today } from "@/lib/sample-data";

export default function TodayPage() {
  return (
    <main className="max-w-2xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-6">Today</h1>

      <div className="border border-gray-200 rounded p-6 flex flex-col gap-4">
        <p className="text-lg font-medium">{today.next_step}</p>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-gray-700">
          <dt className="font-medium">For</dt>
          <dd>{today.for}</dd>
          <dt className="font-medium">Due</dt>
          <dd>{today.due}</dd>
          <dt className="font-medium">Estimated time</dt>
          <dd>{today.minutes} min</dd>
        </dl>

        <div className="flex gap-3 mt-2">
          <button
            type="button"
            className="px-4 py-2 rounded bg-green-600 text-white text-sm font-medium hover:bg-green-700"
            onClick={() => console.log("Done")}
          >
            Done
          </button>
          <button
            type="button"
            className="px-4 py-2 rounded border border-gray-300 text-sm font-medium hover:bg-gray-100"
            onClick={() => console.log("Not now")}
          >
            Not now
          </button>
          <button
            type="button"
            className="px-4 py-2 rounded border border-gray-300 text-sm font-medium hover:bg-gray-100"
            onClick={() => console.log("Rough day")}
          >
            Rough day
          </button>
        </div>
      </div>
    </main>
  );
}
