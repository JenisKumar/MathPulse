import Link from "next/link";
import { notFound } from "next/navigation";
import { ClaimCard } from "@/components/ClaimCard";
import { PersonName } from "@/components/PersonName";
import { Badge, Card, CardBody, CardHeader, PageTitle, TierBadge } from "@/components/ui";
import { bundle, lookups, personCard } from "@/lib/data";
import { EVENT_LABEL, fmtMean } from "@/lib/format";

export const dynamicParams = false;
export function generateStaticParams() {
  return bundle().sources.map((s) => ({ id: s.source_id }));
}

export default async function SourcePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { sources, voices, people, claims } = lookups();
  const s = sources.get(id);
  if (!s) notFound();
  const author = people.get(s.author_person_id);
  const vs = s.voice_ids.map((v) => voices.get(v)!);
  return (
    <div className="space-y-6">
      <PageTitle title={s.title}>
        <span className="flex flex-wrap items-center gap-2 text-sm">
          <span>{s.date}</span>·<span>{s.platform}</span>·<span>{s.source_type}</span>·
          <Badge tone={s.source_type === "social" ? "low" : s.source_type === "reporting" ? "medium" : "high"}>
            source tier: {s.source_tier}
          </Badge>
          {s.paywalled && <Badge tone="medium">paywalled: public abstract only</Badge>}
          {s.editorial && <Badge>editorial venue</Badge>}
          {s.event_tags.map((e) => (
            <Badge key={e} tone="blue">
              {EVENT_LABEL[e] ?? e}
            </Badge>
          ))}
        </span>
      </PageTitle>
      <Card>
        <CardBody className="space-y-1 text-sm">
          <div>
            Author:{" "}
            {author ? <PersonName person={personCard(author)} /> : <span>{s.author_name}</span>} · {s.author_affiliation}
          </div>
          <div>
            URL:{" "}
            <a href={s.url} className="link break-all" target="_blank" rel="noreferrer">
              {s.url}
            </a>
          </div>
          <div>
            Text origin: {s.text_origin}
            {s.reach !== null && <> · reach ≈ {s.reach.toLocaleString()}</>}
            {s.text_sha256 && <> · sha256 {s.text_sha256.slice(0, 12)}…</>}
          </div>
          {s.notes && <div className="text-muted-foreground">Curator notes: {s.notes}</div>}
        </CardBody>
      </Card>
      {vs.length === 0 && <p className="text-muted-foreground">No verified voices were extracted from this source.</p>}
      {vs.map((v) => (
        <Card key={v.voice_id}>
          <CardHeader
            title={<PersonName person={personCard(people.get(v.person_id)!)} />}
            subtitle={`${v.mode} · sentiment ${fmtMean(v.sentiment, 0)} · ${v.stance_summary}`}
            right={
              <span className="flex items-center gap-2">
                <TierBadge tier={v.tier} /> <span className="text-sm tabular-nums">score {v.score}</span>
              </span>
            }
          />
          <CardBody className="space-y-3">
            {v.claim_ids.map((cid) => (
              <ClaimCard key={cid} claim={claims.get(cid)!} showSource={false} />
            ))}
          </CardBody>
        </Card>
      ))}
      <Link href="/explore/" className="link text-sm">
        ← All sources and people
      </Link>
    </div>
  );
}
