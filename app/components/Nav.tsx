"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/upload", label: "Upload" },
  { href: "/confirm", label: "Confirm" },
  { href: "/today", label: "Today" },
  { href: "/world", label: "World" },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className="flex gap-4 p-4 border-b border-gray-200">
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={`text-sm font-medium ${
            pathname === href
              ? "text-blue-700 underline"
              : "text-gray-700 hover:text-blue-700"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
