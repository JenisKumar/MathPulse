import { notFound } from "next/navigation";
import { ClaimCard } from "@/components/ClaimCard";
import { ImpactTable } from "@/components/ImpactTable";
import { Card, CardBody, CardHeader, PageTitle, StatusBadge } from "@/components/ui";
import { bundle } from "@/lib/data";
import { humanize } from "@/lib/format";

export const dynamicParams = false;
export function generateStaticParams() {
  return (bundle().config.taxonomy as { areas: string[] }).areas.map((area) => ({ area }));
}

export default async function AreaPage({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  const b = bundle();
  const row = b.r2.find((r) => r.level === "area" && r.key === area);
  if (!row) notFound();
  const claims = b.claims.filter((c) => c.area === area).sort((a, z) => z.claim_score - a.claim_score);
  const groups: [string, typeof claims][] = [
    ["Says impacted", claims.filter((c) => c.impact === "impacted")],
    ["Says not impacted", claims.filter((c) => c.impact === "not_impacted")],
    ["Mentions the area without an impact judgement", claims.filter((c) => !c.impact)],
  ];
  return (
    <div className="space-y-6">
      <PageTitle title={humanize(area)}>
        <span className="inline-flex items-center gap-2">
          Status: <StatusBadge status={row.status} thin={row.thin_evidence} /> · {row.high_impacted_sources} High-tier sources
          say impacted, {row.high_not_impacted_sources} say not.
        </span>
      </PageTitle>
      <Card>
        <CardHeader title="By activity within this area" />
        <CardBody className="p-0">
          <ImpactTable rows={b.r2.filter((r) => r.level === "area_activity" && r.area === area)} />
        </CardBody>
      </Card>
      {groups.map(([title, cs]) =>
        cs.length ? (
          <Card key={title}>
            <CardHeader title={`${title} (${cs.length})`} subtitle="Sorted by claim score" />
            <CardBody className="space-y-3">
              {cs.map((c) => (
                <ClaimCard key={c.claim_id} claim={c} />
              ))}
            </CardBody>
          </Card>
        ) : null,
      )}
    </div>
  );
}
