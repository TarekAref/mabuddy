"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { checkSyllabusInput, suggestEndYear } from "@/lib/syllabus/input-check";
import Steps from "@/app/components/Steps";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function UploadPage() {
  const router = useRouter();

  const [courseName, setCourseName] = useState("");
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

    if (courseName.trim() === "") {
      setError("Add a course name, for example \"NET-125 Introduction to Networks\".");
      return;
    }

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

      sessionStorage.setItem(
        "mabuddy_result",
        JSON.stringify({
          ...data,
          course: {
            name: courseName.trim(),
            startDate,
            endDate,
            dueWeekday: Number(dueWeekday),
            dueTime,
          },
        })
      );
      router.push("/confirm");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Year typo on the end date: offer the fixed date next to the error.
  const yearFix = error ? suggestEndYear(startDate, endDate) : null;

  function formatLong(iso: string): string {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  }

  const inputClass =
    "block w-full text-sm border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 outline-none";

  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-50 to-slate-50 dark:from-slate-950 dark:to-slate-950 dark:bg-slate-950">
      <div className="max-w-2xl mx-auto px-4 py-10">
        <Steps current={1} />

        {/* Hero */}
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
          Turn your syllabus into small steps
        </h1>
        <p className="text-slate-700 dark:text-slate-300 mb-8 leading-relaxed">
          Paste your syllabus. MaBuddy finds every deadline, you check them, then
          you build your world one small step at a time.
        </p>

        {/* Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 p-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div>
              <label htmlFor="course-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Course name
              </label>
              <input
                id="course-name"
                type="text"
                required
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                className={inputClass}
                placeholder="e.g. NET-125 Introduction to Networks"
                autoComplete="off"
              />
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Using a name you already added updates that course.
              </p>
            </div>

            <div>
              <label htmlFor="syllabus-text" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Paste syllabus text
              </label>
              <textarea
                id="syllabus-text"
                rows={10}
                required
                value={text}
                onChange={(e) => setText(e.target.value)}
                className={`${inputClass} min-h-64 resize-y`}
                placeholder="Paste the full syllabus text here…"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <label htmlFor="start-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Course start date
                </label>
                <input
                  id="start-date"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex-1">
                <label htmlFor="end-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Course end date
                </label>
                <input
                  id="end-date"
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <label htmlFor="due-weekday" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Weekly due day
                </label>
                <select
                  id="due-weekday"
                  value={dueWeekday}
                  onChange={(e) => setDueWeekday(e.target.value)}
                  className={inputClass}
                >
                  {WEEKDAYS.map((day, i) => (
                    <option key={day} value={i}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <label htmlFor="due-time" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Due time
                </label>
                <input
                  id="due-time"
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="text-sm text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950 ring-1 ring-red-300 dark:ring-red-700 rounded-xl px-4 py-3"
              >
                ⚠ {error}
                {yearFix && (
                  <span className="flex flex-wrap items-center gap-3 mt-2">
                    <span>Did you mean {formatLong(yearFix)}?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEndDate(yearFix);
                        setError(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 ring-1 ring-red-300 dark:ring-red-700 text-red-900 dark:text-red-100 font-semibold hover:bg-red-100 dark:hover:bg-red-900 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                    >
                      Use {yearFix.slice(0, 4)}
                    </button>
                  </span>
                )}
              </p>
            )}

            <div className="flex flex-col gap-2">
              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className="self-start inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl px-5 py-2.5 font-semibold text-sm transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                {loading && (
                  <svg
                    aria-hidden="true"
                    className="w-4 h-4 motion-safe:animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                  </svg>
                )}
                {loading ? "Reading your syllabus…" : "Find my deadlines"}
              </button>
              {loading && (
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  Granite is reading your syllabus on this computer. This can take a minute or two.
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
