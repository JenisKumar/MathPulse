"use client";
import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/sentiment/", label: "R1 Sentiment" },
  { href: "/impact/", label: "R2 Impact" },
  { href: "/explore/", label: "R3 Sources & People" },
  { href: "/brief/", label: "Decision brief" },
  { href: "/register/", label: "Register" },
  { href: "/annotate/", label: "Hand check" },
];

export function Nav() {
  const path = usePathname();
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
    setDark(next);
    window.location.reload(); // charts re-init with the matching theme
  };
  const active = (href: string) => (href === "/" ? path === "/" : path?.startsWith(href.slice(0, -1)));
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Math<span className="text-accent">Pulse</span>
        </Link>
        <nav aria-label="Main" className="flex flex-wrap gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active(l.href) ? "page" : undefined}
              className={clsx(
                "rounded-md px-3 py-1.5 text-sm font-medium",
                active(l.href) ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <button
          onClick={toggle}
          className="ml-auto rounded-md border border-border px-2.5 py-1.5 text-sm hover:bg-muted"
          aria-label="Toggle dark mode"
        >
          {dark ? "☀ Light" : "☾ Dark"}
        </button>
      </div>
    </header>
  );
}
