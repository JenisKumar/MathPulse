import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { PersonName } from "@/components/PersonName";
import { Badge, Card, CardBody, CardHeader, PageTitle, TierBadge } from "@/components/ui";
import { bundle, lookups, personCard } from "@/lib/data";
import { CLASS_LABEL, EVENT_LABEL, SENTIMENT_LABELS, fmtMean, humanize } from "@/lib/format";

export const dynamicParams = false;
export function generateStaticParams() {
  return bundle().claims.map((c) => ({ id: c.claim_id }));
}

export default async function ClaimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { claims, voices, people, sources } = lookups();
  const c = claims.get(id);
  if (!c) notFound();
  const v = voices.get(c.voice_id)!;
  const p = people.get(c.person_id)!;
  const s = sources.get(c.source_id)!;
  const rows: [string, ReactNode][] = [
    ["Quote check", <Badge key="q" tone={c.quote_check === "exact" ? "high" : "medium"}>{c.quote_check}</Badge>],
    ["Character offsets", `${c.char_start}–${c.char_end} in the normalised source text`],
    ["Area / activity", `${humanize(c.area)} / ${humanize(c.activity)}`],
    ["Impact", c.impact ? `${humanize(c.impact)}${c.impact_source === "review" ? " (second-pass review by Claude Code)" : ""}` : "not stated"],
    ["Explicitness", c.explicitness],
    ["Domain match", c.domain_match ? "yes (+1): claim is in the speaker's own area" : "no"],
    ["Claim score / tier", <span key="t">{c.claim_score} <TierBadge tier={c.claim_tier} /></span>],
  ];
  return (
    <div className="space-y-6">
      <PageTitle title={`Claim ${c.claim_id}`} />
      <Card>
        <CardBody>
          <blockquote className="quote text-lg">“{c.quote}”</blockquote>
          <div className="mt-3 text-sm">
            — <PersonName person={personCard(p)} />, {CLASS_LABEL[p.person_class]}, in{" "}
            <Link className="link" href={`/sources/${s.source_id}/`}>
              {s.title}
            </Link>{" "}
            ({s.date}) ·{" "}
            <a className="link" href={s.url} target="_blank" rel="noreferrer">
              original ↗
            </a>
          </div>
        </CardBody>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Claim" />
          <CardBody>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {rows.map(([k, val]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd>{val}</dd>
                </div>
              ))}
            </dl>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Voice" subtitle={`${v.voice_id} · ${v.mode} · ${EVENT_LABEL[v.event_tag] ?? v.event_tag}`} />
          <CardBody className="space-y-2 text-sm">
            <p>{v.stance_summary}</p>
            <p>
              Sentiment <b>{fmtMean(v.sentiment, 0)}</b> ({SENTIMENT_LABELS[String(v.sentiment)]}) about{" "}
              <i>{v.sentiment_target}</i>. VADER baseline: {fmtMean(v.baseline_sentiment, 0)}.
            </p>
            <p>
              Credibility score <b>{v.score}</b> <TierBadge tier={v.tier} /> ={" "}
              {Object.entries(v.score_breakdown)
                .map(([k, n]) => `${humanize(k)} ${n > 0 ? "+" : ""}${n}`)
                .join(", ") || "no points"}
              {v.coi && (
                <Badge tone="low" className="ml-2">
                  conflict of interest
                </Badge>
              )}
            </p>
            <p>
              Firsthand: {v.firsthand ? "yes" : "no"} · Hearsay: {v.hearsay ? "yes" : "no"}
            </p>
            {v.claim_ids.length > 1 && (
              <p>
                Other quotes from this voice:{" "}
                {v.claim_ids
                  .filter((x) => x !== c.claim_id)
                  .map((x) => (
                    <Link key={x} href={`/claims/${x}/`} className="link mr-2">
                      {x}
                    </Link>
                  ))}
              </p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
