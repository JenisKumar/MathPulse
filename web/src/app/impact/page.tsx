import { ImpactHeatmap } from "@/components/charts";
import { ImpactTable } from "@/components/ImpactTable";
import { Card, CardBody, CardHeader, PageTitle } from "@/components/ui";
import { bundle } from "@/lib/data";

export default function ImpactPage() {
  const b = bundle();
  const tax = b.config.taxonomy as { areas: string[]; activities: string[] };
  const k = (b.config.r2 as { min_high_sources: number }).min_high_sources;
  const cells = b.r2
    .filter((r) => r.level === "area_activity")
    .map((r) => ({
      area: r.area!,
      activity: r.activity!,
      status: r.status,
      high: r.high_impacted_sources + r.high_not_impacted_sources,
      n: r.n_claims,
    }));
  return (
    <div className="space-y-6">
      <PageTitle title="R2 · Areas and activities: impacted, not impacted, contested">
        Status uses only High-tier claims, counted as distinct sources: <b>impacted</b> if ≥{k} say impacted and none say
        not; <b>not impacted</b> the reverse; <b>contested</b> if ≥1 High source on each side; otherwise{" "}
        <b>insufficient</b>. Medium-tier counts are shown greyed for context. Each row links to its strongest quote
        (highest claim score, then explicitness, then recency).
      </PageTitle>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Per area (MSC 2020 groups)" />
          <CardBody className="p-0">
            <ImpactTable rows={b.r2.filter((r) => r.level === "area")} linkAreas />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Per activity" />
          <CardBody className="p-0">
            <ImpactTable rows={b.r2.filter((r) => r.level === "activity")} />
          </CardBody>
        </Card>
      </div>
      <Card>
        <CardHeader
          title="Drill-down: area × activity"
          subtitle="Cell label = High-tier sources / tagged claims. With ~90 voices most cells are thin; click a row to open the area."
        />
        <CardBody>
          <ImpactHeatmap cells={cells} areas={tax.areas} activities={tax.activities} />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Area × activity rows with any evidence" />
        <CardBody className="p-0">
          <ImpactTable rows={b.r2.filter((r) => r.level === "area_activity")} linkAreas />
        </CardBody>
      </Card>
    </div>
  );
}
