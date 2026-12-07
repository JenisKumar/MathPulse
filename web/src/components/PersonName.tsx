"use client";
/** R3: every person name links to its page and shows a 50-word bio on hover (Radix HoverCard). */
import * as HoverCard from "@radix-ui/react-hover-card";
import Link from "next/link";
import type { PersonCard } from "@/lib/data";
import { CLASS_LABEL } from "@/lib/format";
import { Badge } from "./ui";

export function PersonName({ person, fallback }: { person?: PersonCard; fallback?: string }) {
  if (!person) return <span>{fallback ?? "Unknown"}</span>;
  return (
    <HoverCard.Root openDelay={150} closeDelay={80}>
      <HoverCard.Trigger asChild>
        <Link href={`/people/${person.person_id}/`} className="link font-medium" data-person={person.person_id}>
          {person.name}
        </Link>
      </HoverCard.Trigger>
      <HoverCard.Portal>
        <HoverCard.Content
          sideOffset={6}
          className="z-50 w-80 rounded-lg border border-border bg-card p-4 text-sm text-card-foreground shadow-lg"
          role="tooltip"
        >
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="font-semibold">{person.name}</span>
            <Badge tone={person.person_class === "mathematician" ? "high" : "neutral"}>
              {CLASS_LABEL[person.person_class] ?? person.person_class}
            </Badge>
            {person.coi && <Badge tone="low">conflict of interest</Badge>}
          </div>
          <div className="mb-2 text-xs text-muted-foreground">{person.affiliation}</div>
          <p className="leading-snug" data-testid="bio">
            {person.bio_50w}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs">
            <a href={person.evidence_url} target="_blank" rel="noreferrer" className="link">
              Evidence ↗
            </a>
            <span className="text-muted-foreground">
              {person.verified_by ? `verified by ${person.verified_by}` : "awaiting human verification"}
            </span>
          </div>
          <HoverCard.Arrow className="fill-border" />
        </HoverCard.Content>
      </HoverCard.Portal>
    </HoverCard.Root>
  );
}
