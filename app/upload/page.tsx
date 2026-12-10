"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { checkSyllabusInput } from "@/lib/syllabus/input-check";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function UploadPage() {
  const router = useRouter();

  const [text, setText] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [dueWeekday, setDueWeekday] = useState("0"); // 0 = Sunday
  const [dueTime, setDueTime] = useState("23:59");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const inputError = checkSyllabusInput({ text, startDate, endDate });
    if (inputError) {
      setError(inputError);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          startDate,
          endDate,
          dueWeekday: Number(dueWeekday),
          dueTime,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      sessionStorage.setItem("mabuddy_result", JSON.stringify(data));
      router.push("/confirm");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-2xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-6">Upload your syllabus</h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <div>
          <label htmlFor="syllabus-text" className="block text-sm font-medium mb-1">
            Paste syllabus text
          </label>
          <textarea
            id="syllabus-text"
            rows={10}
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="block w-full text-sm border border-gray-300 dark:border-gray-700 rounded p-2 resize-y dark:bg-gray-900 dark:text-gray-100"
            placeholder="Paste the full syllabus text here…"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label htmlFor="start-date" className="block text-sm font-medium mb-1">
              Course start date
            </label>
            <input
              id="start-date"
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="block w-full text-sm border border-gray-300 dark:border-gray-700 rounded p-2 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
          <div className="flex-1">
            <label htmlFor="end-date" className="block text-sm font-medium mb-1">
              Course end date
            </label>
            <input
              id="end-date"
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="block w-full text-sm border border-gray-300 dark:border-gray-700 rounded p-2 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label htmlFor="due-weekday" className="block text-sm font-medium mb-1">
              Weekly due day
            </label>
            <select
              id="due-weekday"
              value={dueWeekday}
              onChange={(e) => setDueWeekday(e.target.value)}
              className="block w-full text-sm border border-gray-300 dark:border-gray-700 rounded p-2 dark:bg-gray-900 dark:text-gray-100"
            >
              {WEEKDAYS.map((day, i) => (
                <option key={day} value={i}>
                  {day}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label htmlFor="due-time" className="block text-sm font-medium mb-1">
              Due time
            </label>
            <input
              id="due-time"
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="block w-full text-sm border border-gray-300 dark:border-gray-700 rounded p-2 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-200 border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950 rounded p-3">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="self-start px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded"
          aria-busy={loading}
        >
          {loading ? "Reading your syllabus…" : "Find my deadlines"}
        </button>
      </form>
    </main>
  );
}
