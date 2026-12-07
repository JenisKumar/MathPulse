"use client";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DivergingChart, MeanCIChart } from "@/components/charts";
import { DataTable } from "@/components/DataTable";
import { PersonName } from "@/components/PersonName";
import { Badge, Card, CardBody, CardHeader, Segmented, TierBadge } from "@/components/ui";
import type { PersonCard } from "@/lib/data";
import { CLASS_LABEL, EVENT_LABEL, SENTIMENT_COLORS, fmtCI, fmtMean, truncateWords } from "@/lib/format";
import type { R1CellT } from "@/lib/schema";

export type VoiceRow = {
  voice_id: string;
  person_id: string;
  speaker_name: string;
  person_class: string;
  is_mathematician: boolean;
  tier: string;
  score: number;
  sentiment: number;
  baseline_sentiment: number;
  event_tag: string;
  coi: boolean;
  stance_summary: string;
  source_id: string;
  source_title: string;
  date: string;
  first_claim: string;
  first_quote: string;
};

type Coi = "with" | "without";
type Ev = "all" | "openai_722" | "alpoge_riemann";
type Split = "binary" | "fine";

const col = createColumnHelper<VoiceRow>();

export function SentimentView({
  cells,
  voices,
  people,
}: {
  cells: R1CellT[];
  voices: VoiceRow[];
  people: Record<string, PersonCard>;
}) {
  const [coi, setCoi] = useState<Coi>("with");
  const [event, setEvent] = useState<Ev>("all");
  const [split, setSplit] = useState<Split>("binary");

  const groups =
    split === "binary"
      ? ["everyone", "mathematician", "other"]
      : ["class:mathematician", "class:adjacent_academic", "class:journalist", "class:industry", "class:other"];
  const label = (g: string) =>
    g === "everyone" ? "Everyone" : g === "other" ? "Other (non-mathematician)" : CLASS_LABEL[g.replace("class:", "")] ?? g;

  const sel = useMemo(() => cells.filter((c) => c.coi === coi && c.event === event), [cells, coi, event]);
  const get = (g: string, t: string) => sel.find((c) => c.group === g && c.tier === t);

  const meanItems = groups.flatMap((g) =>
    ["All", "High", "Medium", "Low"].map((t) => {
      const c = get(g, t);
      return {
        label: `${label(g)} · ${t === "All" ? "all tiers" : t}`,
        mean: c?.mean ?? null,
        lo: c?.ci_low ?? null,
        hi: c?.ci_high ?? null,
        n: c?.n ?? 0,
        color: g.includes("mathematician") ? "#2166ac" : g === "everyone" ? "#7b8794" : "#c47f3a",
      };
    }),
  ).filter((i) => i.n > 0);

  const distItems = groups.flatMap((g) =>
    ["All", "High", "Medium", "Low"].map((t) => {
      const c = get(g, t);
      return { label: `${label(g)} · ${t === "All" ? "all" : t}`, n: c?.n ?? 0, dist: c?.dist ?? {} };
    }),
  ).filter((i) => i.n > 0);

  const tableRows = voices.filter(
    (v) => (coi === "with" || !v.coi) && (event === "all" || v.event_tag === event || v.event_tag === "both"),
  );

  const columns = useMemo(
    () => [
      col.accessor("speaker_name", {
        header: "Person",
        cell: (c) => <PersonName person={people[c.row.original.person_id]} fallback={c.getValue()} />,
      }),
      col.accessor("person_class", {
        header: "Class",
        cell: (c) => (
          <Badge tone={c.row.original.is_mathematician ? "high" : "neutral"}>{CLASS_LABEL[c.getValue()] ?? c.getValue()}</Badge>
        ),
      }),
      col.accessor("tier", { header: "Tier", cell: (c) => <TierBadge tier={c.getValue()} /> }),
      col.accessor("score", { header: "Score" }),
      col.accessor("sentiment", {
        header: "Sentiment",
        cell: (c) => (
          <span
            className="inline-block min-w-8 rounded px-1.5 text-center font-semibold text-white"
            style={{ background: SENTIMENT_COLORS[String(c.getValue())] }}
          >
            {fmtMean(c.getValue(), 0)}
          </span>
        ),
      }),
      col.accessor("baseline_sentiment", {
        header: "VADER",
        cell: (c) => <span className="text-muted-foreground">{fmtMean(c.getValue(), 0)}</span>,
      }),
      col.accessor("stance_summary", {
        header: "Stance and evidence",
        cell: (c) => (
          <div className="max-w-xl">
            <div>{c.getValue()}</div>
            <Link href={`/claims/${c.row.original.first_claim}/`} className="link text-xs italic">
              “{truncateWords(c.row.original.first_quote, 22)}”
            </Link>
            {c.row.original.coi && (
              <Badge tone="low" className="ml-2">
                COI
              </Badge>
            )}
          </div>
        ),
      }),
      col.accessor("source_title", {
        header: "Source",
        cell: (c) => (
          <Link href={`/sources/${c.row.original.source_id}/`} className="link">
            {truncateWords(c.getValue(), 8)}
          </Link>
        ),
      }),
      col.accessor("date", { header: "Date" }),
    ],
    [people],
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardBody className="flex flex-wrap gap-x-8 gap-y-3">
          <Segmented<Split>
            label="Split"
            value={split}
            onChange={setSplit}
            options={[
              { value: "binary", label: "Mathematician vs other" },
              { value: "fine", label: "Fine classes" },
            ]}
          />
          <Segmented<Coi>
            label="Conflict of interest"
            value={coi}
            onChange={setCoi}
            options={[
              { value: "with", label: "Include" },
              { value: "without", label: "Exclude" },
            ]}
          />
          <Segmented<Ev>
            label="Event"
            value={event}
            onChange={setEvent}
            options={(["all", "openai_722", "alpoge_riemann"] as Ev[]).map((e) => ({ value: e, label: EVENT_LABEL[e] }))}
          />
        </CardBody>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Distribution by class × tier" subtitle="Share of voices at each sentiment level (diverging)." />
          <CardBody>
            <DivergingChart items={distItems} ariaLabel="Sentiment distribution by class and tier" />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Mean sentiment with 90% CI" subtitle="Bootstrap, 2,000 resamples, fixed seed." />
          <CardBody>
            <MeanCIChart items={meanItems} ariaLabel="Mean sentiment by class and tier" />
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="R1 table" subtitle="n, mean, 90% CI and distribution (−2 … +2) for each class × tier cell." />
        <CardBody className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left">
              <tr>
                <th className="px-3 py-2">Class</th>
                <th className="px-3 py-2">Tier</th>
                <th className="px-3 py-2 text-right">n</th>
                <th className="px-3 py-2 text-right">Mean</th>
                <th className="px-3 py-2">90% CI</th>
                <th className="px-3 py-2">−2 / −1 / 0 / +1 / +2</th>
              </tr>
            </thead>
            <tbody>
              {groups.flatMap((g) =>
                ["All", "High", "Medium", "Low"].map((t) => {
                  const c = get(g, t);
                  if (!c) return null;
                  return (
                    <tr key={g + t} className="border-t border-border">
                      <td className="px-3 py-1.5 font-medium">{label(g)}</td>
                      <td className="px-3 py-1.5">{t === "All" ? "All tiers" : <TierBadge tier={t} />}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{c.n}</td>
                      <td className="px-3 py-1.5 text-right font-semibold tabular-nums">{fmtMean(c.mean)}</td>
                      <td className="px-3 py-1.5 tabular-nums">{c.n ? fmtCI(c.ci_low, c.ci_high) : "—"}</td>
                      <td className="px-3 py-1.5 tabular-nums">{["-2", "-1", "0", "1", "2"].map((k) => c.dist[k] ?? 0).join(" / ")}</td>
                    </tr>
                  );
                }),
              )}
            </tbody>
          </table>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Voices"
          subtitle="Every row links to a verified verbatim quote; hover a name for a 50-word bio. VADER is the general-purpose baseline."
        />
        <CardBody>
          <DataTable data={tableRows} columns={columns} csvName="mathpulse_voices.csv" searchPlaceholder="Search people, stances, sources…" />
        </CardBody>
      </Card>
    </div>
  );
}
