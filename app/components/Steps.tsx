/**
 * Steps — presentational progress indicator for Upload → Confirm → Today.
 * Props: current step number (1, 2, or 3).
 */

const STEPS = [
  { n: 1, label: "Upload" },
  { n: 2, label: "Confirm" },
  { n: 3, label: "Today" },
];

interface StepsProps {
  current: 1 | 2 | 3;
}

export default function Steps({ current }: StepsProps) {
  return (
    <nav aria-label="Progress" className="mb-6">
      <ol className="flex items-center gap-2 text-sm font-medium">
        {STEPS.map(({ n, label }, idx) => {
          const isCurrent = n === current;
          const isDone = n < current;
          return (
            <li key={n} className="flex items-center gap-2">
              {idx > 0 && (
                <span
                  aria-hidden="true"
                  className="text-slate-400 dark:text-slate-500 select-none"
                >
                  ·
                </span>
              )}
              <span
                aria-current={isCurrent ? "step" : undefined}
                className={
                  isCurrent
                    ? "text-indigo-700 dark:text-indigo-300 font-semibold"
                    : isDone
                    ? "text-slate-600 dark:text-slate-300"
                    : "text-slate-600 dark:text-slate-300"
                }
              >
                {n} {label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
