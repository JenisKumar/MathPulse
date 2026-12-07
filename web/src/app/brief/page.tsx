import Link from "next/link";
import { ClaimCard } from "@/components/ClaimCard";
import { Card, CardBody, CardHeader, PageTitle } from "@/components/ui";
import { bundle, lookups } from "@/lib/data";

const AUDIENCES: [string, string, string][] = [
  ["funder", "Research funder", "Impacted cells are candidate investment areas; contested cells call for verification research."],
  ["department", "Mathematics department", "Effects on refereeing, verification, publishing, teaching and training."],
  ["edtech", "Ed-tech company", "The mathematics-education area and the teaching activity."],
];

export default function BriefPage() {
  const b = bundle();
  const { claims } = lookups();
  return (
    <div className="space-y-6">
      <PageTitle title="Decision brief">
        Rule-generated from R1 and R2 (src/s7_aggregate.py) for human editing. Each bullet links to the strongest verified
        quote behind it. &quot;Thin evidence&quot; means fewer than two High-tier sources.
      </PageTitle>
      {AUDIENCES.map(([key, title, sub]) => (
        <Card key={key}>
          <CardHeader title={title} subtitle={sub} />
          <CardBody>
            {(b.brief[key] ?? []).length === 0 && <p className="text-muted-foreground">No decided cells for this audience yet.</p>}
            <ul className="space-y-4">
              {(b.brief[key] ?? []).map((bl, i) => (
                <li key={i}>
                  <p className="font-medium">
                    {bl.text}{" "}
                    {bl.keys.map((k) => {
                      const [level, kk] = k.split(":");
                      return level === "area" ? (
                        <Link key={k} href={`/areas/${kk}/`} className="link text-sm">
                          (open area)
                        </Link>
                      ) : null;
                    })}
                  </p>
                  {bl.evidence_claim_ids.map((cid) =>
                    claims.get(cid) ? (
                      <div key={cid} className="mt-2">
                        <ClaimCard claim={claims.get(cid)!} />
                      </div>
                    ) : null,
                  )}
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
