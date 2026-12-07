import Link from "next/link";
import { lookups, personCard } from "@/lib/data";
import { humanize, truncateWords } from "@/lib/format";
import type { R2RowT } from "@/lib/schema";
import { PersonName } from "./PersonName";
import { StatusBadge, TierBadge } from "./ui";

/** Server component: one R2 table (per area, per activity, or matrix rows). */
export function ImpactTable({ rows, linkAreas = false }: { rows: R2RowT[]; linkAreas?: boolean }) {
  const { claims, people } = lookups();
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-muted/60 text-left">
          <tr>
            <th className="px-3 py-2">Tag</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2 text-right" title="Distinct High-tier sources saying impacted / not impacted">
              High sources ↑ / ↓
            </th>
            <th className="px-3 py-2 text-right text-muted-foreground" title="Medium-tier sources (not counted in the status)">
              Medium ↑ / ↓
            </th>
            <th className="px-3 py-2">Strongest quote</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const c = r.strongest_claim_id ? claims.get(r.strongest_claim_id) : undefined;
            const p = c ? people.get(c.person_id) : undefined;
            return (
              <tr key={r.level + r.key} className="border-t border-border align-top" data-row={r.key}>
                <td className="px-3 py-2 font-medium">
                  {linkAreas && r.area ? (
                    <Link href={`/areas/${r.area}/`} className="link">
                      {humanize(r.key)}
                    </Link>
                  ) : (
                    humanize(r.key)
                  )}
                  <div className="text-xs text-muted-foreground">{r.n_claims} tagged claims</div>
                </td>
                <td className="px-3 py-2">
                  <StatusBadge status={r.status} thin={r.thin_evidence} />
                </td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">
                  {r.high_impacted_sources} / {r.high_not_impacted_sources}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                  {r.medium_impacted_sources} / {r.medium_not_impacted_sources}
                </td>
                <td className="max-w-xl px-3 py-2">
                  {c ? (
                    <div>
                      <Link href={`/claims/${c.claim_id}/`} className="link italic">
                        “{truncateWords(c.quote, 30)}”
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <PersonName person={p ? personCard(p) : undefined} />
                        <TierBadge tier={c.claim_tier} />
                        <span>{c.impact === "impacted" ? "says impacted" : "says not impacted"}</span>
                      </div>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">No tagged claim</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
