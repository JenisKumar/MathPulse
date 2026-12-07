import { Card, CardBody, CardHeader, PageTitle } from "@/components/ui";
import { bundle } from "@/lib/data";
import { humanize } from "@/lib/format";
import { RegisterTables, type RegisterRow } from "./RegisterTables";

type M = { n?: number; status?: string; raw_agreement?: number; raw_agreement_3class?: number; kappa_3class?: number | null; kappa_quadratic_5pt?: number | null };

function fmt(v: number | null | undefined) {
  return v === null || v === undefined ? "—" : v.toFixed(2);
}

export default function RegisterPage() {
  const b = bundle();
  const register: RegisterRow[] = b.sources.map((s) => ({
    source_id: s.source_id,
    title: s.title,
    author: s.author_name,
    public_affiliation: s.author_affiliation,
    url: s.url,
    date: s.date,
    credibility_tier: s.source_tier,
    source_type: s.source_type,
    platform: s.platform,
    paywalled: s.paywalled,
    event: s.event_tags.join(";"),
    verified_voices: s.voice_ids.length,
  }));
  const ag = b.agreement;
  const rows: [string, M | undefined][] = [
    ["Annotator 1 vs annotator 2", ag.human_vs_human as M],
    ["LLM vs reconciled gold", ag.llm_vs_gold as M],
    ["VADER baseline vs gold", ag.vader_vs_gold as M],
    ["LLM vs VADER (all voices, no labels needed)", ag.llm_vs_vader_all as M],
  ];
  type F1 = { micro_f1?: number; n_voices?: number; status?: string } | undefined;
  const claimsAg = ag.claims_llm_vs_gold as F1;
  const claimsHH = ag.claims_human_human as F1;
  const ann = (ag.annotators ?? {}) as { annotator_1?: string; annotator_2?: string };
  const pts = b.rubric.points;
  return (
    <div className="space-y-6">
      <PageTitle title="Register, rubric and agreement">
        The source register was built before analysis. Rejected sources are listed with reasons; paywalled items were used
        through their public abstract only and are listed as sources to explore in full.
      </PageTitle>
      <RegisterTables register={register} rejected={b.rejected} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card id="rubric">
          <CardHeader title="Credibility rubric (per voice)" subtitle="Deterministic; never an LLM opinion. See RUBRIC.md." />
          <CardBody>
            <table className="w-full text-sm">
              <tbody>
                {[
                  ["Verified mathematician", pts.mathematician],
                  ["Verified adjacent academic", pts.adjacent_academic],
                  ["Identifiable (name + affiliation)", pts.identifiable],
                  ["Editorial venue", pts.editorial],
                  ["First-hand (read the work)", pts.firsthand],
                  ["Domain match (claim level)", pts.domain_match],
                  ["Hearsay only", pts.hearsay],
                  ["Conflict of interest", "0, flagged; R1 shown with and without"],
                ].map(([k, v]) => (
                  <tr key={String(k)} className="border-t border-border">
                    <td className="py-1.5">{k}</td>
                    <td className="py-1.5 text-right font-semibold tabular-nums">
                      {typeof v === "number" && v > 0 ? `+${v}` : v}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-sm">
              Tiers: <b>High</b> ≥ {b.rubric.tiers.high}, <b>Medium</b> {b.rubric.tiers.medium}–{b.rubric.tiers.high - 1},{" "}
              <b>Low</b> ≤ {b.rubric.tiers.medium - 1}. Primary sources form a separate tier excluded from sentiment.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Source tier:{" "}
              {Object.entries(b.rubric.source_tier)
                .map(([k, v]) => `${k} → ${v}`)
                .join(" · ")}
            </p>
          </CardBody>
        </Card>

        <Card id="agreement">
          <CardHeader
            title="Agreement on the gold sample"
            subtitle={`Gold sample: ${ag.gold_sample_size ?? 0} voices (${ag.gold_mathematicians ?? 0} mathematicians), ${ag.gold_labelled ?? 0} labelled. Fixed seed; annotators blind to LLM labels.${ann.annotator_1 ? ` Annotator 1: ${ann.annotator_1}. Annotator 2: ${ann.annotator_2 || "none"}.` : ""}`}
          />
          <CardBody className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-1">Comparison</th>
                  <th className="py-1 text-right">n</th>
                  <th className="py-1 text-right">Raw (5-pt)</th>
                  <th className="py-1 text-right">Raw (3-cl)</th>
                  <th className="py-1 text-right">κ 3-class</th>
                  <th className="py-1 text-right">QWK 5-pt</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([k, m]) => (
                  <tr key={k} className="border-t border-border">
                    <td className="py-1.5">{k}</td>
                    {m?.status === "ok" ? (
                      <>
                        <td className="py-1.5 text-right tabular-nums">{m.n}</td>
                        <td className="py-1.5 text-right tabular-nums">{fmt(m.raw_agreement)}</td>
                        <td className="py-1.5 text-right tabular-nums">{fmt(m.raw_agreement_3class)}</td>
                        <td className="py-1.5 text-right tabular-nums">{fmt(m.kappa_3class)}</td>
                        <td className="py-1.5 text-right tabular-nums">{fmt(m.kappa_quadratic_5pt)}</td>
                      </>
                    ) : (
                      <td colSpan={5} className="py-1.5 text-right text-muted-foreground">
                        pending human labels (data/gold/sentiment_gold.csv)
                      </td>
                    )}
                  </tr>
                ))}
                {(
                  [
                    ["Claim tags micro-F1, annotator 1 vs 2", claimsHH],
                    ["Claim tags micro-F1, LLM vs gold (area, activity, impact)", claimsAg],
                  ] as [string, F1][]
                ).map(([k, f]) => (
                  <tr key={k} className="border-t border-border">
                    <td className="py-1.5">{k}</td>
                    <td colSpan={5} className="py-1.5 text-right tabular-nums">
                      {f?.micro_f1 !== undefined
                        ? `${fmt(f.micro_f1)} on ${f.n_voices} voices`
                        : "pending human labels (data/gold/claims_gold.csv)"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(ag.gold_labelled ?? 0) === 0 && (
              <p className="mt-3 text-sm">
                Label the blind sample on the{" "}
                <a className="font-medium text-accent underline" href="/annotate/">
                  Hand check
                </a>{" "}
                page, then run <code className="rounded bg-muted px-1">python -m src.import_review</code>.
              </p>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Pipeline stage log" subtitle="Counts in, out and dropped for every stage of the last run." />
        <CardBody className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="py-1">Stage</th>
                <th className="py-1 text-right">In</th>
                <th className="py-1 text-right">Out</th>
                <th className="py-1 text-right">Dropped</th>
                <th className="py-1 pl-4">Details</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(b.stage_log).map(([k, v]) => {
                const { stage, in: i, out, dropped, ...rest } = v as Record<string, unknown>;
                return (
                  <tr key={k} className="border-t border-border align-top">
                    <td className="py-1.5 font-medium">{humanize(String(stage ?? k))}</td>
                    <td className="py-1.5 text-right tabular-nums">{String(i)}</td>
                    <td className="py-1.5 text-right tabular-nums">{String(out)}</td>
                    <td className="py-1.5 text-right tabular-nums">{String(dropped)}</td>
                    <td className="py-1.5 pl-4 font-mono text-xs text-muted-foreground">{JSON.stringify(rest)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}
