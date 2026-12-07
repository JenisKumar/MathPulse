import Link from "next/link";
import { MeanCIChart } from "@/components/charts";
import { Card, CardBody, CardHeader, PageTitle, Stat, StatusBadge } from "@/components/ui";
import { bundle } from "@/lib/data";
import { fmtMean, humanize } from "@/lib/format";

export default function Overview() {
  const b = bundle();
  const h = b.r1_headline.with;
  const hNoCoi = b.r1_headline.without;
  const items = [
    { label: "Everyone (unweighted)", s: h.everyone_unweighted, color: "#9aa5b1" },
    { label: "Everyone (reach-weighted)", s: h.everyone_reach_weighted, color: "#7b8794" },
    { label: "High-tier mathematicians", s: h.high_tier_mathematicians, color: "#2166ac" },
  ].map(({ label, s, color }) => ({ label, mean: s.mean, lo: s.ci?.[0] ?? null, hi: s.ci?.[1] ?? null, n: s.n, color }));
  const r2 = b.r2.filter((r) => r.level !== "area_activity" && r.status !== "insufficient");
  const ag = b.agreement;
  const steps = [
    ["Curate", `${b.stats.sources} public sources, ${b.stats.rejected} rejected with reasons`],
    ["Attribute", `${b.stats.people} people/organisations with evidence links and 50-word bios`],
    ["Read", `LLM extracts voices + quotes; ${b.stats.quotes_exact + b.stats.quotes_near} verified verbatim, ${b.stats.quotes_failed} dropped`],
    ["Weigh", "Deterministic credibility rubric → High / Medium / Low tier per voice"],
    ["Decide", "R1 sentiment by class × tier, R2 impact map, decision brief"],
  ];

  return (
    <div className="space-y-8">
      <PageTitle title="Do the credible voices say the same thing as the loud ones?">
        Commentary on OpenAI&apos;s 06-Oct-2026 release of 722 AI-generated manuscripts and Levent Alpöge&apos;s 20-Nov-2026
        claimed (G)RH proof. Every number traces back to a verbatim quote, a source and an identified person.
      </PageTitle>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Stat label="Sources" value={b.stats.sources} hint={`${b.stats.paywalled} paywalled (abstract only)`} />
        <Stat label="Voices" value={b.stats.voices_non_primary} hint="excl. primary sources" />
        <Stat label="Mathematician voices" value={b.stats.mathematician_voices} />
        <Stat label="High-tier voices" value={b.stats.high_tier_voices} />
        <Stat label="Verified quotes" value={b.stats.claims} hint={`${b.stats.impact_claims} tag an impact`} />
        <Stat label="Rejected sources" value={b.stats.rejected} hint="with reasons" />
      </div>

      <Card>
        <CardHeader
          title="Loud vs credible (R1 headline)"
          subtitle="Mean sentiment on −2 (dismissive/alarmed) … +2 (enthusiastic), with 90% bootstrap confidence intervals."
          right={
            <Link href="/sentiment/" className="link text-sm">
              Drill down →
            </Link>
          }
        />
        <CardBody>
          <MeanCIChart items={items} ariaLabel="Headline sentiment comparison" />
          <p className="mt-3 text-sm text-muted-foreground">
            Without conflict-of-interest voices: everyone {fmtMean(hNoCoi.everyone_unweighted.mean)} (n=
            {hNoCoi.everyone_unweighted.n}), High-tier mathematicians {fmtMean(hNoCoi.high_tier_mathematicians.mean)} (n=
            {hNoCoi.high_tier_mathematicians.n}). Non-mathematicians, all tiers: {fmtMean(h.other_all_tiers.mean)} (n=
            {h.other_all_tiers.n}).
          </p>
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Where credible voices see impact (R2)"
            subtitle="Areas and activities with a decided status; counts are distinct High-tier sources."
            right={
              <Link href="/impact/" className="link text-sm">
                Full map →
              </Link>
            }
          />
          <CardBody>
            <ul className="divide-y divide-border">
              {r2.map((r) => (
                <li key={r.level + r.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    <span className="text-xs uppercase text-muted-foreground">{r.level}</span> {humanize(r.key)}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="tabular-nums text-muted-foreground">
                      {r.high_impacted_sources}↑ {r.high_not_impacted_sources}↓
                    </span>
                    <StatusBadge status={r.status} thin={r.thin_evidence} />
                  </span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Method" subtitle="Humans decide who; the LLM only reads what." />
          <CardBody>
            <ol className="space-y-3">
              {steps.map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <div>
                    <div className="font-semibold">{t}</div>
                    <div className="text-sm text-muted-foreground">{d}</div>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm text-muted-foreground">
              Agreement sample: {ag.gold_labelled ?? 0} of {ag.gold_sample_size ?? 0} voices labelled (by blind AI annotators; see the Register page).{" "}
              <Link className="link" href="/register/#agreement">
                Agreement table →
              </Link>
            </p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
