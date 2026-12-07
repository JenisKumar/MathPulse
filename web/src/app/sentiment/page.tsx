import { PageTitle } from "@/components/ui";
import { bundle, lookups, personCards } from "@/lib/data";
import { SentimentView, type VoiceRow } from "./SentimentView";

export default function SentimentPage() {
  const b = bundle();
  const { sources, claims } = lookups();
  const voices: VoiceRow[] = b.voices
    .filter((v) => v.tier !== "primary")
    .map((v) => ({
      voice_id: v.voice_id,
      person_id: v.person_id,
      speaker_name: v.speaker_name,
      person_class: v.person_class,
      is_mathematician: v.is_mathematician,
      tier: v.tier,
      score: v.score,
      sentiment: v.sentiment,
      baseline_sentiment: v.baseline_sentiment,
      event_tag: v.event_tag,
      coi: v.coi,
      stance_summary: v.stance_summary,
      source_id: v.source_id,
      source_title: sources.get(v.source_id)?.title ?? v.source_id,
      date: sources.get(v.source_id)?.date ?? "",
      first_claim: v.claim_ids[0],
      first_quote: claims.get(v.claim_ids[0])?.quote ?? "",
    }));
  return (
    <>
      <PageTitle title="R1 · Sentiment by author class and credibility tier">
        A voice is one person&apos;s stated view in one source. Mathematician voices are reported separately from
        everyone else; primary sources (OpenAI, Alpöge&apos;s own note) are excluded. Toggle conflict-of-interest voices
        and the event.
      </PageTitle>
      <SentimentView cells={b.r1_cells} voices={voices} people={personCards(voices.map((v) => v.person_id))} />
    </>
  );
}
