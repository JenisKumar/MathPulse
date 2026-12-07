/** Small shadcn/ui-style primitives (Card, Badge, Button), Tailwind-only. */
import clsx from "clsx";
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";

export function Card({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx("rounded-lg border border-border bg-card text-card-foreground shadow-sm", className)} {...p} />;
}

export function CardHeader({ title, subtitle, right }: { title: ReactNode; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border px-4 py-3">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function CardBody({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx("p-4", className)} {...p} />;
}

const BADGE_TONES = {
  neutral: "bg-muted text-muted-foreground border-border",
  high: "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-700",
  medium: "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-700",
  low: "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-900/40 dark:text-rose-200 dark:border-rose-700",
  primary: "bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-700 dark:text-slate-100 dark:border-slate-500",
  blue: "bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-900/40 dark:text-sky-200 dark:border-sky-700",
} as const;

export type Tone = keyof typeof BADGE_TONES;

export function Badge({ tone = "neutral", className, ...p }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium",
        BADGE_TONES[tone],
        className,
      )}
      {...p}
    />
  );
}

export function TierBadge({ tier }: { tier: string }) {
  const tone: Tone = tier === "High" ? "high" : tier === "Medium" ? "medium" : tier === "Low" ? "low" : "primary";
  return <Badge tone={tone}>{tier === "primary" ? "Primary" : tier}</Badge>;
}

export function StatusBadge({ status, thin }: { status: string; thin?: boolean }) {
  const tone: Tone =
    status === "impacted" ? "high" : status === "not_impacted" ? "blue" : status === "contested" ? "medium" : "neutral";
  const label = { impacted: "Impacted", not_impacted: "Not impacted", contested: "Contested", insufficient: "Insufficient" }[
    status
  ];
  return (
    <span className="inline-flex items-center gap-1">
      <Badge tone={tone}>{label ?? status}</Badge>
      {thin && <Badge title="Fewer than two High-tier sources on the winning side">thin</Badge>}
    </span>
  );
}

export function Button({
  className,
  active,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      className={clsx(
        "rounded-md border px-3 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card hover:bg-muted",
        className,
      )}
      {...p}
    />
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      {options.map((o) => (
        <Button key={o.value} active={o.value === value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </Button>
      ))}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <Card className="px-4 py-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
    </Card>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {children && <div className="mt-1 max-w-3xl text-muted-foreground">{children}</div>}
    </div>
  );
}
