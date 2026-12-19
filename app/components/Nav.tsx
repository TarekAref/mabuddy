"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/courses", label: "Courses" },
  { href: "/upload", label: "Upload" },
  { href: "/confirm", label: "Confirm" },
  { href: "/today", label: "Today" },
  { href: "/world", label: "World" },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main navigation"
      className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between"
    >
      {/* Wordmark with three-square logo */}
      <Link
        href="/"
        className="flex items-center gap-2 font-bold text-indigo-700 dark:text-indigo-400 text-lg leading-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 rounded"
      >
        <span aria-hidden="true" className="flex gap-0.5">
          <span className="block w-2.5 h-2.5 rounded-sm bg-emerald-500" />
          <span className="block w-2.5 h-2.5 rounded-sm bg-amber-400" />
          <span className="block w-2.5 h-2.5 rounded-sm bg-indigo-500" />
        </span>
        MaBuddy
      </Link>

      {/* Nav links as pills */}
      <ul className="flex items-center gap-2" role="list">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={`text-sm font-medium px-3 py-1.5 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
                pathname === href
                  ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
