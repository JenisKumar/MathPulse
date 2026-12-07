import { Network, type NetEdge, type NetNode } from "@/components/Network";
import { Card, CardBody, CardHeader, PageTitle } from "@/components/ui";
import { bundle, personCards } from "@/lib/data";
import { ExploreTables, type PersonRow, type SourceRow } from "./ExploreTables";

export default function ExplorePage() {
  const b = bundle();
  const linked = b.people.filter((p) => p.source_ids.length > 0);
  const nodes: NetNode[] = [
    ...linked.map((p) => ({
      id: `p:${p.person_id}`,
      label: p.name,
      kind: "person" as const,
      group: p.person_class,
      title: `${p.name}, ${p.affiliation}`,
    })),
    ...b.sources.map((s) => ({
      id: `s:${s.source_id}`,
      label: s.source_id,
      kind: "source" as const,
      group: s.source_type,
      title: `${s.source_id}: ${s.title} (${s.date})`,
    })),
  ];
  const edges: NetEdge[] = linked.flatMap((p) => p.source_ids.map((sid) => ({ source: `p:${p.person_id}`, target: `s:${sid}` })));

  const sources: SourceRow[] = b.sources.map((s) => ({
    source_id: s.source_id,
    title: s.title,
    date: s.date,
    platform: s.platform,
    source_type: s.source_type,
    source_tier: s.source_tier,
    paywalled: s.paywalled,
    author_person_id: s.author_person_id,
    author_name: s.author_name,
    voices: s.voice_ids.length,
    people: [...new Set(s.voice_ids.map((v) => b.voices.find((x) => x.voice_id === v)!.person_id))],
  }));
  const people: PersonRow[] = linked.map((p) => ({
    person_id: p.person_id,
    name: p.name,
    affiliation: p.affiliation,
    person_class: p.person_class,
    coi: p.coi,
    voices: p.voice_ids.length,
    source_ids: p.source_ids,
  }));
  return (
    <div className="space-y-6">
      <PageTitle title="R3 · Sources and people">
        Browse every source and every person and move between them. Hover any person&apos;s name for a 50-word bio with
        an evidence link; click to open their page.
      </PageTitle>
      <Card>
        <CardHeader title="Author ↔ source network" subtitle={`${linked.length} people and organisations, ${b.sources.length} sources`} />
        <CardBody>
          <Network nodes={nodes} edges={edges} />
        </CardBody>
      </Card>
      <ExploreTables sources={sources} people={people} cards={personCards(linked.map((p) => p.person_id))} />
    </div>
  );
}
