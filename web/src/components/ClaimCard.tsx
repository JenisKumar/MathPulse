import Link from "next/link";
import { lookups, personCard } from "@/lib/data";
import { humanize } from "@/lib/format";
import type { ClaimT } from "@/lib/schema";
import { PersonName } from "./PersonName";
import { Badge, TierBadge } from "./ui";

/** Server component: a verified quote with its full trace (quote -> voice -> person -> source). */
export function ClaimCard({ claim, showSource = true }: { claim: ClaimT; showSource?: boolean }) {
  const { people, sources } = lookups();
  const p = people.get(claim.person_id);
  const s = sources.get(claim.source_id);
  return (
    <div className="rounded-md border border-border p-3">
      <blockquote className="quote">
        <Link href={`/claims/${claim.claim_id}/`} className="hover:underline">
          “{claim.quote}”
        </Link>
      </blockquote>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <PersonName person={p ? personCard(p) : undefined} />
        <TierBadge tier={claim.claim_tier} />
        {claim.impact && (
          <Badge tone={claim.impact === "impacted" ? "high" : "blue"}>
            {claim.impact === "impacted" ? "impacted" : "not impacted"}
          </Badge>
        )}
        {claim.area && <Badge>{humanize(claim.area)}</Badge>}
        {claim.activity && <Badge>{humanize(claim.activity)}</Badge>}
        {claim.domain_match && <Badge tone="high">own area</Badge>}
        {showSource && s && (
          <Link href={`/sources/${s.source_id}/`} className="link">
            {s.title} ({s.date})
          </Link>
        )}
      </div>
    </div>
  );
}
