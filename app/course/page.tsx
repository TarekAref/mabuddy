"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loadState, saveState } from "@/lib/store";
import { addDeadline, deleteDeadline, renameCourse, updateDeadline } from "@/lib/courses/edit";
import { splitNote } from "@/lib/syllabus/notes";
import type { CourseState } from "@/lib/courses/types";
import type { CheckedDeadline, DeadlineType } from "@/lib/syllabus/types";

const TYPES: DeadlineType[] = ["assignment", "quiz", "exam", "lab", "paper", "project", "presentation", "other"];

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const card = "bg-white dark:bg-slate-900 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 p-6";
const primaryBtn =
  "bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-4 py-2 font-semibold text-sm transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";
const secondaryBtn =
  "px-4 py-2 rounded-xl ring-1 ring-slate-300 dark:ring-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";
const input =
  "w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-3 py-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";
const label = "block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1";

interface Draft {
  title: string;
  type: DeadlineType;
  date: string; // "" = no date
}

const EMPTY_DRAFT: Draft = { title: "", type: "assignment", date: "" };

export default function CoursePage() {
  return (
    <Suspense fallback={null}>
      <CourseEditor />
    </Suspense>
  );
}

function CourseEditor() {
  const params = useSearchParams();
  const courseId = params.get("id") ?? "";
  const [state, setState] = useState<CourseState | null>(null);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [quickDates, setQuickDates] = useState<Record<string, string>>({});
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [adding, setAdding] = useState<Draft>(EMPTY_DRAFT);
  const [addError, setAddError] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; seq: number } | null>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);

  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    if (loadedFor.current === courseId) return;
    loadedFor.current = courseId;
    const loaded = loadState();
    setState(loaded);
    setName(loaded.courses.find((c) => c.id === courseId)?.name ?? "");
  }, [courseId]);

  // After Save or Delete, move focus to the status message so keyboard and
  // screen-reader users hear what happened.
  useEffect(() => {
    if (msg) statusRef.current?.focus();
  }, [msg]);

  if (state === null) return null;

  const course = state.courses.find((c) => c.id === courseId);
  if (!course) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-indigo-50 to-slate-50 dark:from-slate-950 dark:to-slate-950 dark:bg-slate-950">
        <div className="max-w-3xl mx-auto px-4 py-10">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">Course not found</h1>
          <p className="text-slate-700 dark:text-slate-300 mb-4">This course may have been removed.</p>
          <Link href="/courses" className={primaryBtn}>
            Back to your courses
          </Link>
        </div>
      </main>
    );
  }

  const mine = state.deadlines.filter((d) => d.courseId === courseId);
  const undated = mine.filter((d) => d.due_date === null);
  const dated = mine
    .filter((d) => d.due_date !== null)
    .sort((a, b) => (a.due_date! < b.due_date! ? -1 : a.due_date! > b.due_date! ? 1 : 0));

  function announce(text: string) {
    setMsg((m) => ({ text, seq: (m?.seq ?? 0) + 1 }));
  }

  function commit(next: CourseState, text: string) {
    saveState(next);
    setState(next);
    announce(text);
  }

  function handleRename(e: React.FormEvent) {
    e.preventDefault();
    const r = renameCourse(loadState(), courseId, name);
    if (!r.ok) {
      setNameError(r.error);
      return;
    }
    setNameError(null);
    const saved = r.state.courses.find((c) => c.id === courseId)!.name;
    setName(saved);
    commit(r.state, `Saved the course name: ${saved}.`);
  }

  function startEdit(d: CheckedDeadline) {
    setConfirmingId(null);
    setEditingId(d.id);
    setDraft({ title: d.title, type: d.type, date: d.due_date ?? "" });
  }

  function handleSaveEdit(e: React.FormEvent, id: string) {
    e.preventDefault();
    const next = updateDeadline(loadState(), courseId, id, {
      title: draft.title,
      type: draft.type,
      due_date: draft.date || null,
    });
    setEditingId(null);
    commit(next, `Saved ${draft.title.trim() || "the deadline"}.`);
  }

  function handleQuickDate(e: React.FormEvent, d: CheckedDeadline) {
    e.preventDefault();
    const date = quickDates[d.id];
    if (!date) return;
    const next = updateDeadline(loadState(), courseId, d.id, { due_date: date });
    setQuickDates((q) => ({ ...q, [d.id]: "" }));
    commit(next, `Saved ${d.title}: due ${formatDate(date)}.`);
  }

  function handleDelete(d: CheckedDeadline) {
    const next = deleteDeadline(loadState(), courseId, d.id);
    setConfirmingId(null);
    commit(next, `Deleted ${d.title}.`);
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const r = addDeadline(
      loadState(),
      courseId,
      { title: adding.title, type: adding.type, due_date: adding.date || null },
      new Date()
    );
    if (!r.ok) {
      setAddError(r.error);
      return;
    }
    setAddError(null);
    setAdding(EMPTY_DRAFT);
    commit(r.state, `Added ${adding.title.trim()}.`);
  }

  function renderRow(d: CheckedDeadline) {
    const { description, warnings } = splitNote(d.note);
    if (editingId === d.id) {
      return (
        <form onSubmit={(e) => handleSaveEdit(e, d.id)} className="flex flex-col gap-3" aria-label={`Edit ${d.title}`}>
          <div>
            <label htmlFor={`title-${d.id}`} className={label}>Title</label>
            <input id={`title-${d.id}`} className={input} value={draft.title} required
              onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={`type-${d.id}`} className={label}>Type</label>
              <select id={`type-${d.id}`} className={input} value={draft.type}
                onChange={(e) => setDraft({ ...draft, type: e.target.value as DeadlineType })}>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`date-${d.id}`} className={label}>Due date (leave empty if unknown)</label>
              <input id={`date-${d.id}`} type="date" className={input} value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className={primaryBtn}>Save</button>
            <button type="button" className={secondaryBtn} onClick={() => setEditingId(null)}>Cancel</button>
          </div>
        </form>
      );
    }
    return (
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="font-semibold text-slate-900 dark:text-white">{d.title}</h3>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
            {d.type}
          </span>
          <span className="text-sm text-slate-700 dark:text-slate-300">
            {d.due_date ? formatDate(d.due_date) : "No date yet"}
          </span>
          {d.needs_review && d.due_date && (
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">Needs review</span>
          )}
        </div>
        {description && <p className="text-sm text-slate-600 dark:text-slate-400">{description}</p>}
        {warnings.map((w, i) => (
          <p key={i} className="text-sm text-amber-800 dark:text-amber-300">⚠ {w}</p>
        ))}

        {d.due_date === null && (
          <form onSubmit={(e) => handleQuickDate(e, d)} className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor={`quick-${d.id}`} className={label}>Date for {d.title}</label>
              <input id={`quick-${d.id}`} type="date" className={input} value={quickDates[d.id] ?? ""}
                onChange={(e) => setQuickDates((q) => ({ ...q, [d.id]: e.target.value }))} />
            </div>
            <button type="submit" className={primaryBtn} disabled={!quickDates[d.id]}>Save date</button>
          </form>
        )}

        {confirmingId === d.id ? (
          <div role="group" aria-label={`Confirm deleting ${d.title}`}
            className="bg-amber-50 dark:bg-amber-950 ring-1 ring-amber-300 dark:ring-amber-700 rounded-xl p-4">
            <p className="text-sm text-amber-900 dark:text-amber-100 mb-3">
              Delete {d.title}? Its quest and steps are removed; your blocks stay.
            </p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => handleDelete(d)}
                className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm font-semibold focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2">
                Yes, delete
              </button>
              <button type="button" onClick={() => setConfirmingId(null)} className={secondaryBtn}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button type="button" className={secondaryBtn} onClick={() => startEdit(d)} aria-label={`Edit ${d.title}`}>
              Edit
            </button>
            <button type="button" className={secondaryBtn} aria-label={`Delete ${d.title}`}
              onClick={() => { setEditingId(null); setConfirmingId(d.id); }}>
              Delete
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-50 to-slate-50 dark:from-slate-950 dark:to-slate-950 dark:bg-slate-950">
      <div className="max-w-3xl mx-auto px-4 py-10">
        <Link href="/courses" className="text-sm font-semibold text-indigo-700 dark:text-indigo-300 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
          ← Your courses
        </Link>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-2 mb-6">{course.name}</h1>

        <form onSubmit={handleRename} className={`${card} mb-6 flex flex-wrap items-end gap-3`}>
          <div className="flex-1 min-w-[14rem]">
            <label htmlFor="course-name" className={label}>Course name</label>
            <input id="course-name" className={input} value={name}
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "course-name-error" : undefined}
              onChange={(e) => setName(e.target.value)} />
          </div>
          <button type="submit" className={primaryBtn}>Save name</button>
          {nameError && (
            <p id="course-name-error" role="alert" className="w-full text-sm font-medium text-red-700 dark:text-red-300">
              {nameError}
            </p>
          )}
        </form>

        <p ref={statusRef} tabIndex={-1} role="status" aria-live="polite"
          className="text-sm font-medium text-emerald-800 dark:text-emerald-300 min-h-[1.25rem] mb-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
          {msg?.text ?? ""}
        </p>

        {undated.length > 0 && (
          <section aria-labelledby="needs-date" className="mb-6">
            <h2 id="needs-date" className="text-xl font-bold text-slate-900 dark:text-white mb-3">
              Needs a date ({undated.length})
            </h2>
            <ul className="flex flex-col gap-3">
              {undated.map((d) => (
                <li key={d.id} className={`${card} ring-amber-300 dark:ring-amber-700`}>{renderRow(d)}</li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="dated" className="mb-6">
          <h2 id="dated" className="text-xl font-bold text-slate-900 dark:text-white mb-3">
            Deadlines ({dated.length})
          </h2>
          {dated.length === 0 ? (
            <p className="text-slate-700 dark:text-slate-300">No dated deadlines yet.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {dated.map((d) => (
                <li key={d.id} className={card}>{renderRow(d)}</li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="add-deadline" className={card}>
          <h2 id="add-deadline" className="text-xl font-bold text-slate-900 dark:text-white mb-3">Add a deadline</h2>
          <form onSubmit={handleAdd} className="flex flex-col gap-3">
            <div>
              <label htmlFor="add-title" className={label}>Title</label>
              <input id="add-title" className={input} value={adding.title}
                aria-invalid={addError ? true : undefined}
                aria-describedby={addError ? "add-error" : undefined}
                onChange={(e) => setAdding({ ...adding, title: e.target.value })} />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="add-type" className={label}>Type</label>
                <select id="add-type" className={input} value={adding.type}
                  onChange={(e) => setAdding({ ...adding, type: e.target.value as DeadlineType })}>
                  {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="add-date" className={label}>Due date (optional)</label>
                <input id="add-date" type="date" className={input} value={adding.date}
                  onChange={(e) => setAdding({ ...adding, date: e.target.value })} />
              </div>
            </div>
            {addError && (
              <p id="add-error" role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{addError}</p>
            )}
            <div>
              <button type="submit" className={primaryBtn}>Add deadline</button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
