import { describe, expect, it } from "vitest";
import raw from "@/data/bundle.json";
import { Bundle } from "@/lib/schema";

const b = Bundle.parse(raw);

describe("bundle contract and traceability", () => {
  it("every claim traces to a voice, person and source", () => {
    const voices = new Set(b.voices.map((v) => v.voice_id));
    const people = new Set(b.people.map((p) => p.person_id));
    const sources = new Set(b.sources.map((s) => s.source_id));
    for (const c of b.claims) {
      expect(voices.has(c.voice_id)).toBe(true);
      expect(people.has(c.person_id)).toBe(true);
      expect(sources.has(c.source_id)).toBe(true);
    }
  });
  it("every R2 strongest quote exists", () => {
    const claims = new Set(b.claims.map((c) => c.claim_id));
    for (const r of b.r2) if (r.strongest_claim_id) expect(claims.has(r.strongest_claim_id)).toBe(true);
  });
  it("people with voices have a bio", () => {
    for (const p of b.people.filter((p) => p.voice_ids.length)) expect(p.bio_50w.length).toBeGreaterThan(40);
  });
  it("primary sources are excluded from R1", () => {
    const everyone = b.r1_cells.find((c) => c.group === "everyone" && c.tier === "All" && c.event === "all" && c.coi === "with")!;
    expect(everyone.n).toBe(b.voices.filter((v) => v.tier !== "primary").length);
  });
});
