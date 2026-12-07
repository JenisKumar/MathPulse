import Link from "next/link";
import { notFound } from "next/navigation";
import { ClaimCard } from "@/components/ClaimCard";
import { Badge, Card, CardBody, CardHeader, PageTitle, TierBadge } from "@/components/ui";
import { bundle, lookups } from "@/lib/data";
import { CLASS_LABEL, fmtMean, humanize } from "@/lib/format";

export const dynamicParams = false;
export function generateStaticParams() {
  return bundle().people.map((p) => ({ id: p.person_id }));
}

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { people, sources, voices, claims } = lookups();
  const p = people.get(id);
  if (!p) notFound();
  return (
    <div className="space-y-6">
      <PageTitle title={p.name}>
        <span className="flex flex-wrap items-center gap-2 text-sm">
          <Badge tone={p.is_mathematician ? "high" : "neutral"}>{CLASS_LABEL[p.person_class]}</Badge>
          <span>{p.affiliation}</span>
          {p.coi && <Badge tone="low">conflict of interest</Badge>}
          {p.math_areas.map((a) => (
            <Badge key={a}>{humanize(a)}</Badge>
          ))}
        </span>
      </PageTitle>
      <Card>
        <CardHeader title="Bio (≈50 words)" />
        <CardBody className="space-y-2 text-sm">
          <p>{p.bio_50w}</p>
          <p>
            Evidence:{" "}
            <a href={p.evidence_url} className="link break-all" target="_blank" rel="noreferrer">
              {p.evidence_url}
            </a>
          </p>
          <p className="text-muted-foreground">
            Suggested by {p.suggested_by || "—"} ·{" "}
            {p.verified_by ? `verified by ${p.verified_by}` : "awaiting human verification"}
          </p>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={`Sources (${p.source_ids.length})`} />
        <CardBody>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {p.source_ids.map((sid) => {
              const s = sources.get(sid)!;
              return (
                <li key={sid}>
                  <Link className="link" href={`/sources/${sid}/`}>
                    {s.title}
                  </Link>{" "}
                  <span className="text-muted-foreground">
                    ({s.date}, {s.platform})
                  </span>
                </li>
              );
            })}
          </ul>
        </CardBody>
      </Card>
      {p.voice_ids.map((vid) => {
        const v = voices.get(vid)!;
        return (
          <Card key={vid}>
            <CardHeader
              title={sources.get(v.source_id)!.title}
              subtitle={`${v.mode} · sentiment ${fmtMean(v.sentiment, 0)} · ${v.stance_summary}`}
              right={<TierBadge tier={v.tier} />}
            />
            <CardBody className="space-y-3">
              {v.claim_ids.map((cid) => (
                <ClaimCard key={cid} claim={claims.get(cid)!} showSource={false} />
              ))}
            </CardBody>
          </Card>
        );
      })}
    </div>
  );
}
