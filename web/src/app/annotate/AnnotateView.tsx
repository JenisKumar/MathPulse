"use client";
/** Blind annotation UI. Labels live in localStorage; "Download CSV" exports them for src/import_review.py. */
import { useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, CardBody, CardHeader, Segmented } from "@/components/ui";
import { humanize, toCSV } from "@/lib/format";

type Task = {
  voice_id: string;
  speaker_name: string;
  source_id: string;
  source_title: string;
  source_url: string;
  date: string;
  quotes: string[];
};
type Person = {
  person_id: string;
  name: string;
  affiliation: string;
  person_class: string;
  math_areas: string;
  coi: string;
  evidence_url: string;
  verified_by: string;
};
export type Tasks = {
  sentiment: Task[];
  claims: Task[];
  people: Person[];
  taxonomy: { areas: string[]; activities: string[]; person_classes: string[] };
};
type Triple = { area: string; activity: string; impact: string };
type State = {
  annotator: string;
  sentiment: Record<string, { label?: number; note?: string }>;
  claims: Record<string, { none?: boolean; triples: Triple[] }>;
  people: Record<string, { decision?: "confirm" | "change"; person_class?: string; note?: string }>;
};

const KEY = "mathpulse-annotate-v1";
const EMPTY: State = { annotator: "", sentiment: {}, claims: {}, people: {} };
const SCALE = [
  { v: -2, l: "−2 dismissive / alarmed" },
  { v: -1, l: "−1 sceptical" },
  { v: 0, l: "0 neutral" },
  { v: 1, l: "+1 positive with caveats" },
  { v: 2, l: "+2 enthusiastic" },
];
const sel =
  "rounded-md border border-border bg-background px-2 py-1 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";

function Quotes({ t }: { t: Task }) {
  return (
    <div className="space-y-2">
      <div className="text-sm">
        <span className="font-semibold">{t.speaker_name}</span>{" "}
        <span className="text-muted-foreground">
          in{" "}
          <a className="underline" href={t.source_url} target="_blank" rel="noreferrer">
            {t.source_title}
          </a>{" "}
          ({t.date})
        </span>
      </div>
      {t.quotes.map((q, i) => (
        <blockquote key={i} className="border-l-2 border-accent pl-3 text-sm italic">
          “{q}”
        </blockquote>
      ))}
    </div>
  );
}

export function AnnotateView({ tasks }: { tasks: Tasks }) {
  const [s, setS] = useState<State>(EMPTY);
  const [tab, setTab] = useState<"sentiment" | "claims" | "people">("sentiment");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setS({ ...EMPTY, ...JSON.parse(raw) });
    } catch {
      /* ignore corrupt storage */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(s));
  }, [s, loaded]);

  const done = useMemo(
    () => ({
      sentiment: tasks.sentiment.filter((t) => s.sentiment[t.voice_id]?.label !== undefined).length,
      claims: tasks.claims.filter((t) => s.claims[t.voice_id]?.none || (s.claims[t.voice_id]?.triples ?? []).some((x) => x.impact)).length,
      people: tasks.people.filter((p) => s.people[p.person_id]?.decision).length,
    }),
    [s, tasks],
  );

  const rows = () => {
    const a = s.annotator.trim();
    const out: Record<string, string>[] = [];
    const base = { kind: "", annotator: a, id: "", label: "", area: "", activity: "", impact: "", person_class: "", note: "" };
    for (const t of tasks.sentiment) {
      const x = s.sentiment[t.voice_id];
      if (x?.label !== undefined) out.push({ ...base, kind: "sentiment", id: t.voice_id, label: String(x.label), note: x.note ?? "" });
    }
    for (const t of tasks.claims) {
      const x = s.claims[t.voice_id];
      if (x?.none) out.push({ ...base, kind: "claims", id: t.voice_id, impact: "none" });
      else
        for (const tr of x?.triples ?? [])
          if (tr.impact) out.push({ ...base, kind: "claims", id: t.voice_id, area: tr.area, activity: tr.activity, impact: tr.impact });
    }
    for (const p of tasks.people) {
      const x = s.people[p.person_id];
      if (x?.decision)
        out.push({
          ...base,
          kind: "people",
          id: p.person_id,
          label: x.decision,
          person_class: x.decision === "change" ? (x.person_class ?? p.person_class) : p.person_class,
          note: x.note ?? "",
        });
    }
    return out;
  };

  const download = () => {
    const r = rows();
    if (!s.annotator.trim()) return alert("Enter your name first.");
    if (!r.length) return alert("Nothing labelled yet.");
    const blob = new Blob([toCSV(r)], { type: "text/csv" });
    const el = document.createElement("a");
    el.href = URL.createObjectURL(blob);
    el.download = `review_${s.annotator.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    el.click();
    URL.revokeObjectURL(el.href);
  };

  const setSent = (id: string, patch: { label?: number; note?: string }) =>
    setS((p) => ({ ...p, sentiment: { ...p.sentiment, [id]: { ...p.sentiment[id], ...patch } } }));
  const setClaims = (id: string, v: { none?: boolean; triples: Triple[] }) =>
    setS((p) => ({ ...p, claims: { ...p.claims, [id]: v } }));
  const setPerson = (id: string, patch: State["people"][string]) =>
    setS((p) => ({ ...p, people: { ...p.people, [id]: { ...p.people[id], ...patch } } }));

  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="flex flex-wrap items-center gap-3">
          <label className="text-sm font-semibold" htmlFor="annotator">
            Your name
          </label>
          <input
            id="annotator"
            value={s.annotator}
            onChange={(e) => setS((p) => ({ ...p, annotator: e.target.value }))}
            placeholder="e.g. Member D"
            className={`${sel} w-48`}
          />
          <Badge tone="blue">
            Sentiment {done.sentiment}/{tasks.sentiment.length}
          </Badge>
          <Badge tone="blue">
            Claims {done.claims}/{tasks.claims.length}
          </Badge>
          <Badge tone="blue">
            People {done.people}/{tasks.people.length}
          </Badge>
          <Button className="ml-auto" onClick={download}>
            Download CSV
          </Button>
          <Button
            onClick={() => {
              if (confirm("Clear all labels saved in this browser?")) setS(EMPTY);
            }}
          >
            Reset
          </Button>
        </CardBody>
      </Card>

      <Segmented
        label="Task"
        value={tab}
        onChange={setTab}
        options={[
          { value: "sentiment", label: "1 · Sentiment (25)" },
          { value: "claims", label: "2 · Claim tags (15)" },
          { value: "people", label: `3 · People (${tasks.people.length})` },
        ]}
      />

      {tab === "sentiment" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Rate the speaker&apos;s view of the development (the releases and what they mean for mathematics) on the
            design&apos;s scale. Sarcasm is scored by intended meaning. Open the source if the quotes are not enough.
          </p>
          {tasks.sentiment.map((t, i) => (
            <Card key={t.voice_id}>
              <CardHeader title={`${i + 1}. ${t.voice_id}`} />
              <CardBody className="space-y-3">
                <Quotes t={t} />
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`Sentiment for ${t.voice_id}`}>
                  {SCALE.map((o) => (
                    <Button
                      key={o.v}
                      role="radio"
                      aria-checked={s.sentiment[t.voice_id]?.label === o.v}
                      active={s.sentiment[t.voice_id]?.label === o.v}
                      onClick={() => setSent(t.voice_id, { label: o.v })}
                    >
                      {o.l}
                    </Button>
                  ))}
                </div>
                <input
                  value={s.sentiment[t.voice_id]?.note ?? ""}
                  onChange={(e) => setSent(t.voice_id, { note: e.target.value })}
                  placeholder="Note (optional)"
                  aria-label={`Note for ${t.voice_id}`}
                  className={`${sel} w-full`}
                />
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {tab === "claims" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            For each voice, list every (area, activity, impact) the speaker states. Area or activity may be left blank
            if the speaker names only one. Tick &quot;No impact claim&quot; if they say nothing about what is affected.
          </p>
          {tasks.claims.map((t, i) => {
            const x = s.claims[t.voice_id] ?? { triples: [] };
            const triples = x.triples.length ? x.triples : [{ area: "", activity: "", impact: "" }];
            const upd = (j: number, patch: Partial<Triple>) =>
              setClaims(t.voice_id, { none: false, triples: triples.map((tr, k) => (k === j ? { ...tr, ...patch } : tr)) });
            return (
              <Card key={t.voice_id}>
                <CardHeader title={`${i + 1}. ${t.voice_id}`} />
                <CardBody className="space-y-3">
                  <Quotes t={t} />
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={!!x.none}
                      onChange={(e) => setClaims(t.voice_id, { none: e.target.checked, triples: x.triples })}
                    />
                    No impact claim
                  </label>
                  {!x.none &&
                    triples.map((tr, j) => (
                      <div key={j} className="flex flex-wrap gap-2">
                        <select className={sel} value={tr.area} onChange={(e) => upd(j, { area: e.target.value })} aria-label="Area">
                          <option value="">Area: (none)</option>
                          {tasks.taxonomy.areas.map((a) => (
                            <option key={a} value={a}>
                              {humanize(a)}
                            </option>
                          ))}
                        </select>
                        <select className={sel} value={tr.activity} onChange={(e) => upd(j, { activity: e.target.value })} aria-label="Activity">
                          <option value="">Activity: (none)</option>
                          {tasks.taxonomy.activities.map((a) => (
                            <option key={a} value={a}>
                              {humanize(a)}
                            </option>
                          ))}
                        </select>
                        <select className={sel} value={tr.impact} onChange={(e) => upd(j, { impact: e.target.value })} aria-label="Impact">
                          <option value="">Impact…</option>
                          <option value="impacted">Impacted</option>
                          <option value="not_impacted">Not impacted</option>
                        </select>
                      </div>
                    ))}
                  {!x.none && (
                    <Button onClick={() => setClaims(t.voice_id, { triples: [...triples, { area: "", activity: "", impact: "" }] })}>
                      + Add another tag
                    </Button>
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      {tab === "people" && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Open each evidence link and confirm the class. A mathematician has a maths PhD (Genealogy Project) or at least
            three MSC-coded papers on zbMATH Open, and is currently active. Organisations are never mathematicians.
          </p>
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-left">
                <tr>
                  <th className="px-3 py-2">Person</th>
                  <th className="px-3 py-2">Class</th>
                  <th className="px-3 py-2">Evidence</th>
                  <th className="px-3 py-2">Decision</th>
                </tr>
              </thead>
              <tbody>
                {tasks.people.map((p) => {
                  const x = s.people[p.person_id] ?? {};
                  return (
                    <tr key={p.person_id} className="border-t border-border align-top">
                      <td className="px-3 py-2">
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-muted-foreground">{p.affiliation}</div>
                        {String(p.coi).toLowerCase() === "true" && <Badge tone="medium">COI</Badge>}
                      </td>
                      <td className="px-3 py-2">{humanize(p.person_class)}</td>
                      <td className="px-3 py-2">
                        {p.evidence_url ? (
                          <a className="underline" href={p.evidence_url} target="_blank" rel="noreferrer">
                            open
                          </a>
                        ) : (
                          "—"
                        )}
                        {p.verified_by && <div className="text-xs text-muted-foreground">verified by {p.verified_by}</div>}
                      </td>
                      <td className="space-y-1 px-3 py-2">
                        <div className="flex gap-1">
                          <Button active={x.decision === "confirm"} onClick={() => setPerson(p.person_id, { decision: "confirm" })}>
                            Confirm
                          </Button>
                          <Button active={x.decision === "change"} onClick={() => setPerson(p.person_id, { decision: "change" })}>
                            Change
                          </Button>
                        </div>
                        {x.decision === "change" && (
                          <select
                            className={sel}
                            value={x.person_class ?? p.person_class}
                            onChange={(e) => setPerson(p.person_id, { person_class: e.target.value })}
                            aria-label={`New class for ${p.name}`}
                          >
                            {tasks.taxonomy.person_classes.map((c) => (
                              <option key={c} value={c}>
                                {humanize(c)}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
