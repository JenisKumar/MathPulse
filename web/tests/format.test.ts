import { describe, expect, it } from "vitest";
import { fmtCI, fmtMean, humanize, toCSV, truncateWords } from "@/lib/format";

describe("format helpers", () => {
  it("signs means", () => {
    expect(fmtMean(0.5)).toBe("+0.50");
    expect(fmtMean(-1)).toBe("-1.00");
    expect(fmtMean(null)).toBe("—");
  });
  it("formats CIs", () => {
    expect(fmtCI(null, null)).toBe("n too small");
    expect(fmtCI(-0.1, 0.4)).toBe("[-0.10, +0.40]");
  });
  it("humanizes taxonomy keys", () => {
    expect(humanize("number_theory|proof")).toBe("Number theory × proof");
  });
  it("truncates on words", () => {
    expect(truncateWords("a b c d", 2)).toBe("a b…");
  });
  it("escapes CSV", () => {
    expect(toCSV([{ a: 'x,"y"', b: ["p", "q"] }])).toBe('a,b\n"x,""y""",p;q');
  });
});
