import { course, deadlines } from "@/lib/sample-data";

export default function ConfirmPage() {
  return (
    <main className="max-w-3xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-2">Confirm deadlines</h1>
      <p className="text-gray-600 mb-6">{course.name}</p>

      <ul className="flex flex-col gap-4">
        {deadlines.map((d) => (
          <li key={d.id} className="border border-gray-200 rounded p-4">
            <div className="flex flex-wrap items-start gap-3">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" defaultChecked aria-label={`Include "${d.title}"`} />
                <span>{d.title}</span>
              </label>

              <span className="text-xs text-gray-500 self-center capitalize">{d.type}</span>

              {d.week != null && (
                <span className="text-xs text-gray-500 self-center">Week {d.week}</span>
              )}
            </div>

            <div className="mt-2">
              <label
                htmlFor={`date-${d.id}`}
                className="block text-xs text-gray-600 mb-1"
              >
                Due date
              </label>
              <input
                id={`date-${d.id}`}
                type="date"
                defaultValue={d.due_date ?? ""}
                aria-label={`Due date for ${d.title}`}
                className="text-sm border border-gray-300 rounded p-1"
              />
            </div>

            {d.needs_review && (
              <div className="mt-2">
                {d.note && (
                  <p className="text-sm text-gray-700">{d.note}</p>
                )}
                <span className="inline-block mt-1 px-2 py-0.5 text-xs font-semibold border border-yellow-500 text-yellow-800 bg-yellow-50 rounded">
                  Needs a date — please check
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
